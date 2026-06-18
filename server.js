import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------- Config ----------
const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

const STAGES = ['idea', 'scripted', 'filmed', 'edited', 'scheduled', 'posted'];
const FORMATS = ['pov', 'vs', 'detail', 'ownership', 'scene', 'trend', 'story'];

// ---------- Storage abstraction ----------
// Prefer Supabase when configured; otherwise persist to a local JSON file so
// the app runs with zero setup. Both expose the same async interface.

function makeFileStore(file) {
  const empty = { shorts: [], hooks: [], snapshots: [] };
  function load() {
    try {
      return { ...empty, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
    } catch {
      return structuredClone(empty);
    }
  }
  function save(db) {
    fs.writeFileSync(file, JSON.stringify(db, null, 2));
  }
  return {
    kind: 'file',
    async list(table) {
      const db = load();
      return [...(db[table] || [])].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
    },
    async insert(table, row) {
      const db = load();
      const record = {
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...row,
      };
      db[table] = db[table] || [];
      db[table].push(record);
      save(db);
      return record;
    },
    async update(table, id, patch) {
      const db = load();
      const list = db[table] || [];
      const i = list.findIndex((r) => r.id === id);
      if (i === -1) return null;
      list[i] = { ...list[i], ...patch, updated_at: new Date().toISOString() };
      save(db);
      return list[i];
    },
    async remove(table, id) {
      const db = load();
      const list = db[table] || [];
      const next = list.filter((r) => r.id !== id);
      db[table] = next;
      save(db);
      return list.length !== next.length;
    },
  };
}

function makeSupabaseStore(client) {
  return {
    kind: 'supabase',
    async list(table) {
      const { data, error } = await client
        .from(table)
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    async insert(table, row) {
      const { data, error } = await client.from(table).insert(row).select().single();
      if (error) throw error;
      return data;
    },
    async update(table, id, patch) {
      const { data, error } = await client
        .from(table)
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async remove(table, id) {
      const { error } = await client.from(table).delete().eq('id', id);
      if (error) throw error;
      return true;
    },
  };
}

let store;
if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });
  store = makeSupabaseStore(client);
  console.log('✓ Storage: Supabase');
} else {
  store = makeFileStore(DATA_FILE);
  console.log(`✓ Storage: local file (${DATA_FILE}) — set SUPABASE_URL + SUPABASE_SECRET_KEY to persist remotely`);
}

// ---------- Analytics ----------
function engagementRate(s) {
  const v = Number(s.views) || 0;
  if (!v) return 0;
  const eng = (Number(s.likes) || 0) + (Number(s.comments) || 0) + (Number(s.shares) || 0);
  return eng / v;
}

// Blended reach signal: log-scaled views weighted with engagement so a
// high-engagement small video can still rank, but raw reach dominates.
function reachScore(s) {
  const v = Number(s.views) || 0;
  if (!v) return 0;
  const viewPts = Math.log10(v + 1) * 20; // ~60 at 1k, ~80 at 10k, ~100 at 100k
  const engPts = Math.min(engagementRate(s) * 100, 20); // capped contribution
  return Math.round(viewPts + engPts);
}

function decorate(s) {
  return {
    ...s,
    engagement_rate: Number(engagementRate(s).toFixed(4)),
    reach_score: reachScore(s),
  };
}

// ---------- App ----------
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    res.status(500).json({ error: e.message });
  });

// Health / aggregate stats (also Railway healthcheck path).
app.get('/api/stats', wrap(async (req, res) => {
  const shorts = (await store.list('shorts')).map(decorate);
  const posted = shorts.filter((s) => s.status === 'posted');
  const snapshots = await store.list('snapshots');

  const totalViews = posted.reduce((a, s) => a + (Number(s.views) || 0), 0);
  const avgViews = posted.length ? Math.round(totalViews / posted.length) : 0;
  const best = posted.slice().sort((a, b) => b.reach_score - a.reach_score)[0] || null;
  const latestSnap = snapshots
    .slice()
    .sort((a, b) => new Date(b.captured_at || b.created_at) - new Date(a.captured_at || a.created_at))[0];

  const byStage = Object.fromEntries(
    STAGES.map((st) => [st, shorts.filter((s) => s.status === st).length])
  );

  res.json({
    ok: true,
    storage: store.kind,
    counts: {
      total: shorts.length,
      posted: posted.length,
      in_pipeline: shorts.length - posted.length,
    },
    by_stage: byStage,
    reach: {
      total_views: totalViews,
      avg_views: avgViews,
      best_short: best
        ? { id: best.id, title: best.title, views: best.views, reach_score: best.reach_score }
        : null,
    },
    subscribers: latestSnap ? Number(latestSnap.subscribers) || 0 : null,
  });
}));

// --- Shorts (the pipeline) ---
app.get('/api/shorts', wrap(async (req, res) => {
  const shorts = (await store.list('shorts')).map(decorate);
  res.json(shorts);
}));

app.post('/api/shorts', wrap(async (req, res) => {
  const b = req.body || {};
  if (!b.title || !String(b.title).trim()) {
    return res.status(400).json({ error: 'title is required' });
  }
  const row = {
    title: String(b.title).trim(),
    hook: b.hook || '',
    format: FORMATS.includes(b.format) ? b.format : 'pov',
    status: STAGES.includes(b.status) ? b.status : 'idea',
    subject: b.subject || '2026 BMW M4 Comp xDrive',
    hashtags: b.hashtags || '',
    notes: b.notes || '',
    url: b.url || '',
    scheduled_for: b.scheduled_for || null,
    posted_at: b.posted_at || null,
    views: Number(b.views) || 0,
    likes: Number(b.likes) || 0,
    comments: Number(b.comments) || 0,
    shares: Number(b.shares) || 0,
  };
  res.status(201).json(decorate(await store.insert('shorts', row)));
}));

app.patch('/api/shorts/:id', wrap(async (req, res) => {
  const b = req.body || {};
  const patch = {};
  for (const k of ['title', 'hook', 'format', 'status', 'subject', 'hashtags', 'notes', 'url', 'scheduled_for', 'posted_at']) {
    if (k in b) patch[k] = b[k];
  }
  for (const k of ['views', 'likes', 'comments', 'shares']) {
    if (k in b) patch[k] = Number(b[k]) || 0;
  }
  // Stamp posted_at automatically when moving to posted.
  if (patch.status === 'posted' && !b.posted_at) {
    patch.posted_at = new Date().toISOString();
  }
  const updated = await store.update('shorts', req.params.id, patch);
  if (!updated) return res.status(404).json({ error: 'not found' });
  res.json(decorate(updated));
}));

app.delete('/api/shorts/:id', wrap(async (req, res) => {
  const ok = await store.remove('shorts', req.params.id);
  res.json({ ok });
}));

// --- Hook library ---
app.get('/api/hooks', wrap(async (req, res) => {
  res.json(await store.list('hooks'));
}));

app.post('/api/hooks', wrap(async (req, res) => {
  const b = req.body || {};
  if (!b.text || !String(b.text).trim()) {
    return res.status(400).json({ error: 'text is required' });
  }
  const row = {
    text: String(b.text).trim(),
    category: b.category || '',
    rating: ['winner', 'ok', 'flop'].includes(b.rating) ? b.rating : 'ok',
    notes: b.notes || '',
  };
  res.status(201).json(await store.insert('hooks', row));
}));

app.delete('/api/hooks/:id', wrap(async (req, res) => {
  const ok = await store.remove('hooks', req.params.id);
  res.json({ ok });
}));

// --- Channel snapshots (growth over time) ---
app.get('/api/snapshots', wrap(async (req, res) => {
  const snaps = await store.list('snapshots');
  snaps.sort((a, b) => new Date(a.captured_at || a.created_at) - new Date(b.captured_at || b.created_at));
  res.json(snaps);
}));

app.post('/api/snapshots', wrap(async (req, res) => {
  const b = req.body || {};
  const row = {
    captured_at: b.captured_at || new Date().toISOString(),
    subscribers: Number(b.subscribers) || 0,
    total_views: Number(b.total_views) || 0,
    note: b.note || '',
  };
  res.status(201).json(await store.insert('snapshots', row));
}));

app.delete('/api/snapshots/:id', wrap(async (req, res) => {
  const ok = await store.remove('snapshots', req.params.id);
  res.json({ ok });
}));

app.listen(PORT, () => {
  console.log(`\n🏁 Auto Mate Drive — Shorts Dashboard running at http://localhost:${PORT}\n`);
});
