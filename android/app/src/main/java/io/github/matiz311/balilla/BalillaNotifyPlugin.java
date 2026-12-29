package io.github.matiz311.balilla;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * Notifications with the app closed (BackendBalilla ADR 0028): WorkManager checks every 15 minutes, with network, whether
 * something waits for this player. The token only allows that read. PushService runs the same check at once.
 */
@CapacitorPlugin(name = "BalillaNotify", permissions = {
    @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})
})
public final class BalillaNotifyPlugin extends Plugin {
    static final String PREFS = "balilla.notify";
    static final String WORK = "balilla-notify";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    @Override
    public void load() { PushService.start(getContext()); }

    @Override
    protected void handleOnResume() { PushService.onScreen = true; }

    @Override
    protected void handleOnPause() { PushService.onScreen = false; }

    @PluginMethod
    public void enable(PluginCall call) {
        String token = call.getString("token"), url = call.getString("url");
        if (token == null || !token.startsWith("notify.") || token.length() > 80 || url == null || !url.startsWith("https://")) {
            call.reject("invalid_input");
            return;
        }
        prefs(getContext()).edit().putString("token", token).putString("url", url).apply();
        schedule(getContext());
        PushService.start(getContext());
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
        WorkManager.getInstance(getContext()).cancelAllWorkByTag(WORK);
        PushService.stop(getContext());
        call.resolve(state());
    }

    @PluginMethod
    public void status(PluginCall call) { call.resolve(state()); }

    /** Four single checks in the quarter of an hour after the app is left, before the periodic one takes over. */
    @PluginMethod
    public void watch(PluginCall call) {
        Context c = getContext();
        if (prefs(c).getString("token", null) != null) {
            for (int minutes : new int[] {1, 3, 6, 10}) {
                WorkManager.getInstance(c).enqueueUniqueWork(WORK + "-" + minutes, ExistingWorkPolicy.REPLACE, new OneTimeWorkRequest.Builder(NotifyWorker.class)
                    .setInitialDelay(minutes, TimeUnit.MINUTES).addTag(WORK)
                    .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build());
            }
        }
        call.resolve();
    }

    /** Facts already announced inside the app (src/lib/alerts.ts). */
    @PluginMethod
    public void seen(PluginCall call) {
        JSArray keys = call.getArray("keys");
        SharedPreferences p = prefs(getContext());
        Set<String> all = new HashSet<>(p.getStringSet("seen", new HashSet<>()));
        for (int i = 0; keys != null && i < Math.min(keys.length(), 100); i++) all.add(keys.optString(i));
        p.edit().putStringSet("seen", all).apply();
        call.resolve();
    }

    @PluginMethod
    public void turnOn(PluginCall call) {
        boolean canAsk = Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED
            && getPermissionState("notifications") != PermissionState.DENIED;
        if (canAsk) { requestPermissionForAlias("notifications", call, "permissionDone"); return; }
        Intent settings = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        if (Build.VERSION.SDK_INT < 26) settings = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
        getActivity().startActivity(settings);
        call.resolve(state());
    }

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
        r.put("permission", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        return r;
    }

    static void schedule(Context c) {
        PeriodicWorkRequest work = new PeriodicWorkRequest.Builder(NotifyWorker.class, 15, TimeUnit.MINUTES)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build();
        WorkManager.getInstance(c).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, work);
    }
}
