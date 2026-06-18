// Seed the pipeline with tonight's POV cockpit batch.
//
//   1. npm start            (in one terminal)
//   2. npm run seed         (in another)
//
// Posts through the API, so it works with either backing store (local file
// or Supabase). Safe to run once; re-running adds duplicates.

const BASE = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
const TAGS = '#shorts #bmw #m4competition #mpower #carsoftiktok #exhaust';

// The cockpit-POV batch from docs/05-m4-content-engine.md. Each is one shoot,
// dripped one per day. Hooks earn frame one; keep them 7–15s and loop them.
const CARDS = [
  { title: 'Cold start + cluster wake-up', hook: 'engine bark in frame 1', notes: 'Phone low near the exhaust, cut to the cluster lighting up. Loop the rev. Say "2026 M4 Comp xDrive" out loud.' },
  { title: 'First pull to redline', hook: '473hp, sound on 🔊', notes: 'Gauge cluster climbing, rpm/speed on screen. Cut on the shift. 9–12s.' },
  { title: 'Tunnel pull + downshift crackle', hook: 'wait for the downshift', notes: 'Windows down, crackle on the way out of the tunnel. Payoff before 7s.' },
  { title: 'Launch control sequence', hook: 'xDrive launch hits different', notes: 'Foot-brake, revs held, dump. Close-up on the cluster at launch.' },
  { title: 'Night roll', hook: 'M4 at night just hits', notes: 'City lights on the paint, exhaust under a trending audio. Loop first/last frame.' },
  { title: 'Wet-road xDrive traction', hook: 'this is why xDrive wins', notes: 'Only if roads allow. Show grip where RWD would step out. Weather hook.' },
];

const run = async () => {
  // First card goes live today; the rest schedule one per day.
  const today = new Date();
  let created = 0;
  for (let i = 0; i < CARDS.length; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const body = {
      ...CARDS[i],
      format: 'pov',
      status: i === 0 ? 'edited' : 'idea',
      hashtags: TAGS,
      scheduled_for: date.toISOString().slice(0, 10),
    };
    const r = await fetch(`${BASE}/api/shorts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      console.error(`✗ ${CARDS[i].title}: ${r.status} ${await r.text()}`);
      process.exit(1);
    }
    created++;
    console.log(`✓ ${body.scheduled_for}  ${CARDS[i].title}`);
  }
  console.log(`\n🏁 Seeded ${created} POV cockpit Shorts. Open ${BASE} → Pipeline.\n`);
};

run().catch((e) => {
  console.error(`\n✗ Could not reach ${BASE}. Is the server running? (npm start)\n`, e.message);
  process.exit(1);
});
