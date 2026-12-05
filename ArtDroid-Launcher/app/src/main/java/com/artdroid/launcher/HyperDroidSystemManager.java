package com.artdroid.launcher;

import android.app.ActivityManager;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Environment;
import android.provider.AlarmClock;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;

/**
 * Genuine Java Android SDK helper for HyperDroid PC Launcher actions:
 * Google/Web launching, native functional app intents (Camera, Contacts, Phone, Messages,
 * Downloads, Play Store, Clock), DownloadManager integration, and safe multitasking status.
 */
public final class HyperDroidSystemManager {

    private final Context context;

    public HyperDroidSystemManager(Context context) {
        this.context = context.getApplicationContext();
    }

    public boolean launchRole(String role) {
        if (role == null) return false;
        Intent intent = null;
        switch (role) {
            case "browser":
                intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_BROWSER);
                break;
            case "google_search":
                intent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com"));
                break;
            case "gallery":
                intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_GALLERY);
                break;
            case "music":
                intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MUSIC);
                break;
            case "camera":
                intent = new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA);
                break;
            case "calculator":
                intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALCULATOR);
                break;
            case "calendar":
                intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR);
                break;
            case "clock":
                intent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
                break;
            case "contacts":
                intent = new Intent(Intent.ACTION_VIEW, ContactsContract.Contacts.CONTENT_URI);
                break;
            case "phone":
                intent = new Intent(Intent.ACTION_DIAL);
                break;
            case "messages":
                intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MESSAGING);
                break;
            case "downloads":
                intent = new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS);
                break;
            case "playstore":
                intent = context.getPackageManager().getLaunchIntentForPackage("com.android.vending");
                if (intent == null) {
                    intent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store"));
                }
                break;
            case "settings":
                intent = new Intent(Settings.ACTION_SETTINGS);
                break;
            default:
                break;
        }
        if (intent == null) return false;
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(intent);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    public boolean isPackageInstalled(String packageName) {
        if (packageName == null || packageName.trim().isEmpty()) return false;
        try {
            PackageManager pm = context.getPackageManager();
            return pm.getLaunchIntentForPackage(packageName) != null;
        } catch (Exception ignored) {
            return false;
        }
    }

    public boolean enqueueDownload(String rawUrl, String suggestedName) {
        if (rawUrl == null || rawUrl.trim().isEmpty()) return false;
        String url = rawUrl.trim();
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            url = "https://" + url;
        }
        try {
            DownloadManager dm = (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) return false;
            String fileName = (suggestedName != null && !suggestedName.trim().isEmpty())
                    ? suggestedName.trim().replaceAll("[^a-zA-Z0-9._-]", "_")
                    : "artdroid_download.bin";
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle(fileName);
            req.setDescription("ArtDroid Browser Download");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
            dm.enqueue(req);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    public String getRunningProcessesJson() {
        JSONArray arr = new JSONArray();
        try {
            ActivityManager am = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return arr.toString();
            List<ActivityManager.RunningAppProcessInfo> procs = am.getRunningAppProcesses();
            if (procs == null) return arr.toString();
            for (ActivityManager.RunningAppProcessInfo info : procs) {
                if (info == null || info.processName == null) continue;
                JSONObject obj = new JSONObject();
                obj.put("processName", info.processName);
                obj.put("pid", info.pid);
                obj.put("importance", info.importance);
                arr.put(obj);
            }
        } catch (Exception ignored) {
        }
        return arr.toString();
    }
}
