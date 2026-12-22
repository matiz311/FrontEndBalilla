package io.github.matiz311.balilla;

import android.bluetooth.*;
import android.bluetooth.le.*;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

/** BLE CoC stream for Android 10+. Carries only authenticated JWE frames.
 * A fresh advertised UUID and PSM per pair, never a device name or player id. */
@CapacitorPlugin(name = "BalillaBle")
public class BalillaBlePlugin extends Plugin {
    private static final int MAX_FRAME = 128 * 1024;
    private final Map<String, Channel> channels = new ConcurrentHashMap<>();
    private final ExecutorService readers = Executors.newCachedThreadPool();
    private final Handler main = new Handler(Looper.getMainLooper());

    private final class Channel {
        final String id;
        final AtomicBoolean closed = new AtomicBoolean();
        final AtomicBoolean found = new AtomicBoolean();
        final ExecutorService writer = Executors.newSingleThreadExecutor();
        final Runnable timeout = () -> close("timeout");
        BluetoothLeAdvertiser advertiser;
        BluetoothLeScanner scanner;
        volatile BluetoothServerSocket server;
        volatile BluetoothSocket socket;
        volatile DataOutputStream output;

        Channel(String id) { this.id = id; }

        void emit(String event, String value) {
            JSObject data = new JSObject();
            data.put("id", id);
            data.put("event", event);
            data.put("value", value);
            notifyListeners("ble", data);
        }

        final AdvertiseCallback advertising = new AdvertiseCallback() {
            @Override public void onStartFailure(int code) { close("advertise_" + code); }
            @Override public void onStartSuccess(AdvertiseSettings settings) {
                if (!closed.get()) emit("advertising", "");
            }
        };
        final ScanCallback scanning = new ScanCallback() {
            @Override public void onScanFailed(int code) { close("scan_" + code); }
            @Override public void onScanResult(int type, ScanResult result) {
                if (closed.get() || !found.compareAndSet(false, true)) return;
                stopRadio();
                emit("found", "");
                readers.execute(() -> {
                    try {
                        BluetoothSocket s = result.getDevice().createInsecureL2capChannel(psm);
                        socket = s;
                        if (closed.get()) { s.close(); return; }
                        s.connect();
                        exchange(s);
                    } catch (IOException | RuntimeException e) { close("connect"); }
                });
            }
        };
        int psm;

        void listen(BluetoothAdapter adapter, ParcelUuid uuid) throws IOException {
            advertiser = adapter.getBluetoothLeAdvertiser();
            if (advertiser == null) throw new IOException();
            server = adapter.listenUsingInsecureL2capChannel();
            psm = server.getPsm();
            AdvertiseSettings settings = new AdvertiseSettings.Builder()
                .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                .setConnectable(true).setTimeout(30000).build();
            AdvertiseData data = new AdvertiseData.Builder().addServiceUuid(uuid)
                .setIncludeDeviceName(false).setIncludeTxPowerLevel(false).build();
            advertiser.startAdvertising(settings, data, advertising);
            readers.execute(() -> {
                try {
                    BluetoothSocket s = server.accept(30000);
                    socket = s;
                    if (closed.get()) { s.close(); return; }
                    server.close();
                    main.post(this::stopRadio);
                    exchange(s);
                } catch (IOException | RuntimeException e) { close("accept"); }
            });
        }

        void scan(BluetoothAdapter adapter, ParcelUuid uuid, int port) throws IOException {
            if (port < 128 || port > 255) throw new IOException();
            psm = port;
            scanner = adapter.getBluetoothLeScanner();
            if (scanner == null) throw new IOException();
            ScanFilter filter = new ScanFilter.Builder().setServiceUuid(uuid).build();
            ScanSettings settings = new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build();
            scanner.startScan(Collections.singletonList(filter), settings, scanning);
        }

        void exchange(BluetoothSocket s) throws IOException {
            DataInputStream input = new DataInputStream(s.getInputStream());
            output = new DataOutputStream(s.getOutputStream());
            if (closed.get()) return;
            main.removeCallbacks(timeout);
            emit("open", "");
            try {
                while (!closed.get()) {
                    int length = input.readInt();
                    if (length <= 0 || length > MAX_FRAME) break;
                    byte[] data = new byte[length];
                    input.readFully(data);
                    emit("frame", new String(data, StandardCharsets.US_ASCII));
                }
            } finally { close("stream"); }
        }

        void stopRadio() {
            try {
                if (advertiser != null) advertiser.stopAdvertising(advertising);
                if (scanner != null) scanner.stopScan(scanning);
            } catch (RuntimeException ignored) { /* revoked permission or disabled adapter */ }
            advertiser = null;
            scanner = null;
        }

        void close(String reason) {
            if (!closed.compareAndSet(false, true)) return;
            channels.remove(id, this);
            main.removeCallbacks(timeout);
            main.post(this::stopRadio);
            try { if (server != null) server.close(); } catch (IOException ignored) {}
            try { if (socket != null) socket.close(); } catch (IOException ignored) {}
            writer.shutdownNow();
            emit("closed", reason);
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        String id = call.getString("id");
        if (Build.VERSION.SDK_INT < 29 || id == null) { call.reject("unsupported"); return; }
        Channel c = new Channel(id);
        if (channels.putIfAbsent(id, c) != null) { call.reject("busy"); return; }
        try {
            BluetoothManager manager = getContext().getSystemService(BluetoothManager.class);
            BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
            if (adapter == null || !adapter.isEnabled()) {
                c.close("off");
                call.reject("off");
                return;
            }
            ParcelUuid uuid = ParcelUuid.fromString(call.getString("uuid"));
            main.postDelayed(c.timeout, 30000);
            if (call.getBoolean("host", false)) c.listen(adapter, uuid);
            else c.scan(adapter, uuid, call.getInt("psm", 0));
            JSObject answer = new JSObject();
            answer.put("psm", c.psm);
            call.resolve(answer);
        } catch (SecurityException e) {
            c.close("permission");
            call.reject("permission");
        } catch (IOException | RuntimeException e) {
            c.close("unavailable");
            call.reject("unavailable");
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        Channel c = channels.get(call.getString("id", ""));
        String frame = call.getString("frame", "");
        if (c == null || c.output == null || frame.isEmpty() || frame.length() > MAX_FRAME) {
            call.reject("unavailable");
            return;
        }
        try {
            c.writer.execute(() -> {
                try {
                    byte[] data = frame.getBytes(StandardCharsets.US_ASCII);
                    c.output.writeInt(data.length);
                    c.output.write(data);
                    c.output.flush();
                    call.resolve();
                } catch (IOException | RuntimeException e) { c.close("write"); call.reject("write"); }
            });
        } catch (RejectedExecutionException e) { call.reject("closed"); }
    }

    @PluginMethod
    public void end(PluginCall call) {
        Channel c = channels.get(call.getString("id", ""));
        if (c != null) c.close("end");
        call.resolve();
    }

    @Override protected void handleOnDestroy() {
        for (Channel c : channels.values()) c.close("end");
        readers.shutdownNow();
    }
}
