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

/** One background check (BackendBalilla ADR 0028): a notification for each new fact that waits for this player. */
public final class NotifyWorker extends Worker {
    private static final String CHANNEL = "conferme";
    /** Things that happen now, at the table: shown over the other apps. The importance of an existing channel cannot be raised. */
    private static final String NOW = "inviti";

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
            // Invitations received, and those of mine a friend declined (22/12/2026).
            JSONArray invites = response.optJSONArray("invites");
            if (invites != null) for (int i = 0; i < invites.length(); i++) {
                JSONObject v = invites.getJSONObject(i);
                String key = "inv:" + v.getString("id");
                now.add(key);
                if (!seen.contains(key)) post(c, key.hashCode(), NOW, name(v) + " ti invita a " + ("2v2".equals(v.optString("format")) ? "un doppio" : "un singolo"), "Tocca per rispondere", "balilla://gioca");
            }
            JSONArray declined = response.optJSONArray("declined");
            if (declined != null) for (int i = 0; i < declined.length(); i++) {
                JSONObject d = declined.getJSONObject(i);
                String key = "dec:" + d.getString("id");
                now.add(key);
                if (!seen.contains(key)) post(c, key.hashCode(), CHANNEL, name(d) + " ha rifiutato l’invito", "Tocca per invitare un altro amico", match(d.getString("matchId")));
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

    private static String name(JSONObject o) throws Exception { return o.isNull("alias") ? "Un amico" : o.getString("alias"); }
    private static String match(String id) { return "balilla://partita?id=" + Uri.encode(id); }

    private static void showTable(Context c, JSONObject t) throws Exception {
        String id = t.getString("matchId");
        // The same number as the later «Partita firmata: confermi?», which takes its place.
        post(c, id.hashCode(), NOW, name(t) + " ha iniziato una partita con te", "Tocca per segnare i tuoi gol", match(id));
    }

    private static void showRequest(Context c, String who) {
        post(c, ("req:" + who).hashCode(), CHANNEL, "Richiesta di amicizia", who + " vuole giocare con te", "balilla://amici");
    }

    private static void show(Context c, JSONObject m) throws Exception {
        JSONArray s = m.getJSONArray("score");
        String id = m.getString("matchId");
        post(c, id.hashCode(), CHANNEL, "Partita firmata: confermi?", name(m) + " ha firmato " + s.getInt(0) + " – " + s.getInt(1), match(id));
    }

    private static void post(Context c, int number, String channel, String title, String text, String link) {
        boolean now = NOW.equals(channel);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(channel, now ? "Inviti e partite iniziate" : "Conferme e amici",
                now ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
            c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse(link), c, MainActivity.class);
        PendingIntent tap = PendingIntent.getActivity(c, number, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, channel)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(title)
            .setContentText(text)
            .setPriority(now ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
            .setContentIntent(tap)
            .setAutoCancel(true);
        try { NotificationManagerCompat.from(c).notify(number, n.build()); } catch (SecurityException ignored) { /* permission off */ }
    }
}
