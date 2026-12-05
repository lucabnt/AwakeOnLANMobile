# Releasing

How the maintainer builds, signs and publishes a version. The repository is `lucabnt/AwakeOnLANMobile`, branch `main`.

## Rules

- Every published build has a new version and higher version codes. Never replace an existing tag or release file, and never rename an old APK as a new version: the version is inside the APK.
- Always sign with the same maintainer key, otherwise users cannot update. Expected certificate SHA-256:
  `b28b8a226b2e27771f5ba5a276ed16b5235c1b3d764a802bc68610e69e284fe9`
- Keystore, passwords and APKs never go into Git.
- Release candidates (`-rc.N`) are published as **prerelease**; only stable versions become *latest*.

## 1. Set the version

Update the version in three places:

| File | Field |
|---|---|
| `package.json` and `package-lock.json` | `version`, e.g. `1.2.0-rc.4` |
| `android/app/build.gradle` | `versionName` (same text) and `versionCode` |

`versionCode` is the base code; it must be higher than the last published one (`100203` for 1.2.0-rc.4). The build turns it into one code per architecture: base × 100 + 1 (`armeabi-v7a`), 2 (`arm64-v8a`), 3 (`x86`), 4 (`x86_64`). For example `100203` → `10020301`…`10020304`.

Write the release notes in `docs/releases/v<version>.md` (for example `docs/releases/v1.2.0-rc.4.md`). They are for users: what changed and known limits, no build instructions. The automated workflow below reads this exact file name.

Merge to `main` and wait for CI to pass.

## 2. Build and sign

From a clean checkout of the release commit, with JDK 17:

1. Open `android/` in Android Studio.
2. **Build → Generate Signed App Bundle / APK → APK**, choose the existing maintainer keystore and alias, variant **release**.
3. Wait for *BUILD SUCCESSFUL* and use **Locate** to find the four APKs (usually in `android/app/release/`).

Do not run other builds on the project at the same time: on Windows a locked file can make the build fail.

Alternatively set `RELEASE_STORE_FILE`, `RELEASE_STORE_PASSWORD`, `RELEASE_KEY_ALIAS` and `RELEASE_KEY_PASSWORD` and run `./gradlew assembleRelease` in `android/`; the APKs go to `android/app/build/outputs/apk/release/`.

## 3. Verify each APK

The tools are in the Android SDK folder `build-tools/35.0.0/`:

```powershell
apksigner.bat verify --verbose --print-certs "file.apk"
aapt.exe dump badging "file.apk"
zipalign.exe -c -P 16 4 "file.apk"
```

Check for each file: valid signature with the certificate above, `versionName` and the architecture's `versionCode`, package `com.awakeonlanmobile`, 16 KiB alignment.

Android Studio may leave `-unsigned` in the name of a signed file. After verifying, copy the four files to a folder outside Git (for example `release-artifacts/<version>/signed/`) named `awakeonlanmobile-<abi>-<version>.apk`, with `<abi>` = `armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`.

## 4. Checksums

In the folder that contains only the four final APKs:

```powershell
Get-ChildItem -File -Filter '*.apk' | Sort-Object Name | ForEach-Object {
    '{0}  {1}' -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant(), $_.Name
} | Set-Content -LiteralPath 'SHA256SUMS.txt' -Encoding ascii
```

## 5. Test on a phone

Install over the previous published version **without uninstalling**: devices and automations must still be there. Then check Wake from the list, widget and tile, the features changed in this version, and both themes.

## 6. Publish

1. On GitHub, **Releases → Draft a new release**. Tag `v<version>` on the release commit of `main`; title `v<version> — <short summary>`; description from the release notes.
2. Attach the four signed APKs and `SHA256SUMS.txt`. Nothing else.
3. Tick **Set as a pre-release** for release candidates. Save as draft, check names and checksums, then publish.

### Optional: automated build

The **Prepare signed release draft** workflow (`.github/workflows/CD.yml`) runs only by hand. Give it an existing tag equal to `v` + `package.json` version. It runs the checks, builds signed APKs, computes checksums and creates a **draft** release with `docs/releases/<tag>.md` as text.

It needs the `production` environment secrets `RELEASE_STORE_FILE_BASE64` (the keystore in base64), `RELEASE_STORE_PASSWORD`, `RELEASE_KEY_ALIAS` and `RELEASE_KEY_PASSWORD`, using the same maintainer key. Do not also create a manual release for the same tag.

## Before a stable 1.2.0

The release candidates were tested on an Android 15 emulator only. Before publishing a stable version, check on real phones:

- a real PC wakes from app, widget, tile and automation;
- wake routing with Wi-Fi without internet plus mobile data, and with a VPN (capture the packet on the LAN);
- scheduled rules with the screen off for a long time (Doze), with exact-alarm permission granted, denied and revoked;
- after reboot, app update, force-stop, and on a phone with aggressive battery saving;
- Wi-Fi rules in the background;
- MacroDroid on a real phone;
- backup from one phone to another;
- IP recovery by MAC on Android 7–9;
- older Android versions (7, 8, 10, 12, 14).
