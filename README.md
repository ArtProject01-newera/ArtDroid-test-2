# ArtDroid Launcher — Windows Edition

**YOUR PHONE. YOUR DESKTOP. YOUR WORLD.**

This repository contains the complete native Android Home Launcher project inside [`ArtDroid-Launcher/`](./ArtDroid-Launcher/README.md), along with the root GitHub Actions APK build workflow in [`.github/workflows/android-build.yml`](./.github/workflows/android-build.yml).

## Quick Links

- **Android Project Documentation & Setup**: [`ArtDroid-Launcher/README.md`](./ArtDroid-Launcher/README.md)
- **GitHub Actions APK Builder**: [`.github/workflows/android-build.yml`](./.github/workflows/android-build.yml)
- **License**: [`ArtDroid-Launcher/LICENSE`](./ArtDroid-Launcher/LICENSE)

## Automated APK Build

Every push to `main`, pull request to `main`, or manual trigger in the **Actions** tab compiles `ArtDroid-Launcher` and uploads:

- `ArtDroid-Debug-APK` (`ArtDroid-Launcher/app/build/outputs/apk/debug/*.apk`)
- `ArtDroid-Release-APK` (`ArtDroid-Launcher/app/build/outputs/apk/release/*.apk`)
