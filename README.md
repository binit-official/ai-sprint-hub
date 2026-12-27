<div align="center">

# 🚀 AI Sprint Hub

**A real-time, gamified AI Engineering cohort platform built for two partners to go from zero Python to job-ready AI Engineers in 31 days — featuring live Supabase sync, P2P WebRTC video/screen-share calling, GitHub PR automation, an `₹ INR` Sprint Bank, XP/Badges, and borderless roaming 3D WebGL companions.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-ai--sprint--hub--amber.vercel.app-0ea5e9?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-sprint-hub-amber.vercel.app/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL%203D-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Realtime-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

<br />

<img src="docs/screenshots/today-dashboard.png" alt="AI Sprint Hub — Daily Workspace Dashboard" width="100%" />

<p><em>Daily Mission Control featuring dual-partner accountability, peer-verified concept cards, break/swap engines, and real-time presence.</em></p>

</div>

---

## ✨ Why This Project Stands Out

Most study trackers are static to-do lists. **AI Sprint Hub** is a full-fledged **collaborative web application** engineered to solve real remote learning friction — accountability, communication, code review, focus measurement, and daily motivation:

- **Zero-Refresh Real-Time Sync:** Dual-browser live state over **Supabase Realtime Postgres Changes** with zero extra SQL migrations (JSONB room architecture) and local-first `localStorage` fallback.
- **Built-In Free P2P Audio / Video / Screen-Share Calls:** Direct **WebRTC** calling signaled over a dedicated Supabase Realtime broadcast channel, complete with ICE restart, 18-second watchdog, stale-ring rejection, missed-call detection, and optional TURN/backup room fallback.
- **Rate-Limit-Proof GitHub PR Hub:** Pulls real pull requests, CI checks, reviews, and merges using **ETag / `If-None-Match` (`304` zero-quota)** caching and automatic `X-RateLimit-Reset` backoff.
- **True 3D WebGL Living Companions (Three.js):** Procedural articulated 3D animals with blinking eyes, breathing, cursor tracking, 3D wearable gear, 4 3D habitats, **AND** a **borderless transparent full-viewport overlay** that literally walks across pages, sits on card edges, boops buttons playfully, chases 3D toy balls, and drags/drops with gravity physics.
- **Full `₹ INR` Virtual Economy:** Realistic debit card UI, PIN-protected ATM cash withdrawals/deposits, UPI gifts, mutual loan agreements, `VK-SBNK` SMS credit/debit notifications with synthesized Web Audio chimes, and idempotent automatic paychecks tied directly to study output.

---

## 📸 Product Showcase

### 1. Borderless Free-Roaming 3D Pets (Live Across Every Page!)
> No box, no pedestal, no dark card — a single click-through orthographic Three.js WebGL layer lets your pets walk between pages when you navigate, perch on top of cards, gently boop buttons with a spring wobble, sleep with `Zzz` particles, study beside you with a glowing mini laptop, and chase tossable 3D toy balls!

<div align="center">
  <img src="docs/screenshots/roaming-3d-pet.png" alt="Borderless 3D Squirrel perched on Projects & Agents card" width="92%" />
  <p><em>Nimble Squirrel perched directly on top of the <strong>ON RESUME</strong> card after walking over from the Today page — with the razor-thin top bar and <code>🐾 1</code> Roam Mode menu.</em></p>
</div>

| 3D Habitat Stage (Nimble Squirrel) | 3D Shop Preview (GPU Dragon — `₹1,20,000`) |
| :---: | :---: |
| <img src="docs/screenshots/3d-pets-habitat.png" alt="3D Pets Habitat with Nimble Squirrel" width="100%" /> | <img src="docs/screenshots/gpu-dragon-preview.png" alt="3D GPU Dragon Preview" width="100%" /> |

---

### 2. Focus Lab — Study Timer, `₹ INR` Sprint Bank & Gamification

| Focus Lab — Pomodoro & Study Analytics | Sprint Bank (`₹ INR`) — Metallic Card, ATM & UPI |
| :---: | :---: |
| <img src="docs/screenshots/focus-timer.png" alt="Focus Lab Study Timer" width="100%" /> | <img src="docs/screenshots/sprint-bank.png" alt="Sprint Bank India metallic debit card" width="100%" /> |

<div align="center">
  <img src="docs/screenshots/badges-leaderboard.png" alt="Levels, Equippable Titles, 24 Badges and Friendly Leaderboard" width="92%" />
  <p><em>XP & Level progression, 9 rank titles + 7 bonus badge titles, 24 auto-unlock badges across 5 categories, and the friendly Binit × Arman weekly leaderboard.</em></p>
</div>

---

### 3. Unified GitHub Pull Request Hub & Proof Feed

<div align="center">
  <img src="docs/screenshots/github-prs-share-work.png" alt="Unified Share Work and Live GitHub Pull Requests" width="92%" />
  <p><em>Live GitHub PRs front and center alongside daily screenshots, bug logs, CI status, and partner review badges — cached with ETags to eliminate rate-limit exhaustion.</em></p>
</div>

---

## 🧩 Complete Feature Breakdown

### 📅 1. 31-Day Structured AI Engineering Sprint
- **Complete Curriculum Engine:** Covers `P1–P3` (merged Python Concepts launch day) through `Day 30` — Python foundations, async APIs, FastAPI, Postgres + `pgvector`, Hybrid RAG, cross-encoders, LLM evaluation, Langfuse observability, autonomous agents, CI/CD, and cloud deployment.
- **Role-Based Dual Accounts:** Separate login sessions for each partner with salted SHA-256 password hashing (changeable in settings). Both partners can **view everything**, **edit only their own work**, and **peer-verify** the other partner's explanations (`✓ Understood` / `✗ Not Yet`).
- **Break / Lite Days & Smart Recovery:**
  - Take a solo, joint, or lite break **without extending the locked sprint deadline**.
  - Unfinished items flow into a **strict sequential Catch-Up Queue** plus a **Bonus Shelf**.
  - **Mutual Task Controls:** `Swap` tasks, `Take Over`, one-way `Give`, and mutually approved `Revert` — with `Entire List` or `Selective` picking right beside `Today's Topics`.
- **Same Test, Jumbled Order:** Every coding day generates the same concept & interview test bank for both partners with per-user shuffled question ordering and peer grading.
- **One-Click `.ics` Calendar Export:** Exports the entire 31-day schedule + nightly 9 PM teach-back sessions to Google, Apple, or Outlook Calendar.

### 💬 2. Real-Time Collaboration, Quick Chat & Free P2P Calling
- **WebRTC Audio, Video & Screen Share:**
  - Peer-to-peer calling signaled over a dedicated Supabase Realtime channel (`call:{roomId}`).
  - Engineered for reliability: pre-flight signaling wait, retry queue, `iceConnectionState` monitoring, 10s automatic ICE restart, 18s connection watchdog, stale-ring rejection (`sentAt` guard), 40s receiver auto-expire, and `📵 Missed call` + `Call Back` recovery.
  - Optional custom TURN config + one-click backup room link sharing to the Shared Slate.
- **Floating Quick Chat Drawer:** Lightweight small-talk drawer with 6 quick chips, live `typing…` indicator, `✓`/`✓✓` seen ticks, emoji reactions, `Save to Slate`, call shortcuts, per-user clear, and burst-safe pop-up notifications.
- **Live Presence & Smart Activity Pop-Ups:** Shows partner status (`Studying`, `Building`, `Call?`, `Break`, `Offline`) with persisted `activityLog`, offline-proof catch-up notifications, `All` / `Partner` Bell tabs, and click-to-navigate pop-ups.
- **Partner Alert / Nudge System:** Point out any skipped topic, program, PR, or block directly to your partner with status tracking, ETAs, and inline replies.
- **Shared Pinned Slate:** Collaborative markdown scratchpad with debounced edit alerts and tagged feed posts.

### 🔀 3. Real GitHub Pull Request Hub (`Share Work`)
- **Unified Workspace:** Live GitHub PRs directly above the Daily Proof Feed (screenshots, bug logs, linked `PR #X` badges).
- **Rate-Limit-Proof Fetching:** Rewritten GitHub client with **ETag / `If-None-Match` (`304` = 0 quota cost)**, persistent `localStorage` caching (3-minute TTL), automatic `X-RateLimit-Reset` backoff, capped open PR detail checks, and adaptive background polling (5m unauthenticated / 90s with local-only PAT).
- **Private Repo Safe:** Optional read-only fine-grained PAT is stored **strictly in the user's browser `localStorage`** and never sent to Supabase.
- **Auto-Detected PR Alerts:** Background watcher pops up notifications and updates the sidebar PR badge whenever a new PR opens or merges — automatically crediting the `₹750` PR Merge bonus!

### ⏱️ 4. Focus Lab — Study Timer & Analytics
- **Persistent Timer:** Stopwatch & Pomodoro (`25m` / `50m` / `90m`) modes with category tags (`Concepts`, `Coding`, `RAG / Agents`, `Debugging`, `Teach-Back`, `Interview Prep`, `Projects`, `DSA / SQL`). Keeps running across page switches and reloads!
- **Topbar Live Pill:** Pause, resume, or stop-and-save from anywhere in the app.
- **Recharts Analytics:** 7-day Binit × Arman study-hour comparison bar chart, category breakdown, manual past-session logging, and searchable session history.

### 🏦 5. `₹ INR` Sprint Bank, ATM & Duo Economy
- **Realistic Banking UI:** Metallic virtual debit card (`A/C XX4821` / `XX7392`, `IFSC SBNK0003101`), Bank Balance vs ATM Wallet Cash, Total Earned / Total Spent, and active streak multiplier.
- **Automated Idempotent Paychecks:**
  - Study Timer: `₹15 / min` (`₹900/hr`) + **`+₹400`** bonus for 50m+ Deep Work blocks
  - Topic Covered: `₹300` · Peer Verified (`✓ Understood`): **`+₹500`** to teacher
  - Shared Program: `₹600` · All Programs Milestone: `₹1,000`
  - Proof & Bug Log: `₹1,000` · Daily Test Ace (`≥80%`): `₹1,500` · Merged GitHub PR: `₹750`
  - Streak Multipliers: `1.1×` (3d) → `1.25×` (7d) → `1.5×` (14d) → `2.0×` (21d+)
- **ATM Terminal:** 4-digit PIN pad for Cash Withdrawals & Deposits with printable receipt slip — Wallet Cash is used to buy Pet Treats!
- **Partner UPI Gifts & Mutual Loan Agreements:** Instant partner UPI transfers and formal loan requests (`Accept` / `Decline` / partial or full `Repay`).
- **Bank SMS Alerts:** Realistic `VK-SBNK` toast notifications with synthesized Web Audio chimes + 250-entry Passbook Statement.

### 🏆 6. XP, Levels, Titles, 24 Badges & Leaderboard
- **XP & Level Curve:** Square-root progression curve combining study time, topics, programs, proofs, bug logs, peer verifications, job applications, and Sprint Bank earnings.
- **Equippable Titles:** 9 level-based rank titles (`Python Rookie` → `10x AI Engineer`) + 7 bonus titles unlocked via badges — displayed under your name in the sidebar account card and leaderboard.
- **24 Auto-Unlock Badges:** Filterable trophy grid (`Study`, `Discipline`, `Engineering`, `Jobs`, `Banking`) with rarity tiers (`Common`, `Rare`, `Epic`, `Legendary`), live progress bars, and broadcast pop-ups on unlock.
- **Friendly Weekly Leaderboard:** Side-by-side comparison with automatic leader Crown.

### 🐾 7. True 3D WebGL Living Pets, Pet House & Shop
- **8 Procedural Articulated 3D Species (`Three.js`):**
  - Free Starter Choice (`₹0`): **Nimble Squirrel** (holds a 3D acorn!) or **Byte Mouse** (the other moves to the Shop for `₹3,500`).
  - Grind-Worthy Unlocks: **Pixel Cat** (`₹8,000`), **Shiba Pup** (`₹15,000`), **Night Owl** (`₹25,000`), **Kitsune Fox** (`₹42,000`), **Mini Agent Bot** (`₹65,000`), **GPU Dragon** (`₹1,20,000`).
- **Borderless Free-Roaming Screen Overlay:** Single transparent click-through orthographic Three.js canvas (`pointer-events: none`) with DOM perch scanning:
  - **Follows You Across Pages:** Switching tabs triggers an active walk/flap animation from the old page's perch straight onto the new page's card or heading.
  - **Living Behaviors:** Walks, sits on cards/headings, boops buttons with a harmless spring wobble, sleeps with floating `💤`, studies beside you with a glowing **mini 3D laptop**, chases a physics-driven **3D toy ball**, and drags/drops with gravity bounce.
  - **Hover Mini-Menu & Quick Toggle:** Hover any pet for `❤️ Pet` · `🍪 Feed` · `🎾 Toss Toy` · `💤 Sleep/Wake` · `🏠 Send Home` · `↗ Habitat`, or click the topbar **`🐾`** pill (`Alt+P`) for **Playful Roam**, **Calm Sit**, **Keep All on Screen**, or **Send All to House**.
- **Pet House Manager:** Toggle each pet individually between **On Screen** and **In Pet House** (recovers energy faster), set your **Primary** companion, rename pets, and **visit your partner's 3D habitat** (read-only).
- **Shop:**
  - **Treats (`ATM Wallet Cash`):** Roasted Acorn Pack (`₹150`), Cheese Bites (`₹200`), Midnight Ramen (`₹450`), Turbo Thermal Snack (`₹900`).
  - **Wearable 3D Gear (`Bank Balance`):** Cool Shades, Lo-Fi Headphones, Grad Cap, Gold Chain, Royal Crown — mounted directly onto your 3D rigs!
  - **3D Rooms:** Cozy Study Desk (Free), Forest Glade (`₹5,000`), Neon Tokyo Rooftop (`₹12,000`), Lunar Outpost (`₹22,000`).
  - **Chai Ticket (`₹1,200`):** Sends a live break-request ping straight to your partner!

### 💼 8. Career Hub, Portfolio Blueprints & Setup Lab
- **Projects & Agents:** 6 industry-grade AI engineering blueprints (e.g., *DocGuard AI — Multi-Tenant Enterprise RAG Copilot*, *Sentinel Ops*, *MetricLens*) with stack tags, milestone steps, repo/live URLs, and resume impact metrics.
- **VS Code & Jupyter Lab Guide:** Tailored extensions checklist, Python 3.13 kernel setup, Thunder Client testing, and one-click folder/run commands.
- **Doubts Hub · Teach-Back · Roadmap · STAR Bug Bank · Job Application Hub** + 28-item partner-verified Readiness Matrix.
- **Command Palette (`Ctrl+K`):** Instant search across days, dates, pages, and quick actions.

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph Client["React 18 + TypeScript + Vite SPA"]
        UI["Tailwind v4 + Framer Motion UI"]
        State["Local-First State Store\n(localStorage + React Hooks)"]
        Bank["Sprint Bank Engine\n(Idempotent ₹ Ledger + SMS)"]
        Ach["XP / Titles / 24 Badges\nAchievement Engine"]
        Pet3D["Three.js WebGL Engine\n(Habitat + Borderless Roam Overlay)"]
        GH["GitHub PR Client\n(ETag 304 Cache + Backoff)"]
        RTC["WebRTC Controller\n(ICE Restart + Watchdog)"]
    end

    subgraph Cloud["Cloud Services (Free Tier)"]
        SB["Supabase Postgres\n(sprint_rooms JSONB)"]
        SBRT["Supabase Realtime\n(Postgres Changes + Call Broadcast)"]
        GHAPI["GitHub REST API"]
        Vercel["Vercel Auto-Deploy"]
    end

    UI --> State
    UI --> Bank
    UI --> Ach
    UI --> Pet3D
    State <-->|"Debounced Upsert\n& Live Push"| SB
    SB --> SBRT
    SBRT -->|"Instant State Sync"| State
    RTC <-->|"SDP / ICE / Ring\n(call:roomId)"| SBRT
    GH <-->|"ETag / If-None-Match"| GHAPI
    Vercel -.->|"Push to main"| Client
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.7, Vite 6, Tailwind CSS v4, Framer Motion, Lucide React |
| **3D Graphics** | Three.js (Procedural articulated rigs, Orthographic roaming overlay, 3-point lighting, Raycasting) |
| **Data Visualization** | Recharts (7-day comparative study charts) |
| **Real-Time & DB** | Supabase (`@supabase/supabase-js` v2 — Postgres JSONB + Realtime Channels) |
| **Voice / Video / Screen** | Native WebRTC (`RTCPeerConnection`, STUN + optional TURN, ICE restart, AudioContext chimes) |
| **Integrations** | GitHub REST API (ETag caching + rate-limit backoff), `.ics` Calendar Generator, `canvas-confetti` |
| **Deployment** | Vercel (SPA rewrites via `vercel.json`) · Netlify config (`netlify.toml`) also included |

---

## 📂 Project Structure

```text
ai-sprint-hub/
├── docs/screenshots/          # README showcase screenshots (1440×900 live captures)
├── supabase/schema.sql        # Safe, idempotent Supabase table schema
├── src/
│   ├── components/
│   │   ├── BadgesView.tsx     # XP hero card, titles, 24 badges, leaderboard
│   │   ├── BankView.tsx       # Metallic card, ATM PIN terminal, UPI gifts, loans, passbook
│   │   ├── CallOverlay.tsx    # WebRTC audio/video/screen-share UI & missed-call recovery
│   │   ├── CollabViews.tsx    # Shared Slate, Doubts, Teach-Back, Daily Tests
│   │   ├── FocusLabView.tsx   # Timer, Recharts analytics, sub-tab switcher
│   │   ├── GitHubPRsTab.tsx   # Unified live GitHub PR hub & CI/review badges
│   │   ├── NudgeWidgets.tsx   # Partner alert/nudge modals & reply threads
│   │   ├── PetStage3D.tsx     # Interactive 3D habitat stage with orbit & click-to-pet
│   │   ├── PetsView.tsx       # Starter adoption, care panel, Pet House, Shop
│   │   ├── QuickChatWidget.tsx# Floating small-talk drawer (typing, seen ticks, reactions)
│   │   ├── ScreenPetsOverlay.tsx # Borderless full-viewport roaming & page-following 3D pets
│   │   ├── TodayView.tsx      # Daily checklist, Break/Swap/Give/Revert, Catch-Up Queue
│   │   └── ...                # Roadmap, Projects & Agents, Job Hub, STAR Bugs, Setup Lab
│   ├── data/                  # 31-day curriculum, playbooks, 6 flagship projects
│   ├── lib/
│   │   ├── achievements.ts    # XP curve, 9 rank titles, 24 badge evaluators
│   │   ├── bank.ts            # Idempotent ₹ ledger, SMS formatter, Web Audio chime
│   │   ├── github.ts          # ETag 304 caching & X-RateLimit-Reset backoff client
│   │   ├── pet3d.ts           # Procedural Three.js rigs (8 species, 5 accessories, 4 rooms)
│   │   ├── pets.ts            # Catalog, prices, live stat decay, Pet House helpers
│   │   ├── store.ts           # Local-first state merging & Supabase Realtime sync
│   │   └── webrtc.ts          # Fault-tolerant P2P WebRTC signaling & watchdog controller
│   ├── App.tsx                # Root shell, auth gate, command palette, live event bus
│   ├── index.css              # Design tokens, glass surfaces, boop wobble animations
│   └── types.ts               # Full TypeScript domain models
├── .env.example               # Environment variable template (zero secrets committed)
├── vercel.json                # Vercel SPA deployment configuration
└── package.json
```

---

## ⚙️ Key Engineering Decisions

1. **Zero-Migration JSONB Architecture:** All collaborative features (chat, nudges, bank ledger, loans, badges, 3D pets) evolve inside a single `sprint_rooms` JSONB document with defensive `mergeWithDefaults()` hydration — enabling rapid feature delivery with zero destructive schema migrations or data loss.
2. **Single WebGL Context Discipline:** Browser WebGL contexts are strictly capped (~8–16 per tab). Instead of mounting a WebGL canvas per shop card, the entire **borderless roaming overlay** shares **1 orthographic Three.js context**, and the **Shop** previews any species inside the single live habitat stage — maintaining buttery 60 FPS with zero context-loss crashes.
3. **Pixel-Accurate DOM ↔ 3D Mapping:** Using an `OrthographicCamera` sized 1:1 to viewport CSS pixels allows pets to land on top of real `.glass-card`, `h1`, and `button` bounding rects (`getBoundingClientRect()`) throttled off the main animation loop, with DOM hitboxes synced via direct `style.transform` refs (zero React re-renders per frame).
4. **React 18 Batching-Safe Bank Alerts:** SMS notifications and refs are computed deterministically outside `setState` updaters, while ledger mutations remain idempotent via per-action `sourceKey` deduplication.
5. **Defensive Security Posture:** No API secrets or plaintext passwords live in source control. Client credentials use salted SHA-256 hashing, GitHub PATs remain strictly local to `localStorage`, and production deployments read Supabase config via environment variables.

---

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/binit-official/ai-sprint-hub.git
cd ai-sprint-hub
npm install
```

### 2. Configure Environment Variables (Optional for Live Sync)
Copy `.env.example` to `.env.local` and fill in your free Supabase project values:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
VITE_SPRINT_ROOM_ID=your-private-room-id
VITE_SPRINT_START_DATE=2026-12-28
```
Run [`supabase/schema.sql`](supabase/schema.sql) once inside Supabase **SQL Editor** (fully idempotent). Without env vars, the app works immediately in **Local-First mode**.

### 3. Run Locally or Build for Production
```bash
npm run dev      # Starts Vite dev server at http://localhost:5173
npm run build    # Runs TypeScript check (tsc -b) + Vite production bundle
```

### 4. Deploy to Vercel (Free, ~1 min)
Import the repository at [vercel.com/new](https://vercel.com/new), add the 4 environment variables above, and deploy. `vercel.json` handles SPA routing automatically.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `⌘ + K` | Open Command Palette (jump to any day, date, page, or action) |
| `[` / `]` | Navigate to Previous / Next sprint day |
| `Alt + P` | Instantly toggle all 3D pets between **On Screen** and **Pet House** |

---

## 🤝 Built By

**Binit Kuanar** ([@binit-official](https://github.com/binit-official)) × **Arman** — built to learn in public, ship real AI engineering projects daily, and turn intense accountability into an experience you actually enjoy opening every morning.

<div align="center">
  <br />
  <a href="https://ai-sprint-hub-amber.vercel.app/"><strong>Explore the Live App →</strong></a>
</div>
