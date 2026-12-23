# Mobile App — Flutter (Android First)

Connects to the exact same Django REST API (`/api/v1/`) used by the React customer site and shop dashboard.

## Running on Android

1. Install Flutter 3.24+ and Android Studio / Android SDK (verify with `flutter doctor`).
2. Generate the native Android runner folder inside `mobile/` (keeps all `lib/` code intact):
   ```powershell
   cd C:\Users\USER\.gemini\antigravity\scratch\fashion-marketplace\mobile
   flutter create --platforms=android .
   ```
3. In `android/app/src/main/AndroidManifest.xml`, add inside `<manifest>`:
   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
   <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
   ```
   And for **local HTTP dev only**, add `android:usesCleartextTraffic="true"` on `<application>`. (Remove before production release—production uses HTTPS!)
4. Install packages and run on an Android emulator (the emulator reaches host `localhost` via `10.0.2.2`):
   ```powershell
   flutter pub get
   flutter analyze
   flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8001/api/v1
   ```
   For a **physical Android phone** on the same Wi-Fi, replace `10.0.2.2` with your computer’s LAN IP (e.g. `http://192.168.1.10:8001/api/v1`) and add that IP to `ALLOWED_HOSTS` in `backend/.env`.

## Demo Customer Account
- `ananya@example.com` / `Customer123!`
