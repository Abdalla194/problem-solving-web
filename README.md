# Intake 47

A lightweight daily coding check-in for the Intake 47 community. Members can submit one problem per UTC calendar day from each browser, see live community progress, and celebrate consistency without a leaderboard.

## Requirements

- Node.js 20.9 or newer
- A Supabase project
- A Resend account and a verified sending domain for production email

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the values:

   - `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL.
   - `SUPABASE_SECRET_KEY`: server-only Supabase secret API key. Never prefix this with `NEXT_PUBLIC_`.
   - `RESEND_API_KEY`: server-only Resend API key.
   - `NOTIFICATION_EMAIL`: inbox that receives successful check-in notifications.
   - `RESEND_FROM_EMAIL`: sender on a domain verified with Resend. The default Resend onboarding sender is for testing only.
   - `RATE_LIMIT_SECRET`: a long, random secret used to hash visitor IPs before rate-limit storage.

3. In the Supabase SQL editor, run [`supabase/migrations/20261127000000_create_daily_checkins.sql`](./supabase/migrations/20261127000000_create_daily_checkins.sql).

4. Start the development server:

   ```sh
   npm run dev
   ```

   Visit [http://localhost:3000](http://localhost:3000).

## Data and privacy

- A random UUID stored in browser local storage is the member identifier. It is not an account; clearing browser storage or switching browsers creates a new identifier.
- A unique database constraint enforces one submission per member per UTC day. The API also enforces a database-backed limit of 10 requests per IP per minute; the IP is HMAC-hashed with `RATE_LIMIT_SECRET` and is not stored in raw form.
- Submission records power the community totals, active-today count, weekly activity, and consecutive-day streak.
- The Supabase secret API key and email credentials are only used by server-side API routes. Row-level security is enabled, with all database access performed server-side.

## Deploy to Vercel

1. Import the repository into Vercel and select the Next.js framework preset.
2. Add all `.env.example` values to the Vercel project environment variables for Preview and Production. Set `RESEND_FROM_EMAIL` to an address on your verified domain.
3. Apply the Supabase migration before the first deployment.
4. Deploy. Vercel builds with `npm run build`; check-in and stats endpoints are serverless Node.js routes.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```
