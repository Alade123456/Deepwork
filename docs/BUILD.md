# Build Deep Work for Android

Use Node 22.18 or newer, npm, a JDK 17, and Android Studio with the SDK, NDK, and CMake required by Expo 58. Set `JAVA_HOME` to the JDK 17 directory and `ANDROID_HOME` to the Android SDK directory. Verify `java -version` and `adb devices -l` before running a device build. Gradle writes to its user cache and the project build directories.

On Windows, Expo prebuild sets a shorter CMake object path limit. Keep the checkout path short. If the bundled Ninja still fails to create a generated C++ directory, copy the SDK's CMake 3.22.1 directory and replace `bin/ninja.exe` in the copy. After prebuild, set `cmake.dir=C:/path/to/cmake-copy` in `android/local.properties` to use that copy. Download the replacement from the [Ninja 1.13.1 release](https://github.com/ninja-build/ninja/releases/tag/v1.13.1).

## Development build

```powershell
npm ci
npm test
npm run lint
npx tsc --noEmit
npx expo prebuild --platform android --no-install
npx expo run:android --device
```

Use [Firebase setup](FIREBASE_SETUP.md) to test Firebase. The debug variant can compile without a Firebase file for checking the manual UI. Run prebuild again when adding or replacing the file. Start Metro with `npx expo start --dev-client` after the native dev client is installed.

Get the debug certificate SHA-1 from `android/gradlew.bat signingReport` (run from `android/` on Windows). Use the release certificate from the key that signs the public APK.

## Signed judge APK on Windows

Generate a dedicated release signing key in a private directory if you do not already have one for this application ID. The command prompts for passwords and certificate fields. Use non-personal project information in fields that will appear in the publicly readable certificate.

```powershell
keytool -genkeypair -v -storetype PKCS12 -keystore C:\private\deep-work-release.p12 -alias deep-work -keyalg RSA -keysize 2048 -validity 10000
keytool -list -v -keystore C:\private\deep-work-release.p12 -alias deep-work
```

Register the release SHA-1 in Firebase before downloading the final `google-services.json`. Set the following variables in the private shell that will run Gradle. Use a fully qualified keystore path.

- `DEEP_WORK_KEYSTORE`
- `DEEP_WORK_STORE_PASSWORD`
- `DEEP_WORK_KEY_ALIAS`
- `DEEP_WORK_KEY_PASSWORD`
- `DEEP_WORK_RECAPTCHA_SITE_KEY`
- `DEEP_WORK_GOOGLE_SERVICES` when using a private path outside the project root

If this machine already has the generated Deep Work key in `.signing`, use that same key for the certificate you register. On the Windows account that generated it, load its DPAPI-protected password in your current shell without displaying it.

```powershell
$env:DEEP_WORK_KEYSTORE = (Resolve-Path -LiteralPath '.signing/deep-work-release.p12').Path
$env:DEEP_WORK_KEY_ALIAS = 'deep-work'
$protected = Get-Content -Raw -LiteralPath '.signing/password.dpapi' | ConvertTo-SecureString
$value = [pscredential]::new('deep-work', $protected).GetNetworkCredential().Password
$env:DEEP_WORK_STORE_PASSWORD = $value
$env:DEEP_WORK_KEY_PASSWORD = $value
Remove-Variable value, protected
```

```powershell
npx expo prebuild --platform android --no-install
Push-Location android
.\gradlew.bat --no-daemon :app:assembleRelease
Pop-Location
Get-FileHash -Algorithm SHA256 android\app\build\outputs\apk\release\app-release.apk
adb install android\app\build\outputs\apk\release\app-release.apk
```

Verify the APK with `apksigner verify --print-certs` and `apkanalyzer manifest print` from the Android SDK. The application ID is `com.aladevisuals.deepwork`, version `1.0.0` (code `1`), minSdk 26. The submission config keeps Hermes and disables minification. Inspect the actual generated release permissions before publishing.

If the phone has an app with the same package installed under a different signing certificate, install the release build on a separate test device or back up that app's local workspace before removing it. Store the private release key securely for updates. The release build expects reCAPTCHA Enterprise and rejects missing Firebase config, site key, or signing values.

## Clean source check

Run `node scripts/prepare-submission-source.cjs <new-directory>` from the working repository. The script copies buildable source, approved runtime assets, and docs to a new directory and checks for common credential patterns. Review source and media before publication. A separate public Git history keeps the private development history out of the judge repository.
