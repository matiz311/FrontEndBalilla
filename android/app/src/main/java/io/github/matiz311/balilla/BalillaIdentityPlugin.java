package io.github.matiz311.balilla;

import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.Signature;
import java.util.UUID;

/** Only signs typed Balilla challenges. The bridge never receives a private key. */
@CapacitorPlugin(name = "BalillaIdentity")
public final class BalillaIdentityPlugin extends Plugin {
    private static final String STORE = "AndroidKeyStore";
    private static final String TYPE = "balilla-device-v1";
    private static final String RP = "bou5p2d.pages.dev";

    private static String encode(byte[] bytes) {
        return Base64.encodeToString(bytes, Base64.NO_PADDING | Base64.NO_WRAP | Base64.URL_SAFE);
    }

    private static String digest(byte[] bytes) throws Exception {
        StringBuilder out = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(bytes)) {
            out.append(Character.forDigit((b & 255) >>> 4, 16)).append(Character.forDigit(b & 15, 16));
        }
        return out.toString();
    }

    @PluginMethod
    public void create(PluginCall call) { respond(call, true); }

    @PluginMethod
    public void sign(PluginCall call) { respond(call, false); }

    private void respond(PluginCall call, boolean create) {
        String purpose = call.getString("purpose", "");
        String user = call.getString("user", "");
        String challenge = call.getString("challenge", "");
        String ref = create ? UUID.randomUUID().toString() : call.getString("keyRef", "");
        if (!RP.equals(call.getString("rp")) || !user.matches("[A-Za-z0-9_-]{1,128}")
                || !challenge.matches("[A-Za-z0-9_-]{1,128}") || !ref.matches("[a-f0-9-]{36}")
                || !purpose.matches(create ? "signup|recover|candidate" : "login|approve|prove|match")) {
            call.reject("Richiesta di firma non valida");
            return;
        }
        try {
            String alias = "balilla.device." + digest(user.getBytes(StandardCharsets.UTF_8)) + "." + ref;
            KeyStore store = KeyStore.getInstance(STORE);
            store.load(null);
            if (create) {
                if (store.containsAlias(alias)) throw new IllegalStateException();
                KeyPairGenerator gen = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, STORE);
                KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_SIGN)
                    .setKeySize(2048).setDigests(KeyProperties.DIGEST_SHA256)
                    .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
                    .setUserAuthenticationRequired(false);
                // Older Android versions may delete these keys on a screen-lock change.
                if (Build.VERSION.SDK_INT >= 35) spec.setUnlockedDeviceRequired(true);
                gen.initialize(spec.build());
                gen.generateKeyPair();
            }
            byte[] spki = store.getCertificate(alias).getPublicKey().getEncoded();
            String id = "dk1_" + digest(spki);
            Signature signer = Signature.getInstance("SHA256withRSA");
            signer.initSign((PrivateKey) store.getKey(alias, null));
            String message = TYPE + "\n" + RP + "\n" + purpose + "\n" + user + "\n" + id + "\n" + challenge;
            signer.update(message.getBytes(StandardCharsets.UTF_8));
            JSObject proof = new JSObject();
            proof.put("type", TYPE);
            proof.put("id", id);
            proof.put("user", user);
            proof.put("purpose", purpose);
            proof.put("challenge", challenge);
            proof.put("signature", encode(signer.sign()));
            if (create) proof.put("publicKey", encode(spki));
            JSObject result = new JSObject();
            result.put("keyRef", ref);
            result.put("proof", proof);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Chiave del telefono non disponibile. Sblocca il telefono o recupera l’account.");
        }
    }
}
