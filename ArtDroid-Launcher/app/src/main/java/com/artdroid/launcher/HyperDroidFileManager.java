package com.artdroid.launcher;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.text.format.Formatter;
import android.webkit.MimeTypeMap;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Genuine Java Android SDK File Manager supporting API 21 (Android 5.0) through API 35 (Android 15+).
 * Provides safe directory browsing, APK discovery, Create Folder, Rename, Copy, Move, Delete,
 * and FileProvider-backed file opening alongside Storage Access Framework.
 */
public final class HyperDroidFileManager {

    private final Context context;
    private final SimpleDateFormat dateFormat = new SimpleDateFormat("MMM d, yyyy", Locale.getDefault());

    public HyperDroidFileManager(Context context) {
        this.context = context.getApplicationContext();
    }

    @SuppressWarnings("deprecation")
    public File resolveRootDirectory(String rootKey) {
        if (rootKey == null || rootKey.trim().isEmpty()) {
            return Environment.getExternalStorageDirectory();
        }
        String key = rootKey.trim();
        if (key.startsWith("/")) {
            File candidate = new File(key);
            if (isPathSafe(candidate)) {
                return candidate;
            }
            return Environment.getExternalStorageDirectory();
        }
        switch (key.toLowerCase(Locale.US)) {
            case "downloads":
                return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            case "documents":
                return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS);
            case "pictures":
                return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES);
            case "music":
                return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC);
            case "videos":
            case "movies":
                return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES);
            default:
                return Environment.getExternalStorageDirectory();
        }
    }

    private boolean isPathSafe(File target) {
        if (target == null) return false;
        try {
            String canonicalTarget = target.getCanonicalPath();
            @SuppressWarnings("deprecation")
            File extRoot = Environment.getExternalStorageDirectory();
            File appExt = context.getExternalFilesDir(null);
            if (extRoot != null && canonicalTarget.startsWith(extRoot.getCanonicalPath())) {
                return true;
            }
            if (appExt != null && canonicalTarget.startsWith(appExt.getCanonicalPath())) {
                return true;
            }
        } catch (IOException ignored) {
            return false;
        }
        return false;
    }

    private boolean isValidFileName(String name) {
        if (name == null) return false;
        String trimmed = name.trim();
        return !trimmed.isEmpty()
                && !trimmed.equals(".")
                && !trimmed.equals("..")
                && !trimmed.contains("/")
                && !trimmed.contains("\\");
    }

    public String listFilesJson(String rootKeyOrPath) {
        JSONArray arr = new JSONArray();
        if ("apk".equalsIgnoreCase(rootKeyOrPath)) {
            listApkFiles(arr);
            return arr.toString();
        }
        if ("recent".equalsIgnoreCase(rootKeyOrPath)) {
            listRecentFiles(arr);
            return arr.toString();
        }

        File dir = resolveRootDirectory(rootKeyOrPath);
        File[] children = dir != null ? dir.listFiles() : null;
        if (children == null || children.length == 0) {
            return arr.toString();
        }

        List<File> filtered = new ArrayList<>();
        for (File f : children) {
            if (f != null && !f.getName().startsWith(".")) {
                filtered.add(f);
            }
        }

        Collections.sort(filtered, new Comparator<File>() {
            @Override
            public int compare(File a, File b) {
                if (a.isDirectory() != b.isDirectory()) {
                    return a.isDirectory() ? -1 : 1;
                }
                return a.getName().toLowerCase(Locale.getDefault())
                        .compareTo(b.getName().toLowerCase(Locale.getDefault()));
            }
        });

        int limit = Math.min(filtered.size(), 80);
        for (int i = 0; i < limit; i++) {
            arr.put(toJsonItem(filtered.get(i)));
        }
        return arr.toString();
    }

    @SuppressWarnings("deprecation")
    private void listApkFiles(JSONArray arr) {
        List<File> dirs = Arrays.asList(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                Environment.getExternalStorageDirectory()
        );
        Set<String> seen = new HashSet<>();
        int count = 0;
        for (File dir : dirs) {
            if (dir == null) continue;
            File[] list = dir.listFiles();
            if (list == null) continue;
            for (File f : list) {
                if (f != null && f.isFile() && f.getName().toLowerCase(Locale.US).endsWith(".apk")) {
                    if (seen.add(f.getAbsolutePath())) {
                        arr.put(toJsonItem(f));
                        count++;
                        if (count >= 40) return;
                    }
                }
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void listRecentFiles(JSONArray arr) {
        List<File> dirs = Arrays.asList(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS),
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
        );
        List<File> collected = new ArrayList<>();
        for (File dir : dirs) {
            if (dir == null) continue;
            File[] list = dir.listFiles();
            if (list == null) continue;
            for (File f : list) {
                if (f != null && f.isFile() && !f.getName().startsWith(".")) {
                    collected.add(f);
                }
            }
        }
        Collections.sort(collected, new Comparator<File>() {
            @Override
            public int compare(File a, File b) {
                return Long.compare(b.lastModified(), a.lastModified());
            }
        });
        int limit = Math.min(collected.size(), 30);
        for (int i = 0; i < limit; i++) {
            arr.put(toJsonItem(collected.get(i)));
        }
    }

    private JSONObject toJsonItem(File f) {
        JSONObject obj = new JSONObject();
        try {
            obj.put("name", f.getName());
            obj.put("isDirectory", f.isDirectory());
            obj.put("sizeLabel", f.isDirectory() ? "Folder" : Formatter.formatShortFileSize(context, f.length()));
            obj.put("sizeBytes", f.isDirectory() ? 0L : f.length());
            obj.put("date", dateFormat.format(new Date(f.lastModified())));
            obj.put("path", f.getAbsolutePath());
            obj.put("mimeType", f.isDirectory() ? "Directory" : guessMimeType(f.getName()));
            obj.put("canWrite", f.canWrite());
        } catch (Exception ignored) {
        }
        return obj;
    }

    public String guessMimeType(String fileName) {
        if (fileName == null) return "application/octet-stream";
        int dot = fileName.lastIndexOf('.');
        if (dot >= 0 && dot < fileName.length() - 1) {
            String ext = fileName.substring(dot + 1).toLowerCase(Locale.US);
            if ("apk".equals(ext)) return "application/vnd.android.package-archive";
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            if (mime != null && !mime.isEmpty()) return mime;
        }
        return "application/octet-stream";
    }

    public boolean createFolder(String parentRootOrPath, String folderName) {
        if (!isValidFileName(folderName)) return false;
        File parent = resolveRootDirectory(parentRootOrPath);
        if (parent == null || !parent.exists() || !parent.isDirectory() || !isPathSafe(parent)) {
            return false;
        }
        File target = new File(parent, folderName.trim());
        if (!isPathSafe(target)) return false;
        return !target.exists() && target.mkdirs();
    }

    public boolean renameItem(String sourcePath, String newName) {
        if (sourcePath == null || !isValidFileName(newName)) return false;
        File src = new File(sourcePath);
        if (!src.exists() || !isPathSafe(src)) return false;
        File parent = src.getParentFile();
        if (parent == null || !isPathSafe(parent)) return false;
        File dest = new File(parent, newName.trim());
        if (dest.exists() || !isPathSafe(dest)) return false;
        return src.renameTo(dest);
    }

    public boolean copyItem(String sourcePath, String destRootOrPath) {
        if (sourcePath == null) return false;
        File src = new File(sourcePath);
        File destDir = resolveRootDirectory(destRootOrPath);
        if (!src.exists() || destDir == null || !destDir.isDirectory()) return false;
        if (!isPathSafe(src) || !isPathSafe(destDir)) return false;
        File target = buildUniqueTarget(destDir, src.getName());
        return copyRecursive(src, target);
    }

    public boolean moveItem(String sourcePath, String destRootOrPath) {
        if (sourcePath == null) return false;
        File src = new File(sourcePath);
        File destDir = resolveRootDirectory(destRootOrPath);
        if (!src.exists() || destDir == null || !destDir.isDirectory()) return false;
        if (!isPathSafe(src) || !isPathSafe(destDir)) return false;
        File target = buildUniqueTarget(destDir, src.getName());
        if (src.renameTo(target)) return true;
        if (copyRecursive(src, target)) {
            return deleteRecursive(src);
        }
        return false;
    }

    public boolean deleteItem(String targetPath) {
        if (targetPath == null) return false;
        File target = new File(targetPath);
        if (!target.exists() || !isPathSafe(target)) return false;
        @SuppressWarnings("deprecation")
        File extRoot = Environment.getExternalStorageDirectory();
        if (extRoot != null && target.getAbsolutePath().equals(extRoot.getAbsolutePath())) {
            return false;
        }
        return deleteRecursive(target);
    }

    public boolean openLocalFile(String filePath) {
        if (filePath == null) return false;
        File file = new File(filePath);
        if (!file.exists() || file.isDirectory() || !isPathSafe(file)) return false;
        try {
            String authority = context.getPackageName() + ".fileprovider";
            Uri uri = FileProvider.getUriForFile(context, authority, file);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, guessMimeType(file.getName()));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private File buildUniqueTarget(File destDir, String fileName) {
        File candidate = new File(destDir, fileName);
        if (!candidate.exists()) return candidate;
        int dot = fileName.lastIndexOf('.');
        String base = dot > 0 ? fileName.substring(0, dot) : fileName;
        String ext = dot > 0 ? fileName.substring(dot) : "";
        int n = 1;
        while (candidate.exists() && n < 100) {
            candidate = new File(destDir, base + " (" + n + ")" + ext);
            n++;
        }
        return candidate;
    }

    private boolean copyRecursive(File src, File dest) {
        if (src.isDirectory()) {
            if (!dest.exists() && !dest.mkdirs()) return false;
            File[] children = src.listFiles();
            if (children != null) {
                for (File child : children) {
                    if (!copyRecursive(child, new File(dest, child.getName()))) {
                        return false;
                    }
                }
            }
            return true;
        }
        try (InputStream in = new FileInputStream(src);
             OutputStream out = new FileOutputStream(dest)) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = in.read(buf)) > 0) {
                out.write(buf, 0, len);
            }
            return true;
        } catch (IOException ignored) {
            return false;
        }
    }

    private boolean deleteRecursive(File target) {
        if (target.isDirectory()) {
            File[] children = target.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursive(child);
                }
            }
        }
        return target.delete();
    }
}
