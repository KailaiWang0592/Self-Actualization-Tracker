# Self-Actualization Tracker

Personal productivity log and analytics. Log daily deep/shallow work, gym, sleep, and diet; view stats and a simple “gym vs rest” deep-work insight.

- **Stack:** Next.js 14 (App Router), React, TypeScript. Data in `localStorage` by default; optional [Supabase](#supabase-optional) for sync across devices.
- **Deploy:** Ready for Vercel. With Supabase, data is shared across devices; without it, data stays in each browser.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

1. **Push the repo to GitHub** (if you haven’t already). You can also deploy via Vercel CLI without GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New** → **Project** → Import your repo.
3. **Build settings:** Leave as default (Framework: Next.js, build command `next build`). Click **Deploy**.
4. **If you use Supabase:** After the first deploy, go to your project → **Settings** → **Environment Variables**. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` with your values, then **Redeploy** from the Deployments tab.

**Using the Vercel CLI:**

```bash
npm i -g vercel
vercel
```

Without Supabase, data is stored only in your browser’s `localStorage` (per device). With Supabase env vars set, data syncs across devices.

## Supabase (optional)

To sync data across devices (e.g. phone and laptop), use Supabase as the backend.

1. **Create a project** at [supabase.com](https://supabase.com) → New project.
2. **Create the table:** In the Supabase dashboard, open **SQL Editor** and run the contents of `supabase/schema.sql`.
3. **Get API keys:** Project Settings → API. Copy the **Project URL** and **anon public** key.
4. **Configure env:** Copy `.env.local.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Project URL  
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your anon key  
5. Restart the dev server (`npm run dev`). The app will use Supabase when these variables are set; otherwise it uses `localStorage`.

For Vercel, add the same two env vars in the project’s Environment Variables so the deployed app uses Supabase.
