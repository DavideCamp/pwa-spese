# Finance dashboard

A mobile-first React, TypeScript, Vite and shadcn/ui-style starter for the Finance project. It includes a responsive dashboard, Supabase Auth (email/password and Google OAuth), and an installable PWA shell.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Add the Finance Supabase project's publishable key as `VITE_SUPABASE_PUBLISHABLE_KEY`. The project URL is already set in the example.
3. Run `npm install` and `npm run dev`.

Without Supabase credentials the app opens in a clearly labelled preview mode with illustrative sample figures. Once both environment values are present, users must sign in before seeing the dashboard.

## Google sign-in

Google login is supported by Supabase Auth. To enable it, first activate the Finance project in Supabase. In **Authentication → Providers → Google**, enable Google and add the OAuth Web client ID and secret from Google Cloud Console. In Google's OAuth client, set the authorized redirect URI to `https://ieuzlaigihccjwvaqiwj.supabase.co/auth/v1/callback`. In Supabase's URL configuration, allow the local app URL and the deployed Vercel URL. The app calls Supabase's `signInWithOAuth({ provider: 'google' })` flow.

Email/password sign-in and signup use the same Supabase Auth project. Keep email confirmation settings as configured in Supabase.

## Vercel

Import `DavideCamp/pwa-spese` into Vercel with the repository root as the project root and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Preview and Production environments. The app builds with `npm run build` and serves the `dist` output through Vite's static build integration. Add each Vercel deployment origin to Supabase's allowed redirect URLs for OAuth.

## Data connection

The dashboard currently uses labelled preview data. The Finance Supabase project was inactive during setup, so its `public.transactions` schema and row access policies could not be inspected. Connect the real transaction fields after the project is active; don't expose a service-role key in the browser.
