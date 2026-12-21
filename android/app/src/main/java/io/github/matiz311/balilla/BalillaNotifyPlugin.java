package io.github.matiz311.balilla;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.concurrent.TimeUnit;

/**
 * Notifications with the app closed, without third-party services (BackendBalilla ADR 0028): WorkManager checks every
 * 15 minutes, with network, whether friends' matches wait for this player's signature. The token only allows that read.
 */
@CapacitorPlugin(name = "BalillaNotify", permissions = {
    @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})
})
public final class BalillaNotifyPlugin extends Plugin {
    static final String PREFS = "balilla.notify";
    static final String WORK = "balilla-notify";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    @PluginMethod
    public void enable(PluginCall call) {
        String token = call.getString("token"), url = call.getString("url");
        if (token == null || !token.startsWith("notify.") || token.length() > 80 || url == null || !url.startsWith("https://")) {
            call.reject("invalid_input");
            return;
        }
        prefs(getContext()).edit().putString("token", token).putString("url", url).apply();
        schedule(getContext());
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionDone");
        } else {
            call.resolve(state());
        }
    }

    @PermissionCallback
    private void permissionDone(PluginCall call) { call.resolve(state()); }

    @PluginMethod
    public void disable(PluginCall call) {
        prefs(getContext()).edit().clear().apply();
        WorkManager.getInstance(getContext()).cancelUniqueWork(WORK);
        call.resolve(state());
    }

    @PluginMethod
    public void status(PluginCall call) { call.resolve(state()); }

    /** Runs one check now (the app does it on return to the foreground is not needed; kept for tests and «Prova»). */
    @PluginMethod
    public void checkNow(PluginCall call) {
        WorkManager.getInstance(getContext()).enqueue(new OneTimeWorkRequest.Builder(NotifyWorker.class)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build());
        call.resolve(state());
    }

    private JSObject state() {
        JSObject r = new JSObject();
        r.put("enabled", prefs(getContext()).getString("token", null) != null);
        r.put("permission", Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED);
        return r;
    }

    static void schedule(Context c) {
        PeriodicWorkRequest work = new PeriodicWorkRequest.Builder(NotifyWorker.class, 15, TimeUnit.MINUTES)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build();
        WorkManager.getInstance(c).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, work);
    }
}
