# AI Sprint Hub — Binit × Arman (33-Day Date-Wise Edition)

**Sprint Window:** **Fri, Dec 25, 2026 (`P1`) → Tue, Jan 26, 2027 (`Day 30`)**  
**Day 21 Live Deploy & Apply:** **Sun, Jan 17, 2027**

Everything is reset clean, pre-loaded with all **33 days** (`doneCriteria`, official docs references, daily job actions, **99 starter "why/how" quiz questions**, and **28 partner-verified readiness items**), auto-selects today's date on load, and exports a full **`.ics` calendar** for Google/Apple/Outlook.

---

## Accounts & Privacy Rules
- **Binit:** ID `binit` · Starter password `binit2026`
- **Arman:** ID `arman` · Starter password `arman2026`
- Change your own password immediately inside **Sync & Settings → Change My Password** (stored as salted SHA-256 hashes).
- You can **view** everything, **edit only your own** programs/notes/proofs/test answers/applications, verify **your partner's** items (`✓ Understood` / `✗ Not Yet`) and grade **your partner's** daily test, and post freely on the **Shared Slate**.
- *Security note:* Client-side accounts provide clean workspace separation and prevent accidental cross-edits. If you later make the URL public and want server-enforced access control, enable **Supabase Auth** and tighten the RLS policies in `supabase/schema.sql`.

## Go Live + Auto-Connect Supabase (Zero Manual Typing for Both!)

> Note: You just need to sign into your own free Supabase & Vercel/Netlify accounts once (no keys are hardcoded in the repo).

### 1. Set Up Supabase (Free, ~2 min)
1. Sign in at [supabase.com](https://supabase.com) → **New Project**.
2. Open **SQL Editor** → paste all of [`supabase/schema.sql`](supabase/schema.sql) → click **Run** (safe to re-run anytime!).
3. Open **Settings → API** and copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public key** (`eyJ...`)

### 2. Deploy to Vercel (Free, ~1 min) — or Netlify
1. Push this folder to a GitHub repo (`.gitignore` already excludes `.env.local` & `node_modules`).
2. Import the repo at [vercel.com/new](https://vercel.com/new) (reads `vercel.json` automatically; `netlify.toml` is also included if you prefer Netlify!).
3. In **Environment Variables**, add these 4 keys (see [`.env.example`](.env.example)):
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
   VITE_SPRINT_ROOM_ID=binit-arman-ai-2026
   VITE_SPRINT_START_DATE=2026-12-25
   ```
4. Click **Deploy**! Send the live URL to **Arman** — both browsers **auto-connect to the exact same live room and today's date immediately.**

### 3. Add All 33 Days + 9 PM Teach-Backs to Google Calendar (Optional, 10 sec)
Inside the live app click **Sync & Settings → Export 33-Day Calendar (.ics)** and import into Google Calendar, Apple Calendar, or Outlook.

---

## Local Development
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # TypeScript check + production dist/
```
Double-click `start-hub.bat` on Windows anytime to launch locally.

## Shortcuts
- `Ctrl + K` / `⌘ + K` — Jump to any day or date (e.g. `Jan 17`), switch **Binit/Arman**, or trigger actions
- `[` / `]` — Previous / Next day
