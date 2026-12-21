package io.github.matiz311.balilla;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BalillaUpdaterPlugin.class);
        registerPlugin(BalillaIdentityPlugin.class);
        registerPlugin(BalillaNearbyPlugin.class);
        registerPlugin(BalillaBlePlugin.class);
        registerPlugin(BalillaNotifyPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
