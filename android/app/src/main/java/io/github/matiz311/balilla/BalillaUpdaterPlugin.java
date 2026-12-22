package io.github.matiz311.balilla;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Self-update of the Android app (FrontEndBalilla issue #7).
 *
 * download() fetches the APK of a FrontEndBalilla release into the cache and checks its size and SHA-256. install() is a
 * separate step (ADR 0024), so the app chooses a moment without activities: it checks the file again and hands it to
 * PackageInstaller. Google Play Protect may then analyse the new APK: that check belongs to Android and is not bypassed.
 * On Android 12+ the session asks for USER_ACTION_NOT_REQUIRED: an app updating itself, with REQUEST_INSTALL_PACKAGES
 * granted and a recent targetSdk, is installed without the confirmation dialog. Otherwise Android reports
 * STATUS_PENDING_USER_ACTION and InstallStatusReceiver shows the standard confirmation. Android itself refuses an APK
 * signed with a different key, so a tampered release cannot replace the app.
 */
@CapacitorPlugin(name = "BalillaUpdater")
public class BalillaUpdaterPlugin extends Plugin {

    static final String ACTION_STATUS = "io.github.matiz311.balilla.INSTALL_STATUS";
    private static final String ALLOWED_PREFIX = "https://github.com/matiz311/FrontEndBalilla/releases/download/";
    private static final String ALLOWED_REDIRECT_HOST = ".githubusercontent.com";
    private static final long MAX_SIZE = 200L * 1024 * 1024;
    private static volatile BalillaUpdaterPlugin instance;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    public void load() {
        instance = this;
    }

    static void report(String status, String message) {
        BalillaUpdaterPlugin plugin = instance;
        if (plugin == null) return;
        JSObject data = new JSObject();
        data.put("status", status);
        if (message != null) data.put("message", message);
        plugin.notifyListeners("status", data);
    }

    @PluginMethod
    public void info(PluginCall call) {
        Context ctx = getContext();
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            long code = Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
            JSObject result = new JSObject();
            result.put("versionCode", code);
            result.put("versionName", pi.versionName);
            result.put("canInstall", ctx.getPackageManager().canRequestPackageInstalls());
            result.put("sdk", Build.VERSION.SDK_INT);
            call.resolve(result);
        } catch (PackageManager.NameNotFoundException e) {
            call.reject("package info unavailable");
        }
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        String sha256 = call.getString("sha256");
        Double size = call.getDouble("size");
        if (url == null || !url.startsWith(ALLOWED_PREFIX) || !url.endsWith(".apk") || !validFile(sha256, size)) {
            call.reject("invalid update");
            return;
        }
        run(call, "ready", () -> {
            // Already downloaded, for example before the app was closed.
            if (!matches(apkFile(), size.longValue(), sha256)) download(url, size.longValue(), sha256);
        });
    }

    @PluginMethod
    public void install(PluginCall call) {
        String sha256 = call.getString("sha256");
        Double size = call.getDouble("size");
        if (!validFile(sha256, size)) {
            call.reject("invalid update");
            return;
        }
        run(call, "installing", () -> {
            File apk = apkFile();
            if (!matches(apk, size.longValue(), sha256)) throw new IOException("update not downloaded");
            commit(apk);
        });
    }

    private interface Work {
        void run() throws Exception;
    }

    private void run(PluginCall call, String done, Work work) {
        executor.execute(() -> {
            JSObject result = new JSObject();
            try {
                work.run();
                result.put("status", done);
            } catch (Exception e) {
                result.put("status", "failed");
                result.put("message", e.getMessage());
            }
            call.resolve(result);
        });
    }

    private static boolean validFile(String sha256, Double size) {
        return sha256 != null && sha256.matches("[0-9a-f]{64}") && size != null && size > 0 && size <= MAX_SIZE;
    }

    private File apkFile() throws IOException {
        File dir = new File(getContext().getCacheDir(), "updates");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("cache unavailable");
        return new File(dir, "balilla-update.apk");
    }

    private static String hex(byte[] bytes) {
        StringBuilder hex = new StringBuilder();
        for (byte b : bytes) hex.append(String.format(Locale.ROOT, "%02x", b));
        return hex.toString();
    }

    private static boolean matches(File apk, long size, String sha256) throws Exception {
        if (!apk.isFile() || apk.length() != size) return false;
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(apk)) {
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) != -1) digest.update(buffer, 0, read);
        }
        return hex(digest.digest()).equals(sha256);
    }

    private void download(String url, long size, String sha256) throws Exception {
        File apk = apkFile();
        URL current = new URL(url);
        HttpURLConnection connection = null;
        // Follow at most 5 redirects, HTTPS only, from the FrontEndBalilla release to GitHub's asset storage.
        for (int i = 0; i < 6; i++) {
            connection = (HttpURLConnection) current.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(20_000);
            connection.setReadTimeout(60_000);
            int code = connection.getResponseCode();
            if (code >= 300 && code < 400) {
                String location = connection.getHeaderField("Location");
                connection.disconnect();
                if (location == null) throw new IOException("redirect without location");
                URL next = new URL(current, location);
                if (!"https".equals(next.getProtocol()) || !(next.getHost().equals("github.com") || next.getHost().endsWith(ALLOWED_REDIRECT_HOST))) {
                    throw new IOException("unexpected download host");
                }
                current = next;
                continue;
            }
            if (code != 200) throw new IOException("download failed: HTTP " + code);
            break;
        }
        if (connection == null) throw new IOException("too many redirects");
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        long total = 0;
        try (InputStream in = connection.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) != -1) {
                total += read;
                if (total > size) throw new IOException("download larger than announced");
                digest.update(buffer, 0, read);
                out.write(buffer, 0, read);
            }
        } finally {
            connection.disconnect();
        }
        if (total != size) throw new IOException("incomplete download");
        if (!hex(digest.digest()).equals(sha256)) {
            //noinspection ResultOfMethodCallIgnored
            apk.delete();
            throw new IOException("checksum mismatch");
        }
    }

    private void commit(File apk) throws IOException {
        Context ctx = getContext();
        PackageInstaller installer = ctx.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(ctx.getPackageName());
        params.setSize(apk.length());
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int sessionId = installer.createSession(params);
        try (PackageInstaller.Session session = installer.openSession(sessionId)) {
            try (InputStream in = new FileInputStream(apk); OutputStream out = session.openWrite("balilla.apk", 0, apk.length())) {
                byte[] buffer = new byte[64 * 1024];
                int read;
                while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
                session.fsync(out);
            }
            Intent intent = new Intent(ctx, InstallStatusReceiver.class).setAction(ACTION_STATUS);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pending = PendingIntent.getBroadcast(ctx, sessionId, intent, flags);
            session.commit(pending.getIntentSender());
        }
    }
}
