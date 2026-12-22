package io.github.matiz311.balilla;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Reopens Balilla after it has updated itself. Android may block the start from the background: then the user opens it. */
public class PackageReplacedReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) return;
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch == null) return;
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(launch);
        } catch (RuntimeException ignored) {
            // Background activity start not allowed on this device.
        }
    }
}
