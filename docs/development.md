# Development

How to build the app, run the tests and find your way around the code.

## Requirements

- Node.js 22.13 or newer, npm 11.17 (`npm@11.17.0` is pinned in `package.json`)
- JDK 17
- Android SDK 35, NDK `27.1.12297006` and CMake (install them from Android Studio's SDK Manager)
- An emulator or an Android phone with USB debugging, to run the app

## Set up

```sh
git clone https://github.com/lucabnt/AwakeOnLANMobile.git
cd AwakeOnLANMobile
npm ci
```

Use `npm ci`, not `npm install`: the repository's `.npmrc` and lockfile install some patched local packages (see [dependency maintenance](../tools/dependencies/README.md)).

## Run the app

```sh
npm start          # terminal 1: Metro, the JavaScript bundler
npm run android    # terminal 2: builds and installs the debug app
```

## Check your changes

These are the checks CI runs on every push to `main` and every pull request:

```sh
npx tsc --noEmit                 # type check
npm test -- --runInBand          # JavaScript tests (Jest)
npm run test:dependencies        # regression tests for the patched packages
npm run lint                     # ESLint
npm run audit:dependencies       # npm audit, fails on any known vulnerability
```

`./format.sh` formats C++ (clang-format) and TypeScript (Prettier); it needs a POSIX shell.

### Android tests

```sh
cd android
./gradlew connectedDebugAndroidTest    # Windows: gradlew.bat
```

They run on a connected emulator or phone and cover encrypted storage, backup, widget, tile, automations and network features. Use a **disposable emulator**: the tests temporarily replace the app's data and the Quick Settings tile. Network tests need the emulator's Wi-Fi and location turned on. CI compiles these tests but does not run them.

`MacroDroidAcceptanceTest` is skipped unless you pass `-e macrodroidAcceptance true`; it waits for a real MacroDroid macro and is meant for manual checks.

### C++ tests

On Linux (or WSL), with a C++20 compiler:

```sh
c++ -std=c++20 -Wall -Wextra -Werror -fsanitize=address,undefined -pthread \
  -Icpp cpp/tests/security_tests.cpp cpp/utils.cpp cpp/a_wake_on_lan.cpp cpp/net_scan.cpp \
  -o /tmp/awakeonlan-security-tests
/tmp/awakeonlan-security-tests
```

They check input validation, the magic packet, scan cancellation and time limits. CI runs them with `clang++`.

## Build an APK

```sh
cd android
./gradlew assembleRelease    # Windows: gradlew.bat assembleRelease
```

The output is four APKs, one per CPU architecture, in `android/app/build/outputs/apk/release/`. Without signing settings they are unsigned (`-unsigned.apk`) and cannot be installed. To sign, set `RELEASE_STORE_FILE`, `RELEASE_STORE_PASSWORD`, `RELEASE_KEY_ALIAS` and `RELEASE_KEY_PASSWORD` in the environment, or use Android Studio. Publishing is described in [RELEASING.md](RELEASING.md).

## Where things are

The interface is React Native (TypeScript). Wake, storage, widgets and automations are native Android code (Kotlin), so they also work when the interface is not running. Address validation and network scans are in C++.

| To change… | Look in |
|---|---|
| Screens and tabs | `src/screens/`, `src/components/TabNavigator.tsx` |
| Device form and validation | `src/components/DeviceForm.tsx`, `src/storage/deviceStorage.ts` |
| Loading and saving devices from the interface | `src/contexts/DeviceContext.tsx` |
| Status indicator in the device list | `src/services/useDeviceStatus.ts`, `DeviceMonitor.kt` |
| Automation screens and editor | `src/screens/AutomationScreen.tsx`, `src/components/AutomationEditor.tsx`, `src/services/automation.ts` |
| Sending the magic packet (app, widget, tile, automations) | `WidgetDevice.kt` (packet), `DeviceNetwork.kt` (socket and Wi-Fi routing) |
| Encrypted device archive | `ProtectedDeviceStore.kt`, `DeviceStorageAccess.kt`, `DeviceStorageModule.kt` |
| Encrypted backup | `DeviceBackup.kt`, `DeviceBackupActivity.kt` |
| Widget and Quick Settings tile | `WakeWidget*.kt`, `WidgetPinReceiver.kt`, `WakeTileService.kt` |
| Automation rules, scheduling, MacroDroid receiver | `AutomationRule.kt`, `AutomationScheduler.kt`, `AutomationEngine.kt`, `AutomationReceivers.kt`, `AutomationStore.kt` |
| Wi-Fi automations | `WifiAutomation.kt` |
| Diagnostics and IP recovery | `NetworkTools.kt` |
| MAC/IP validation and network scan | `cpp/utils.cpp`, `cpp/net_scan.cpp`; interface in `specs/NativeModule.ts` |
| Tests | `__tests__/` (Jest), `android/app/src/androidTest/` (Android), `cpp/tests/` (C++) |

Kotlin files are in `android/app/src/main/java/com/awakeonlanmobile/`. The `ios/` folder is an unmaintained scaffold from the original project.

Design and security choices are explained in the [technical notes](technical-notes.md).
