# Palixia Android wrapper (Trusted Web Activity)

This project packages the existing https://palixia.com website. It does not recreate the reader, author dashboard, wallet, community, authentication, or database in a second app.

## App identity

- App name: Palixia
- Android application ID: com.palixia.app
- Launch URL: https://palixia.com/?app=1
- Wrapper: Android Browser Helper / Trusted Web Activity (TWA)

The ?app=1 launch flag is intended to activate Palixia's shared app-mode website experience. The website-side app-mode change is tracked separately and must be reviewed before release.

## Build a test APK

The repository workflow named Build Palixia Android TWA can be started manually from GitHub Actions. It builds a debug APK and uploads it as an artifact. The workflow downloads the current Palixia app icon from the live website so the Android launcher uses the existing brand artwork.

A debug APK is for device testing only. Its debug signing certificate is not a release signing key.

## Full-screen verification

Android will only display Palixia as a verified, browser-chrome-free TWA after Digital Asset Links are configured:

1. Build and install the debug APK.
2. Copy the SHA-256 signing-certificate fingerprint from the workflow summary.
3. Add that fingerprint to https://palixia.com/.well-known/assetlinks.json, using package name com.palixia.app.debug for this debug build.
4. Rebuild and reinstall the debug APK, then verify that the app opens as a TWA.

For a production APK/AAB, use the permanent release application ID com.palixia.app, a stable signing keystore, and a matching release fingerprint in the production domain's assetlinks.json. Do not generate a new release key for every build. Keep the private keystore and passwords in protected GitHub Actions secrets; never commit them.

## Push notifications

For a TWA that runs the website, the existing website Web Push implementation (service worker + VAPID + subscription records) is the right first integration. A separate native notification stack is not needed just to receive web push while the TWA is installed. Automatic delivery still needs to be connected to Palixia's existing in-site notification events and tested on a real Android device.

## Important

- No production website code, Supabase schema, live data, or signing key is changed by this wrapper scaffold.
- The debug package ID has a .debug suffix so it can be installed alongside any future production Palixia app.
- The production signing key and final Digital Asset Links entry are release prerequisites.
