package io.github.matiz311.balilla;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.work.Constraints;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.OutOfQuotaPolicy;
import androidx.work.WorkManager;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/**
 * Immediate wake-up (BackendBalilla ADR 0031): Firebase only rings, then NotifyWorker runs its usual check. Without
 * google-services.json in the build, or without Google services on the phone, only the periodic check is left.
 */
public final class PushService extends FirebaseMessagingService {
    /** Balilla on screen: its own notices are enough. */
    static volatile boolean onScreen;

    private static boolean available(Context c) { return !FirebaseApp.getApps(c).isEmpty(); }

    /** Every call ends in onRegistered, even when the phone is already registered. */
    static void start(Context c) {
        if (available(c) && BalillaNotifyPlugin.prefs(c).getString("token", null) != null) FirebaseMessaging.getInstance().register();
    }

    static void stop(Context c) {
        if (available(c)) FirebaseMessaging.getInstance().unregister();
    }

    @Override
    public void onRegistered(@NonNull String fid) {
        SharedPreferences p = BalillaNotifyPlugin.prefs(this);
        String token = p.getString("token", null), base = p.getString("url", null);
        if (token == null || base == null) return;
        HttpURLConnection http = null;
        try {
            http = (HttpURLConnection) new URL(base + "/notify/push").openConnection();
            http.setConnectTimeout(15000);
            http.setReadTimeout(15000);
            http.setRequestMethod("POST");
            http.setRequestProperty("Content-Type", "application/json");
            http.setDoOutput(true);
            byte[] body = new JSONObject().put("token", token).put("push", fid).toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream out = http.getOutputStream()) { out.write(body); }
            http.getResponseCode();
        } catch (Exception e) {
            // Offline or older server: sent again at the next start of the app.
        } finally {
            if (http != null) http.disconnect();
        }
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        if (onScreen) return;
        OneTimeWorkRequest.Builder check = new OneTimeWorkRequest.Builder(NotifyWorker.class).addTag(BalillaNotifyPlugin.WORK)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build());
        // Before Android 12 expedited work needs a foreground service with its own notification.
        if (Build.VERSION.SDK_INT >= 31) check.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST);
        // One after the other: two checks at once would announce the same fact twice.
        WorkManager.getInstance(this).enqueueUniqueWork(BalillaNotifyPlugin.WORK + "-push", ExistingWorkPolicy.APPEND_OR_REPLACE, check.build());
    }
}
