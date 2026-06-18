# Dashboard — API & Data Model

The content-ops cockpit for *Auto Mate Drive*. Runs with zero config (local JSON file) and upgrades to Supabase when credentials are set.

```bash
npm install
npm start            # http://localhost:3000
```

## The four panels

1. **Pipeline** — every Short as a card across `Idea → Scripted → Filmed → Edited → Scheduled → Posted`. Click a card to edit it or advance its stage.
2. **Performance** — log views/likes/comments/shares on posted Shorts; the app computes engagement rate and a Reach Score and ranks your library so you can see which hooks actually travel.
3. **Hook Library** — save proven hooks, tag them `winner / ok / flop`, reuse the winners.
4. **Growth** — log channel snapshots (subscribers + total views) over time.

## Storage

- **No env set** → data persists to `./data.json` (gitignored). Great for getting started.
- **`SUPABASE_URL` + `SUPABASE_SECRET_KEY` set** → data persists to Supabase. Run `schema.sql` first.

Same code path, same API — only the backing store changes.

## Reach Score

A blended ranking signal so you can sort your library by what actually performs:

```
reach_score = log10(views + 1) * 20   +   min(engagement_rate * 100, 20)
```

- Views dominate (the 90-day goal is reach): ~60 at 1K views, ~80 at 10K, ~100 at 100K.
- Engagement adds up to 20 bonus points, so a smaller video that *provokes* can still rank.
- `engagement_rate = (likes + comments + shares) / views`.

## API

| Method | Path | Body / notes |
|---|---|---|
| GET | `/api/stats` | Aggregate: pipeline counts by stage, total/avg views, best Short, latest sub count. Also the healthcheck path. |
| GET | `/api/shorts` | All Shorts, decorated with `engagement_rate` + `reach_score`. |
| POST | `/api/shorts` | Create. `title` required; sensible defaults (subject = the M4, status = idea, format = pov). |
| PATCH | `/api/shorts/:id` | Update any field or metrics. Setting `status: "posted"` auto-stamps `posted_at`. |
| DELETE | `/api/shorts/:id` | Remove. |
| GET / POST / DELETE | `/api/hooks` | Hook library (`text` required; `rating`: winner/ok/flop). |
| GET / POST / DELETE | `/api/snapshots` | Channel growth snapshots (`subscribers`, `total_views`). |

### Quick examples

```bash
# Add a Short to the pipeline
curl -X POST localhost:3000/api/shorts -H 'content-type: application/json' \
  -d '{"title":"Cold start + first pull","format":"pov","hook":"engine bark in frame 1"}'

# Log performance after posting
curl -X PATCH localhost:3000/api/shorts/<id> -H 'content-type: application/json' \
  -d '{"status":"posted","views":16000,"likes":900,"comments":120,"shares":40}'

# Snapshot the channel
curl -X POST localhost:3000/api/snapshots -H 'content-type: application/json' \
  -d '{"subscribers":17,"total_views":21000}'
```

## Fields

**shorts:** `title, hook, format, status, subject, hashtags, notes, url, scheduled_for, posted_at, views, likes, comments, shares` (+ computed `engagement_rate`, `reach_score`).
**hooks:** `text, category, rating, notes`.
**snapshots:** `captured_at, subscribers, total_views, note`.
