# ArtDroid Launcher — Windows Edition

**YOUR PHONE. YOUR DESKTOP. YOUR WORLD.**

ArtDroid Launcher is a real, native Android Home Launcher written in Kotlin with Android Native Views, ViewBinding, MVVM architecture, and Room persistence. Inspired by Windows 11 Fluent Design, it registers as an official Android `HOME` application (`MAIN` / `HOME` / `DEFAULT`), launches real installed Android applications via `PackageManager`, and runs across **Android 5.0 (API 21) through Android 15 (API 35)**.

---

## Key Features

- **Real Default Android Home Launcher**: Registers `MAIN`, `HOME`, and `DEFAULT` intent filters on `LauncherActivity`, supports `RoleManager.ROLE_HOME` on Android 10+ and Home Settings on Android 5.0–9.0, handles Home button presses, screen rotation, and reboot recovery (`BootReceiver`).
- **Windows 11-Inspired Desktop**: Custom original Fluent wallpapers, responsive grid layout (portrait, landscape, and tablets), drag-and-drop shortcut reordering (`ItemTouchHelper`), desktop folders, rename/remove context menus, and live clock, date, battery, and network status.
- **Centered Windows Taskbar**: Start button, search, app drawer, File Explorer, Settings, Recent Apps switcher, pinned/recent apps strip, system tray (network, battery, clock/date), plus transparent, dark, light, rounded, compact, and auto-hide customization.
- **Start Menu Overlay**: User profile header, live search across installed apps, pinned apps, recommended/recent apps, category filtering, and Power/Session menu.
- **Application Drawer**: Queries launchable Android apps via `PackageManager` (with `<queries>` manifest declarations for Android 11+), A-Z and Recently Used sorting, search, app details, and pinning to Desktop, Start Menu, or Taskbar.
- **Windows-Style File Explorer**: Storage Access Framework (`ACTION_OPEN_DOCUMENT_TREE` + `DocumentFile`) alongside scoped public folders (Internal, Downloads, Documents, Pictures, Videos, Music, Recent), Grid/List views, search, folder creation, renaming, and `FileProvider` opening.
- **ArtDroid Settings**: Complete 11-category Settings app covering System, Personalization, Display, Sound, Network, Battery, Storage, Applications, Language, Date & Time, and About ArtDroid.
- **Control Center & Notification Center**: Quick settings panel with real Wi-Fi, Bluetooth, Airplane mode, Volume, Brightness, and Battery shortcuts, plus `NotificationListenerService` integration with an explicit user permission guide.
- **Widget System**: 8 native launcher widgets (Digital Clock, Calendar, Quick Notes, Battery, Storage, Weather Snapshot, Media Controls, and App Shortcut Tiles).
- **Low RAM Optimization**: Automatic detection for 2–3 GB RAM devices, LRU icon caching (`LruCache`), sampled bitmap decoding (`RGB_565`), and toggles to reduce blur and animations.

---

## Technology Stack

- **Language**: Kotlin 2.0.21
- **UI**: Android Native Views + Material 3 + ViewBinding (minSdk 21 compatible)
- **Architecture**: MVVM (`ViewModel`, `LiveData`, `AppRepository`)
- **Database & Storage**: Room 2.6.1 (KSP) + `SharedPreferences`
- **Concurrency**: Kotlin Coroutines & Flow
- **Build System**: Gradle Kotlin DSL (AGP 8.7.3, Gradle 8.9, Java 17)

---

## Requirements

- **Android Device**: Android 5.0 (API 21) or higher (tested targets: API 21–35 compatibility rules; compileSdk 35)
- **Build Tools**: JDK 17, Android SDK Platform 35, Android Build-Tools 35.0.0, Gradle 8.9

---

## Build APK Locally

1. Open the `ArtDroid-Launcher` directory in **Android Studio** (Ladybug or newer) or run from terminal:
   ```bash
   cd ArtDroid-Launcher
   gradle assembleDebug
   ```
   *(If `gradle/wrapper/gradle-wrapper.jar` is present, you may run `./gradlew assembleDebug`.)*
2. Output debug APK path:
   ```
   app/build/outputs/apk/debug/app-debug.apk
   ```
3. Run JVM unit tests:
   ```bash
   gradle testDebugUnitTest
   ```

---

## Automated GitHub Actions APK Builder

This repository includes `.github/workflows/android-build.yml`, which automatically runs on every push to `main`, every pull request to `main`, or manual `workflow_dispatch`:

1. Sets up **Java 17 (Temurin)**, **Android SDK**, and **Gradle 8.9**.
2. Executes `testDebugUnitTest`.
3. Builds `app-debug.apk` and uploads it as the `ArtDroid-Debug-APK` workflow artifact.
4. Builds `app-release.apk` and uploads it as `ArtDroid-Release-APK`.

### Release Signing with GitHub Secrets

Never commit `.jks` keystores or passwords to GitHub. To produce a signed `app-release.apk` in GitHub Actions, configure these repository secrets under **Settings > Secrets and variables > Actions**:

- `KEYSTORE_BASE64`: Base64-encoded `.jks` keystore (`base64 -w 0 release.jks`)
- `KEYSTORE_PASSWORD`: Keystore password
- `KEY_ALIAS`: Key alias
- `KEY_PASSWORD`: Key password

---

## Installation & Default Home Launcher Setup

1. Download `ArtDroid-Debug-APK` (or `ArtDroid-Release-APK`) from the GitHub Actions run **Artifacts** tab, or build locally.
2. Install the APK on your Android device (enable *Install unknown apps* if sideloading).
3. Open **ArtDroid Launcher** and tap **Set as Default Home Launcher**.
4. Confirm **ArtDroid Launcher** in the system Default Home dialog (or go to **Android Settings > Apps > Default apps > Home app**).
5. Press the **Home** button to enter the ArtDroid Windows 11 Desktop.

---

## Troubleshooting

- **Apps not appearing in App Drawer on Android 11+**: Verify `<queries>` with `ACTION_MAIN` / `CATEGORY_LAUNCHER` is intact in `AndroidManifest.xml`.
- **Notifications not showing in Notification Center**: Notification Access must be explicitly granted in Android Settings > Notification Access > *ArtDroid Notification Center*.
- **File Explorer cannot create/rename folders in Android 11+**: Tap **SAF Folder** in File Explorer and authorize a target directory via Android's Storage Access Framework picker.

---

## License

MIT License — see [`LICENSE`](./LICENSE).
