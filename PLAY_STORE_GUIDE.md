# Google Play Store Publishing Guide — CNGGo (`com.cnggo.app`)

## 1. Prerequisites
1. Register a **Google Play Console** account at https://play.google.com/console ($25 one-time fee + ID verification).
   - *Note for new personal developer accounts:* Google Play requires at least 12 closed testers opted in for 14 consecutive days before Production release unlocks.
2. Create an app named **CNGGo** (`com.cnggo.app`) — Free, App category: **Maps & Navigation**.

## 2. Generate Your Permanent Upload Keystore (Required for Signed `.aab`)
Run once in a terminal with Java `keytool` (included with Android Studio or Eclipse Temurin JDK 21):

```bash
keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias cnggo-upload
```

Encode the `.jks` file to Base64 and add these **4 Repository Secrets** in GitHub (`DebjitHazra01/cnggo` → **Settings → Secrets and variables → Actions**):
- `ANDROID_KEYSTORE_BASE64`: Base64 contents of `upload-keystore.jks`
- `ANDROID_KEYSTORE_PASSWORD`: Your keystore password
- `ANDROID_KEY_ALIAS`: `cnggo-upload`
- `ANDROID_KEY_PASSWORD`: Your key password

> Once saved, run the **Build CNGGo Mobile Apps (Android & iOS)** workflow on GitHub Actions to generate **`CNGGo-PlayStore-Signed-AAB`** (`app-release.aab`). Keep `upload-keystore.jks` backed up safely — never commit it to Git!

## 3. Store Listing Assets & URLs
- **App Icon (512×512 PNG):** `store-assets/playstore-icon-512x512.png`
- **Feature Graphic (1024×500 PNG):** `store-assets/playstore-feature-graphic-1024x500.png`
- **Privacy Policy URL:** `https://cnggo-app.onrender.com/privacy`
- **Delete Account URL (Data Safety):** `https://cnggo-app.onrender.com/privacy#account-deletion`

## 4. Play Console Declarations Checklist
- **Data Safety:**
  - Collects: Name, Email address, User-generated content (queue reports, reviews, station chat), Approximate & Precise location (foreground only, optional/user-triggered for nearby pump search).
  - Data encrypted in transit (HTTPS).
  - Account deletion available both in-app and via `https://cnggo-app.onrender.com/privacy#account-deletion`.
- **App Access:** Provide demo driver credentials (`driver@smartcng.demo` / `Driver@123`) under **App content → App access** so Google reviewers can test logged-in features.
