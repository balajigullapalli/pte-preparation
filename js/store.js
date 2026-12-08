// localStorage persistence. Corrupted/missing data → fresh start.
const KEY = 'pte-superior-v1';
const fresh = () => ({ attempts: [], plan: {}, baseline: { L: 79, R: 73, W: 71, S: 85, label: 'Real PTE (best)' }, mocksDone: {}, settings: { rate: 1 } });

let state;
export function load() {
  if (state) return state;
  try { state = { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { state = fresh(); }
  return state;
}
export function save() {
  for (let tries = 0; tries < 6; tries++) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return; }
    catch (e) { // storage full: drop the oldest attempts but keep their scores in a compact form
      const keep = Math.max(5, Math.floor(state.attempts.length * 0.7));
      state.attempts = state.attempts.map((a, i) => i < keep ? a : { ...a, results: (a.results || []).map(r => ({ type: r.type, ratio: r.ratio, raw: r.raw, max: r.max })) });
      if (tries > 2) state.attempts.length = keep;
    }
  }
}

export function addAttempt(a) {
  const s = load();
  s.attempts.unshift(a);
  if (s.attempts.length > 120) s.attempts.length = 120;
  if (a.mockNo) s.mocksDone[`${a.mockNo}-${a.length}`] = { id: a.id, overall: a.overall, date: a.date };
  save();
}
export function getAttempt(id) { return load().attempts.find(a => a.id === id); }
export function updateAttempt(a) { const s = load(); const i = s.attempts.findIndex(x => x.id === a.id); if (i >= 0) s.attempts[i] = a; save(); }
export function clearHistory() { const s = load(); s.attempts = []; s.mocksDone = {}; save(); }

// Meter: recency-weighted average of the last 6 estimates per skill (from any attempt that touched that skill).
export function meter() {
  const s = load(); const out = {}; const counts = {};
  for (const k of ['L', 'R', 'W', 'S']) {
    const vals = s.attempts.filter(a => a.skills && a.skills[k] != null).slice(0, 6);
    counts[k] = vals.length;
    if (vals.length) { let w = 0, sum = 0; vals.forEach((a, i) => { const wt = (a.kind === 'mock' ? 2 : 1) / (i + 1); sum += a.skills[k] * wt; w += wt; }); out[k] = Math.round(sum / w); }
  }
  return { skills: out, counts };
}

// Average ratio per task type over the most recent 40 results.
export function typeStats() {
  const s = load(); const stat = {};
  for (const a of s.attempts) for (const r of a.results || []) {
    stat[r.type] ??= { n: 0, sum: 0 };
    if (stat[r.type].n < 40) { stat[r.type].n++; stat[r.type].sum += r.ratio; }
  }
  for (const k in stat) stat[k].avg = stat[k].sum / stat[k].n;
  return stat;
}
