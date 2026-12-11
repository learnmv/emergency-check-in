# SignalSafe

Real-time emergency safety check-ins and community updates powered by Supabase.

## Run locally

```bash
npm install
copy .env.example .env
npm run dev
```

Add your Supabase project URL and anon key to `.env`. Then run `supabase/schema.sql` in the Supabase SQL Editor to enable persistence and realtime updates.

The UI includes a preview mode with seeded data so it can be demonstrated before the database is connected.
