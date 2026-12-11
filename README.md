# SignalSafe

Real-time emergency safety check-ins and community updates powered by Supabase.

## Live Incident Map

SignalSafe is a privacy-first emergency coordination board for a San Francisco incident. The demo includes:

- A live OpenStreetMap/Leaflet incident map with safe, needs-help, and resource markers
- Realtime Supabase updates for new, edited, and removed check-ins
- Resource filters for shelters, hospitals, and charging hubs
- Browser geolocation with coordinates rounded to approximate neighborhood-level precision
- A public check-in flow, map popups, acknowledgements, and preview-mode fallback

The map is community information, not an official emergency service. Exact home locations are not stored by the browser flow.

## Run locally

```bash
npm install
copy .env.example .env
npm run dev
```

Add your Supabase project URL and anon key to `.env`. Then run `supabase/schema.sql` in the Supabase SQL Editor to enable persistence and realtime updates.

The UI includes a preview mode with seeded data so it can be demonstrated before the database is connected.

## AI incident briefing

The **Generate briefing** button sends up to 40 recent check-ins to the Vercel serverless endpoint at `/api/briefing`. The endpoint calls the OpenAI Responses API and returns a short summary, reported needs, and neighborhoods mentioned. Generation is manual so each briefing only uses API credit when requested. Reports are community submitted and the generated result is informational, not official emergency guidance.

Set `OPENAI_API_KEY` as a server-side Vercel environment variable (Production and Preview as needed). Optionally set `OPENAI_MODEL` to a model enabled for your API project. Never use a `VITE_` prefix for the API key. For local testing, use Vercel's local development environment and keep the key in an ignored `.env.local` file.

## 60-second demo

1. Open the app and select a resource filter on the incident map.
2. Click **Check in now**, choose **I need help**, and optionally attach approximate location.
3. Post the check-in and filter the feed to **Needs help**.
4. Open a second tab to see Supabase Realtime update the map and feed.
