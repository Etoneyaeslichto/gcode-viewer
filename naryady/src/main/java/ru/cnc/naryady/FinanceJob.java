package ru.cnc.naryady;

import android.app.job.*;
import android.content.*;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public final class FinanceJob extends JobService {
    private static final String ALIAS = "naryady.finance";
    private static final int JOB = 701;
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private volatile Future<?> running;

    private static SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
        return generator.generateKey();
    }

    private static AtomicFile state(Context context) {
        return new AtomicFile(new File(context.getNoBackupFilesDir(), "finance.bin"));
    }

    private static JSONObject read(Context context) throws Exception {
        AtomicFile file = state(context);
        if (!file.getBaseFile().exists()) return new JSONObject();
        byte[] bytes = file.readFully();
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, bytes, 0, 12));
        return new JSONObject(new String(cipher.doFinal(bytes, 12, bytes.length-12), StandardCharsets.UTF_8));
    }

    private static void write(Context context, JSONObject data) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key());
        byte[] encrypted = cipher.doFinal(data.toString().getBytes(StandardCharsets.UTF_8));
        AtomicFile file = state(context);
        FileOutputStream out = file.startWrite();
        try {
            out.write(cipher.getIV());
            out.write(encrypted);
            file.finishWrite(out);
        } catch (Exception e) {
            file.failWrite(out);
            throw e;
        }
    }

    static synchronized String status(Context context) {
        try {
            JSONObject data = read(context);
            return new JSONObject().put("enabled", data.has("key") && !data.optBoolean("revoking"))
                .put("revoking", data.optBoolean("revoking")).put("last", data.optLong("last"))
                .put("message", data.optString("message","Отключено")).toString();
        } catch (Exception e) {
            return "{\"message\":\"Не удалось прочитать очередь\"}";
        }
    }

    static synchronized String enable(Context context, String origin, String token) {
        try {
            if (read(context).has("key")) return "Сначала отключите прежнее подключение";
            if (!origin.matches("https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?/?") ||
                !token.matches("[a-zA-Z0-9_-]{43,128}")) return "Проверьте HTTPS-адрес и ключ";
            write(context, new JSONObject().put("url",origin.replaceAll("/$","")).put("key",token)
                .put("message","Ожидание первой отправки"));
            return "";
        } catch (Exception e) { return "Ошибка защищённого хранилища"; }
    }

    static synchronized void enqueue(Context context, String snapshot) throws Exception {
        JSONObject data = read(context);
        if (!data.has("key") || (snapshot != null && data.optBoolean("revoking"))) return;
        data.put("revoking",snapshot == null).put("body",snapshot)
            .put("revision", Math.max(System.currentTimeMillis(), data.optLong("revision")+1))
            .put("message",snapshot == null ? "Ожидается отзыв доступа" : "Ожидается отправка");
        write(context,data);
        try {
            JobScheduler scheduler = context.getSystemService(JobScheduler.class);
            JobInfo job = new JobInfo.Builder(JOB, new ComponentName(context, FinanceJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
                .setBackoffCriteria(30000, JobInfo.BACKOFF_POLICY_EXPONENTIAL).build();
            if (scheduler.schedule(job) != JobScheduler.RESULT_SUCCESS) {
                write(context,data.put("message","Фоновая отправка недоступна. Пробую отправить сейчас"));
            }
        } catch (RuntimeException error) {
            write(context,data.put("message","Фоновая отправка недоступна. Пробую отправить сейчас"));
        }
        Context app = context.getApplicationContext();
        WORKER.submit(() -> {
            try { send(app); } catch (Exception error) { reportFailure(app,error); }
        });
    }

    @Override public boolean onStartJob(JobParameters params) {
        running = WORKER.submit(() -> {
            boolean retry = true;
            try { retry = send(this); } catch (Exception error) { reportFailure(this,error); }
            if (!Thread.currentThread().isInterrupted()) jobFinished(params,retry);
        });
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (running != null) running.cancel(true);
        return true;
    }

    private static synchronized void reportFailure(Context context, Exception error) {
        try {
            JSONObject data = read(context);
            if (!data.has("key")) return;
            write(context,data.put("message","Ошибка отправки (" + error.getClass().getSimpleName()
                + "). Повторите синхронизацию"));
        } catch (Exception storageError) {
            android.util.Log.e("NaryadyFinance","Не удалось сохранить статус отправки");
        }
    }

    private static boolean send(Context context) throws Exception {
        JSONObject data;
        synchronized (FinanceJob.class) {
            data = read(context);
            if (!data.has("key") || (!data.optBoolean("revoking") && !data.has("body"))) return false;
            write(context,data.put("message",data.optBoolean("revoking") ? "Отзываю доступ…" : "Отправляю…"));
        }
        boolean revoke = data.optBoolean("revoking");
        if (!data.has("key") || (!revoke && !data.has("body"))) return false;
        HttpsURLConnection http = (HttpsURLConnection) new URL(data.getString("url") + "/snapshot").openConnection();
        int code = 0;
        String networkFailure = "";
        try {
            http.setInstanceFollowRedirects(false);
            http.setConnectTimeout(15000);
            http.setReadTimeout(20000);
            http.setRequestProperty("Authorization","Bearer " + data.getString("key"));
            http.setRequestProperty("X-Revision",data.getString("revision"));
            http.setRequestMethod(revoke ? "DELETE" : "PUT");
            if (!revoke) {
                http.setRequestProperty("Content-Type","application/json");
                http.setDoOutput(true);
                try (OutputStream out = http.getOutputStream()) {
                    out.write(data.getString("body").getBytes(StandardCharsets.UTF_8));
                }
            }
            code = http.getResponseCode();
        } catch (IOException error) {
            // Only the exception type is shown. URLs, keys and payloads stay private.
            networkFailure = " (" + error.getClass().getSimpleName() + ")";
        } finally { http.disconnect(); }
        synchronized (FinanceJob.class) {
            if (read(context).optLong("revision") != data.optLong("revision")) return false;
            if (code == 204) {
                if (revoke) state(context).delete();
                else {
                    data.remove("body");
                    write(context,data.put("last",System.currentTimeMillis()).put("message","Синхронизировано"));
                }
                return false;
            }
            if (code == 401 && !data.has("last") && !revoke) {
                write(context,new JSONObject().put("message","Ключ отклонён. Проверьте настройки сервера"));
                return false;
            }
            write(context,data.put("message",(revoke ? "Отзыв не подтверждён" : "Ошибка синхронизации")
                + (code == 0 ? " · нет связи" + networkFailure : " · HTTP " + code)));
            return code == 0 || code >= 500 || code == 429;
        }
    }
}
