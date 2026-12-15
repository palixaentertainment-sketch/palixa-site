# Palixia Mobile (Expo)

Native Android and iOS client for Palixia. This app uses the existing Palixia Supabase project and does not replace or modify the live website.

## Connected features in this build

- Existing Supabase email/password authentication and reader registration.
- Google sign-in flow (requires the Google provider and mobile redirect URI to be configured in Supabase).
- Home and Discover catalogue using the live `book_cards` view.
- Book details, published chapter list and native chapter reader.
- Chapter bookmarks, book-level Want to Read saves and reading progress records.
- Community feed, post creation and likes.
- Public reading-group discovery, creation and joining.
- Notifications feed and mark-as-read action.
- Reader profile, author book list and Sparks ledger history/balance estimate.
- Light/dark appearance and mobile tab navigation.

## Not yet complete

The native author studio is currently a book-list view; full chapter composition, image uploads, publishing controls and author earnings/withdrawal management still need implementation. Group chat, invite links, richer community replies, push notifications, Sparks purchases and tipping checkout are also not yet enabled in the native app. The existing website remains available for those workflows. Do not treat the app as production-ready until these are implemented and tested.

## Local setup

1. Install Node.js 22.13 or newer.
2. Clone this repository and switch to `mobile-expo-foundation`.
3. Open a terminal in the `mobile` directory and run `npm install`.
4. Copy `.env.example` to `.env`.
5. Add the Palixia Supabase Project URL and **publishable key**. A legacy anon key is also supported. Never use a service-role or secret key in the app.
6. Run `npx expo install --fix` to align Expo packages with SDK 58, then run `npx expo start`.
7. Install the matching Expo Go version on Android and scan the QR code. If the phone and laptop cannot connect directly, run `npx expo start --tunnel`.

## Build an installable Android APK

Install EAS CLI, sign in to Expo, then run:

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

The preview profile creates an installable APK for device testing. Production builds and store submission require their own signing and developer-account setup.

## Google sign-in

Configure the Google provider in Supabase Authentication. Add the app's redirect URI to Supabase's allowed redirect URLs. The app scheme is `palixia://`; for local Expo development the exact redirect URI may differ, so follow the URI shown by the auth flow and configure it in Supabase. Test Google sign-in on a real device before release.

## Security and release checklist

- The Supabase publishable/anon key is intended for client-side use. Never include a service-role or secret key.
- Keep Row Level Security enabled. The mobile client must respect the same policies as the website.
- The catalogue view uses `security_invoker=true` and existing published-book policies.
- Confirm account deletion, privacy disclosures, payment/tipping endpoints, push notification permissions and all device flows before public release.
- The mobile app has not yet been built or device-tested. Do not merge this branch into `main` until the checks pass and the core flows are tested.
