package io.github.matiz311.balilla;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** One background check (BackendBalilla ADR 0028): a notification for each friends' match newly waiting for my signature. */
public final class NotifyWorker extends Worker {
    private static final String CHANNEL = "conferme";

    public NotifyWorker(@NonNull Context context, @NonNull WorkerParameters params) { super(context, params); }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        SharedPreferences p = BalillaNotifyPlugin.prefs(c);
        String token = p.getString("token", null), base = p.getString("url", null);
        if (token == null || base == null) return Result.success();
        // Notifications off: nothing is shown and nothing is marked as shown, so it rings once they are turned on.
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return Result.success();
        HttpURLConnection http = null;
        try {
            http = (HttpURLConnection) new URL(base + "/notify/pending").openConnection();
            http.setConnectTimeout(15000);
            http.setReadTimeout(15000);
            http.setRequestMethod("POST");
            http.setRequestProperty("Content-Type", "application/json");
            http.setDoOutput(true);
            byte[] body = new JSONObject().put("token", token).toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream out = http.getOutputStream()) { out.write(body); }
            int code = http.getResponseCode();
            if (code == 401) { // token revoked or account closed: stop checking
                p.edit().clear().apply();
                androidx.work.WorkManager.getInstance(c).cancelUniqueWork(BalillaNotifyPlugin.WORK);
                return Result.success();
            }
            if (code != 200) return Result.success(); // older server or temporary error: try at the next round
            JSONObject response = new JSONObject(read(http.getInputStream()));
            JSONArray items = response.getJSONArray("items");
            Set<String> seen = new HashSet<>(p.getStringSet("seen", new HashSet<>()));
            Set<String> now = new HashSet<>();
            for (int i = 0; i < items.length(); i++) {
                JSONObject m = items.getJSONObject(i);
                String id = m.getString("matchId");
                now.add(id);
                if (!seen.contains(id)) show(c, m);
            }
            // Friend requests waiting for an answer (22/12/2026): one notification each, keyed by alias and number.
            JSONArray requests = response.optJSONArray("requests");
            if (requests != null) for (int i = 0; i < requests.length(); i++) {
                JSONObject r = requests.getJSONObject(i);
                String who = r.isNull("alias") ? "Un giocatore" : r.getString("alias") + (r.isNull("tag") ? "" : String.format(java.util.Locale.ROOT, "#%04d", r.getInt("tag")));
                String key = "req:" + who;
                now.add(key);
                if (!seen.contains(key)) showRequest(c, who);
            }
            // Matches a friend has just started with this player (ADR 0019): the tap opens the scoreboard.
            JSONArray tables = response.optJSONArray("tables");
            if (tables != null) for (int i = 0; i < tables.length(); i++) {
                JSONObject t = tables.getJSONObject(i);
                String key = "tab:" + t.getString("matchId");
                now.add(key);
                if (!seen.contains(key)) showTable(c, t);
            }
            p.edit().putStringSet("seen", now).apply(); // forget matches already signed or closed
            return Result.success();
        } catch (Exception e) {
            return Result.success();
        } finally {
            if (http != null) http.disconnect();
        }
    }

    private static String read(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n, total = 0;
        while ((n = in.read(buf)) > 0 && (total += n) < 65536) out.write(buf, 0, n);
        return out.toString("UTF-8");
    }

    private static void showTable(Context c, JSONObject t) throws Exception {
        channel(c);
        String id = t.getString("matchId"), who = t.isNull("alias") ? "Un amico" : t.getString("alias");
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("balilla://partita?id=" + Uri.encode(id)), c, MainActivity.class);
        PendingIntent tap = PendingIntent.getActivity(c, ("tab:" + id).hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(who + " ha iniziato una partita con te")
            .setContentText("Tocca per segnare i tuoi gol")
            .setContentIntent(tap)
            .setAutoCancel(true);
        // The same number as the later «Partita firmata: confermi?», which takes its place.
        try { NotificationManagerCompat.from(c).notify(id.hashCode(), n.build()); } catch (SecurityException ignored) { /* permission off */ }
    }

    private static void showRequest(Context c, String who) {
        channel(c);
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("balilla://amici"), c, MainActivity.class);
        PendingIntent tap = PendingIntent.getActivity(c, ("req:" + who).hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Richiesta di amicizia")
            .setContentText(who + " vuole giocare con te")
            .setContentIntent(tap)
            .setAutoCancel(true);
        try { NotificationManagerCompat.from(c).notify(("req:" + who).hashCode(), n.build()); } catch (SecurityException ignored) { /* permission off */ }
    }

    private static void channel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Partite e amici", NotificationManager.IMPORTANCE_DEFAULT);
            c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
    }

    private static void show(Context c, JSONObject m) throws Exception {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Partite da confermare", NotificationManager.IMPORTANCE_DEFAULT);
            c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        String who = m.isNull("alias") ? "Un amico" : m.getString("alias");
        JSONArray s = m.getJSONArray("score");
        String id = m.getString("matchId");
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("balilla://partita?id=" + Uri.encode(id)), c, MainActivity.class);
        PendingIntent tap = PendingIntent.getActivity(c, id.hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Partita firmata: confermi?")
            .setContentText(who + " ha firmato " + s.getInt(0) + " – " + s.getInt(1))
            .setContentIntent(tap)
            .setAutoCancel(true);
        try { NotificationManagerCompat.from(c).notify(id.hashCode(), n.build()); } catch (SecurityException ignored) { /* permission off */ }
    }
}
