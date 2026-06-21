# Auto Mate Drive — YouTube Shorts Growth Engine

Two things live in this repo:

1. **The Playbook** (`docs/`) — the reach-first strategy for scaling the *Auto Mate Drive* (@Automatedrive) Shorts channel. Read it in order.
2. **The Dashboard** (`server.js` + `public/`) — a content-ops web app to run the pipeline: plan Shorts, track every video from idea → posted, log performance, and watch your reach + subscriber growth over time.

Demo / hero car: **2026 BMW M4 Competition xDrive.**

90-day primary goal: **maximize Shorts reach (views).** Everything here optimizes for the swipe-stopping, completion-driving, share-worthy mechanics that the Shorts algorithm rewards.

---

## The Playbook

| # | Doc | What it gives you |
|---|---|---|
| 00 | [`docs/00-strategy.md`](docs/00-strategy.md) | Channel audit, positioning, the reach-first operating principles |
| 01 | [`docs/01-content-calendar.md`](docs/01-content-calendar.md) | 30-day post-every-day calendar + the repeatable weekly format grid |
| 02 | [`docs/02-hooks-and-titles.md`](docs/02-hooks-and-titles.md) | The first-second hook formulas + title/caption templates |
| 03 | [`docs/03-hashtags-and-seo.md`](docs/03-hashtags-and-seo.md) | Hashtag sets, on-screen text SEO, the discovery checklist |
| 04 | [`docs/04-editing-for-retention.md`](docs/04-editing-for-retention.md) | The edit rules that hold the loop and lift completion rate |
| 05 | [`docs/05-m4-content-engine.md`](docs/05-m4-content-engine.md) | 40+ Short ideas built around the 2026 M4 Comp xDrive |
| 06 | [`docs/06-distribution-and-funnel.md`](docs/06-distribution-and-funnel.md) | Cross-posting, the OC Rally flywheel, repurposing 1 shoot into 10 posts |
| 07 | [`docs/07-bio-and-plateau-breaker.md`](docs/07-bio-and-plateau-breaker.md) | Ready-to-paste channel bio + the engagement-signal fix to break the ~1.5K-view plateau |

---

## The Dashboard

A localhost-first Express app (same stack as `oc-rally`). It runs **with zero config** out of the box (data saves to a local JSON file), and upgrades to **Supabase** the moment you add credentials.

```bash
npm install
npm start          # http://localhost:3000
npm run seed       # (optional) pre-load tonight's POV cockpit batch — server must be running
```

What it does:

- **Pipeline board** — every Short as a card moving through `Idea → Scripted → Filmed → Edited → Scheduled → Posted`.
- **Performance tracker** — log views / likes / comments / shares per posted Short; the app computes view velocity, an engagement rate, and a **Reach Score** so you can see which hooks actually travel.
- **Hook library** — save proven hooks, tag them by how they performed, reuse the winners.
- **Channel snapshots** — log subscriber + total-view counts over time to chart growth.

See [`docs/dashboard.md`](docs/dashboard.md) for the API and data model.

### Configuration

Copy `.env.example` to `.env`. Everything is optional — the app degrades gracefully:

| Var | Purpose |
|---|---|
| `PORT` | Server port (default `3000`). |
| `SUPABASE_URL` / `SUPABASE_SECRET_KEY` | If set, data persists to Supabase instead of the local file. Run `schema.sql` in the Supabase SQL editor first. |
| `DATA_FILE` | Where the local JSON store lives when Supabase is off (default `./data.json`). |

---

## Repo layout

```
docs/                 The playbook (read 00 → 06)
public/index.html     The dashboard UI
server.js             Express API + storage (Supabase or local file)
schema.sql            Supabase table definitions
.env.example          Config template
```
