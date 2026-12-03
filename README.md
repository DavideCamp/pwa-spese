# Finance dashboard

A mobile-first React, TypeScript, Vite and shadcn/ui-style starter for the Finance project. It includes a responsive dashboard, Supabase Auth (email/password and Google OAuth), and an installable PWA shell.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Add the Finance Supabase project's publishable key as `VITE_SUPABASE_PUBLISHABLE_KEY`. The project URL is already set in the example.
3. Run `npm install` and `npm run dev`.

Without Supabase credentials the app opens in a clearly labelled preview mode with illustrative sample figures. Once both environment values are present, users must sign in before seeing the dashboard.

## Google sign-in

Google login is supported by Supabase Auth. To enable it, first activate the Finance project in Supabase. In **Authentication → Providers → Google**, enable Google and add the OAuth Web client ID and secret from Google Cloud Console. In Google's OAuth client, set the authorized redirect URI to `https://ieuzlaigihccjwvaqiwj.supabase.co/auth/v1/callback`. In Supabase's URL configuration, allow the local app URL and the deployed Vercel URL. The app calls Supabase's `signInWithOAuth({ provider: 'google' })` flow.

Existing users can sign in with their email and password. Supabase Auth project settings control whether a first-time Google login can create an account.

## Vercel

Import `DavideCamp/pwa-spese` into Vercel with the repository root as the project root and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Preview and Production environments. The app builds with `npm run build` and serves the `dist` output through Vite's static build integration. Add each Vercel deployment origin to Supabase's allowed redirect URLs for OAuth.

## Private Google Sheet (read-only)

Set `VITE_FINANCE_SOURCE=sheets` to use the sheet dashboard. The server needs `FINANCE_SHEET_ID`, the owner's immutable Supabase user UUID in `FINANCE_OWNER_ID`, and the service account JSON in `GOOGLE_SERVICE_ACCOUNT_JSON`. Keep these three values in server-only environment variables. Enable Google Sheets API for the service account's project and grant the account Viewer access to the workbook. Use Vercel production secrets for the deployed app. The Vite development server supports the same endpoint with local environment variables.

The same-origin GET endpoint verifies the Supabase session and matches the owner before it reads the workbook with the Google Sheets read-only scope. Financial data stays out of static builds and offline caches. Refresh reads the current workbook again. The dashboard starts at the latest transaction month, follows transaction dates across tabs, and reads recorded opening balances from the summary sheets. In the 2023–2024 monthly tabs, the two transaction tables contain expenses and income side by side. From 2025 onward amounts carry their sign. The write form is hidden in this mode.

## Supabase ledger mode

After sign-in the app reads `public.transactions` with its category relationship and pages through activity in date order. The overview reads `monthly_saving_rate`, `monthly_category_spending` and the latest snapshot available as of each selected month in `net_worth_history`. Every query includes the signed-in user ID. The underlying tables enforce owner row-level security and the views use the caller’s permissions.

Cash flow and category totals use posted activity. The balance card shows the recorded snapshot date. Use the month picker to browse the ledger and compare against the previous month or another month. Activity can also show the full history. A dash means no recorded figure. A real zero is shown only when the reporting view returned a row. The six-month detail and category comparison use the same periods as the summary cards. The existing views aggregate without converting currencies, so the app suppresses EUR summaries when their inputs can include another currency. Each transaction retains its original currency.

Use Refresh to fetch changes made in Supabase. The separate `finance_dashboard_expenses` table is outside the ledger used by the reporting views.

Signed-in users can choose **Aggiungi spesa** to record a manual, posted expense in `transactions`. Enter a positive amount and choose an active account and expense category. The app records the amount as a debit in the account’s currency and refreshes the overview and activity after saving. On first use, the form can create a EUR account or an expense category if the user has none available.
