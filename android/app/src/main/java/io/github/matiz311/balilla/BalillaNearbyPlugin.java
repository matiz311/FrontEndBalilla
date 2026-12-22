package io.github.matiz311.balilla;

import android.os.Build;
import android.util.Base64;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

/** One advertiser shared by the three spokes. All radio state is confined to the main thread. */
@CapacitorPlugin(name = "BalillaNearby", permissions = {
    @Permission(alias = "coarse", strings = {"android.permission.ACCESS_COARSE_LOCATION"}),
    @Permission(alias = "location", strings = {"android.permission.ACCESS_COARSE_LOCATION", "android.permission.ACCESS_FINE_LOCATION"}),
    @Permission(alias = "bluetooth", strings = {"android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_CONNECT", "android.permission.BLUETOOTH_ADVERTISE"}),
    @Permission(alias = "wifi", strings = {"android.permission.NEARBY_WIFI_DEVICES"}),
    @Permission(alias = "lan", strings = {"android.permission.ACCESS_LOCAL_NETWORK"})
})
public class BalillaNearbyPlugin extends Plugin {
    private static final String SERVICE = "io.github.matiz311.balilla.score";
    private ConnectionsClient client;
    private static final class Peer {
        final String id, name;
        String endpoint, proof;
        boolean accepted, ready;
        Peer(String id, String name) { this.id = id; this.name = name; }
    }

    private final Map<String, Peer> peers = new HashMap<>();
    private boolean host, searching;
    private String local;
    private int generation;

    private ArrayList<String> missing() {
        int sdk = Build.VERSION.SDK_INT;
        ArrayList<String> grants = new ArrayList<>();
        if (sdk <= 32) grants.add(sdk >= 29 ? "location" : "coarse");
        if (sdk >= 31) grants.add("bluetooth");
        if (sdk >= 33) grants.add("wifi");
        if (sdk >= 37) grants.add("lan");
        grants.removeIf(alias -> getPermissionState(alias) == PermissionState.GRANTED);
        return grants;
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        ArrayList<String> grants = missing();
        if (grants.isEmpty()) prepared(call);
        else requestPermissionForAliases(grants.toArray(new String[0]), call, "prepared");
    }

    @PermissionCallback
    private void prepared(PluginCall call) {
        JSObject data = new JSObject();
        data.put("granted", missing().isEmpty());
        call.resolve(data);
    }

    private Peer byEndpoint(String endpoint) {
        for (Peer p : peers.values()) if (endpoint.equals(p.endpoint)) return p;
        return null;
    }

    private void emit(Peer p, String event, String value) {
        JSObject data = new JSObject();
        data.put("id", p.id);
        data.put("event", event);
        if (value != null) data.put("value", value);
        notifyListeners("radio", data);
    }

    private String code(Exception e) {
        return e instanceof ApiException ? Integer.toString(((ApiException) e).getStatusCode()) : "unknown";
    }
    private void finish(Peer p) { finish(p, "closed"); }
    private void finish(Peer p, String reason) {
        if (p == null || !peers.remove(p.id, p)) return;
        emit(p, "closed", reason);
        try {
            if (p.endpoint != null) {
                if (!p.accepted) client.rejectConnection(p.endpoint);
                else client.disconnectFromEndpoint(p.endpoint);
            }
        } catch (RuntimeException ignored) { /* permission revoked */ }
        stopIfIdle();
    }

    private void stopIfIdle() {
        if (!searching) return;
        for (Peer p : peers.values()) if (!p.ready) return;
        searching = false;
        generation++;
        try {
            if (host) client.stopAdvertising();
            else client.stopDiscovery();
        } catch (RuntimeException ignored) { /* permission revoked */ }
    }

    private void stop() {
        for (Peer p : new ArrayList<>(peers.values())) finish(p);
        if (client != null) client.stopAllEndpoints();
    }

    @Override protected void handleOnDestroy() { getActivity().runOnUiThread(this::stop); }

    private void failed(int attempt, Exception error) {
        if (attempt != generation) return;
        for (Peer p : new ArrayList<>(peers.values())) if (!p.ready) finish(p, "start_" + code(error));
    }

    @PluginMethod
    public void begin(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String id = call.getString("id"), me = call.getString("me"), name = call.getString("peer");
            boolean hub = call.getBoolean("host", false);
            if (id == null || me == null || name == null || !missing().isEmpty()) {
                call.reject("nearby_unavailable");
                return;
            }
            try {
                if (client == null) client = Nearby.getConnectionsClient(getContext());
                if (!me.equals(local) || hub != host) {
                    if (!peers.isEmpty()) stop();
                    local = me;
                    host = hub;
                }
                for (Peer p : new ArrayList<>(peers.values())) if (name.equals(p.name)) finish(p);
                peers.put(id, new Peer(id, name));
                if (!searching) {
                    searching = true;
                    int attempt = ++generation;
                    if (host) {
                        AdvertisingOptions opts = new AdvertisingOptions.Builder().setStrategy(Strategy.P2P_STAR).build();
                        client.startAdvertising(local, SERVICE, lifecycle, opts).addOnFailureListener(e -> failed(attempt, e));
                    } else {
                        DiscoveryOptions opts = new DiscoveryOptions.Builder().setStrategy(Strategy.P2P_STAR).build();
                        client.startDiscovery(SERVICE, discovery, opts).addOnFailureListener(e -> failed(attempt, e));
                    }
                }
                call.resolve();
            } catch (RuntimeException ex) {
                finish(peers.get(id));
                call.reject("nearby_unavailable");
            }
        });
    }

    private final EndpointDiscoveryCallback discovery = new EndpointDiscoveryCallback() {
        @Override public void onEndpointFound(String endpoint, DiscoveredEndpointInfo info) {
            if (host || !searching || !SERVICE.equals(info.getServiceId())) return;
            for (Peer p : peers.values()) {
                if (p.endpoint != null || !p.name.equals(info.getEndpointName())) continue;
                p.endpoint = endpoint;
                try {
                    client.requestConnection(local, endpoint, lifecycle).addOnFailureListener(e -> finish(p, "radio_" + code(e)));
                } catch (RuntimeException e) { finish(p); }
                return;
            }
        }
        @Override public void onEndpointLost(String endpoint) {}
    };

    private final ConnectionLifecycleCallback lifecycle = new ConnectionLifecycleCallback() {
        @Override public void onConnectionInitiated(String endpoint, ConnectionInfo info) {
            if (info.isIncomingConnection() == host && searching) {
                for (Peer p : peers.values()) {
                    if (!p.name.equals(info.getEndpointName()) || p.proof != null ||
                        !(host ? p.endpoint == null : endpoint.equals(p.endpoint))) continue;
                    p.endpoint = endpoint;
                    try {
                        byte[] raw = info.getRawAuthenticationToken();
                        if (raw == null || raw.length == 0) { finish(p); return; }
                        byte[] digest = MessageDigest.getInstance("SHA-256").digest(raw);
                        p.proof = Base64.encodeToString(digest, Base64.NO_WRAP | Base64.NO_PADDING | Base64.URL_SAFE);
                        emit(p, "challenge", p.proof);
                    } catch (NoSuchAlgorithmException e) { finish(p); }
                    return;
                }
            }
            client.rejectConnection(endpoint);
        }
        @Override public void onConnectionResult(String endpoint, ConnectionResolution result) {
            Peer p = byEndpoint(endpoint);
            if (p == null) return;
            if (!p.accepted || !result.getStatus().isSuccess()) { finish(p, "result_" + result.getStatus().getStatusCode()); return; }
            p.ready = true;
            emit(p, "open", null);
            stopIfIdle();
        }
        @Override public void onDisconnected(String endpoint) { finish(byEndpoint(endpoint)); }
    };

    @PluginMethod
    public void confirm(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Peer p = peers.get(call.getString("id"));
            if (p == null || p.accepted || p.proof == null || !p.proof.equals(call.getString("proof"))) {
                call.reject("unverified_peer");
                return;
            }
            try {
                p.accepted = true;
                client.acceptConnection(p.endpoint, payloads).addOnFailureListener(e -> finish(p, "radio_" + code(e)));
                call.resolve();
            } catch (RuntimeException e) { finish(p); call.reject("nearby_unavailable"); }
        });
    }

    private final PayloadCallback payloads = new PayloadCallback() {
        @Override public void onPayloadReceived(String endpoint, Payload payload) {
            Peer p = byEndpoint(endpoint);
            if (p == null || !p.ready) return;
            byte[] data = payload.asBytes();
            if (data == null) { finish(p); return; }
            emit(p, "message", new String(data, StandardCharsets.UTF_8));
        }
        @Override public void onPayloadTransferUpdate(String endpoint, PayloadTransferUpdate update) {
            if (update.getStatus() == PayloadTransferUpdate.Status.FAILURE ||
                update.getStatus() == PayloadTransferUpdate.Status.CANCELED) finish(byEndpoint(endpoint));
        }
    };

    @PluginMethod
    public void transmit(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Peer p = peers.get(call.getString("id"));
            String message = call.getString("message");
            if (p == null || !p.ready || message == null) { call.reject("closed"); return; }
            byte[] bytes = message.getBytes(StandardCharsets.UTF_8);
            if (bytes.length > Connections.MAX_BYTES_DATA_SIZE) { call.reject("too_large"); return; }
            try {
                client.sendPayload(p.endpoint, Payload.fromBytes(bytes)).addOnFailureListener(e -> finish(p, "radio_" + code(e)));
                call.resolve();
            } catch (RuntimeException e) { finish(p); call.reject("closed"); }
        });
    }

    @PluginMethod
    public void end(PluginCall call) {
        getActivity().runOnUiThread(() -> { finish(peers.get(call.getString("id"))); call.resolve(); });
    }
}
