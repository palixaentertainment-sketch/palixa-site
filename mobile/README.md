# Palixia Mobile (Expo)

This is a separate Expo React Native app inside the existing Palixia repository. It does not replace or modify the Next.js website. Both clients use the same Supabase project so existing Palixia accounts and content remain shared.

## Current foundation

- Native Android and iOS app shell with Palixia's white/purple design and light/dark appearance toggle.
- Existing Supabase email/password sign-in and reader registration.
- Google OAuth flow using the existing Supabase Google provider (requires mobile redirect configuration).
- Home and Discover powered by the existing `book_cards` view.
- Book details and published chapter list from existing `books` and `chapters` tables.
- Chapter reading, bookmark toggles, and read tracking using existing tables/RPC.
- Community feed, post creation and likes using existing community tables.
- Reading progress list, profile, author book list and Sparks balance/history.
- Navigation entry points for groups and notifications.

Some advanced workflows (native rich chapter editor/uploads, group invitations and moderation, full notification delivery, Sparks purchase/tipping checkout, and complete library shelf management) need a second integration pass against the live schema and server endpoints. The existing website remains available for those workflows while the mobile app is completed.

## Setup

1. Install Node.js LTS and run `npm install` inside this `mobile` folder.
2. Copy `.env.example` to `.env`.
3. Fill in the same Supabase Project URL and **anon public** key used by the website. Do not use a service-role key.
4. Set `EXPO_PUBLIC_SITE_URL` to the canonical live Palixia website URL.
5. Run `npx expo start` and scan the QR code with Expo Go.

## Google sign-in

In Supabase Authentication > URL Configuration, add the Expo development redirect URL shown by Expo to the allowed redirect URLs. Configure the Google provider in Supabase as it is already configured for the website. For production builds, register the app scheme `palixia://` and add the matching redirect URI to Supabase.

## Important

- Do not add secrets to GitHub or the app bundle. The Supabase anon key is designed for client use; database row-level security must remain enabled.
- Never put the Supabase service-role key in this app.
- This project is a mobile client, not a new backend. It intentionally reads/writes the existing Palixia database.
- Verify every query against the current Supabase policies before public release. Do not disable RLS to make a screen work.
- Do not submit to either app store until authentication, account deletion, payments, privacy disclosures, push notifications, and device testing are complete.