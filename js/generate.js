// Builds exam items for every task type from the question bank. Seeded so "Mock #N" is always the same test.
import { PASSAGES, REORDER, READ_ALOUD } from './bank/passages.js';
import { LECTURES, DISCUSSIONS, SITUATIONS } from './bank/lectures.js';
import { SENTENCES, ASQ, IMAGES, ESSAYS, PERSONAL_INTRO } from './bank/misc.js';
import { ORDER, MOCK_COUNTS, SKILL_TESTS, TASKS } from './tasks.js';

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Picks without replacement inside one test; refills when exhausted.
function picker(r) {
  const used = {};
  return (name, list) => {
    used[name] ??= new Set();
    let avail = list.filter((_, i) => !used[name].has(i));
    if (!avail.length) { used[name].clear(); avail = list; }
    const choice = avail[Math.floor(r() * avail.length)];
    used[name].add(list.indexOf(choice));
    return choice;
  };
}

const BLANK = /\[\[([^\]]+)\]\]/g;
export const plain = t => t.replace(BLANK, (_, g) => g.split('|')[0]);

function blanksFrom(text, r) {
  const segments = []; const blanks = []; let last = 0;
  for (const m of text.matchAll(BLANK)) {
    segments.push(text.slice(last, m.index));
    const [answer, ...dis] = m[1].split('|');
    blanks.push({ answer, distractors: dis, options: shuffle([answer, ...dis], r) });
    last = m.index + m[0].length;
  }
  segments.push(text.slice(last));
  return { segments, blanks };
}

function chartFacts(c) {
  if (c.type === 'process') return { keywords: [c.labels[0], c.labels[c.labels.length - 1], 'stage|step|first|then|finally', c.title.split(' ').slice(-2).join(' ')],
    model: `This diagram illustrates ${c.title.toLowerCase()}. The process begins with ${c.labels[0].toLowerCase()}, followed by ${c.labels.slice(1, -1).map(l => l.toLowerCase()).join(', then ')}. Finally, the result is ${c.labels[c.labels.length - 1].toLowerCase()}. Each stage depends on the previous one, so the order is important. Overall, it is a ${c.labels.length}-stage process that converts used material into a new product, which reduces waste and saves natural resources.` };
  if (c.type === 'table') {
    const pops = c.rows.map(r => r[0]); const iMax = pops.indexOf(Math.max(...pops)); const iMin = pops.indexOf(Math.min(...pops));
    return { keywords: ['table', c.labels[iMax], c.labels[iMin], 'population', 'area', 'highest|largest|most'],
      model: `The table compares the ${c.cols.join(' and ').toLowerCase()} of five Australian cities. ${c.labels[iMax]} has the largest population at ${pops[iMax]} million, whereas ${c.labels[iMin]} has the smallest at ${pops[iMin]} million. Brisbane covers the largest area, at over fifteen thousand square kilometres. Melbourne, with 5.3 million people, is almost as large as Sydney in population but covers a smaller area. Overall, the table shows that population size does not always match land area.` };
  }
  const v = c.values; const iMax = v.indexOf(Math.max(...v)); const iMin = v.indexOf(Math.min(...v));
  const unit = c.unit === '%' ? ' percent' : c.unit ? ' ' + c.unit : '';
  const titleWord = c.title.replace(/[(),–]/g, ' ').split(' ').filter(w => w.length > 4).slice(0, 2).join('|');
  if (c.type === 'line') {
    const up = v[v.length - 1] > v[0];
    return { keywords: [titleWord, c.labels[0], c.labels[c.labels.length - 1], up ? 'increase|rose|grew|rising|upward' : 'decrease|fell|declined|dropped', 'peak|highest|lowest'],
      model: `The line graph shows ${c.title.toLowerCase()}. In ${c.labels[0]}, the figure was ${v[0]}${unit}. It then ${up ? 'rose' : 'fell'} overall, reaching a ${iMax > iMin ? 'peak' : 'high'} of ${v[iMax]}${unit} in ${c.labels[iMax]}, while the lowest point was ${v[iMin]}${unit} in ${c.labels[iMin]}. By ${c.labels[c.labels.length - 1]}, it stood at ${v[v.length - 1]}${unit}. Overall, the trend was clearly ${up ? 'upward' : 'downward'} across the whole period, which suggests that ${c.title.toLowerCase().replace(/,.*$/, '')} changed significantly over these years.` };
  }
  return { keywords: [titleWord, c.labels[iMax], c.labels[iMin], 'highest|largest|most|biggest', 'lowest|smallest|least'],
    model: `This ${c.type === 'pie' ? 'pie chart' : 'bar chart'} illustrates ${c.title.toLowerCase()}. ${c.labels[iMax]} has the highest figure at ${v[iMax]}${unit}, followed by ${c.labels[[...v.keys()].sort((a, b) => v[b] - v[a])[1]]}. In contrast, ${c.labels[iMin]} has the lowest, at only ${v[iMin]}${unit}. The remaining categories fall between these two extremes, with ${c.labels[[...v.keys()].sort((a, b) => v[b] - v[a])[2]]} in the middle at about ${v[[...v.keys()].sort((a, b) => v[b] - v[a])[2]]}${unit}. Overall, there is a considerable difference between the highest and lowest categories, and the chart provides useful information about ${c.title.toLowerCase().replace(/ \(.*\)/, '')}.` };
}

function hiwFrom(lec) {
  const spokenWords = lec.text.split(/\s+/);
  const shown = [...spokenWords]; const wrongIdx = []; const spoken = {};
  for (const [said, instead] of lec.hiw) {
    const i = spokenWords.findIndex((w, k) => !wrongIdx.includes(k) && w.replace(/[^\w'-]/g, '').toLowerCase() === said.toLowerCase());
    if (i >= 0) { shown[i] = spokenWords[i].replace(new RegExp(said, 'i'), instead); wrongIdx.push(i); spoken[i] = said; }
  }
  return { words: shown, wrongIdx, spoken };
}

function lfibFrom(lec) {
  const ws = lec.text.split(/\s+/); const used = new Set(); const blanks = []; const parts = [];
  ws.forEach(w => {
    const core = w.replace(/[^\w'-]/g, '');
    const target = lec.lfib.find(b => !used.has(b) && b.toLowerCase() === core.toLowerCase());
    if (target) { used.add(target); blanks.push({ answer: core }); parts.push({ blank: blanks.length - 1, after: w.slice(w.indexOf(core) + core.length) }); }
    else parts.push({ text: w });
  });
  return { parts, blanks };
}

export function makeItem(type, r, pick) {
  pick ??= picker(r);
  const id = type + '-';
  switch (type) {
    case 'PI': return { ...PERSONAL_INTRO, keywords: [] };
    case 'RA': { const x = pick('ra', READ_ALOUD); return { id: id + x.id, text: x.text }; }
    case 'RS': { const s = pick('sent', SENTENCES); return { id: id + SENTENCES.indexOf(s), text: s }; }
    case 'WFD': { const s = pick('sent', SENTENCES); return { id: id + SENTENCES.indexOf(s), text: s }; }
    case 'DI': { const c = pick('img', IMAGES); return { id: id + c.id, chart: c, ...chartFacts(c) }; }
    case 'ASQ': { const q = pick('asq', ASQ); return { id: id + ASQ.indexOf(q), q: q.q, answers: q.answers.map(a => a.split('|')[0]), accept: q.answers }; }
    case 'SGD': { const d = pick('disc', DISCUSSIONS); return { id: id + d.id, ...d }; }
    case 'RTS': { const s = pick('sit', SITUATIONS); return { id: id + s.id, ...s }; }
    case 'WE': { const e = pick('essay', ESSAYS); return { id: id + e.id, ...e }; }
    case 'RO': { const o = pick('ro', REORDER); let sh; do { sh = shuffle(o.sentences.map((_, i) => i), r); } while (sh.every((v, i) => v === i)); return { id: id + o.id, sentences: o.sentences, shuffled: sh }; }
  }
  if (['SWT', 'RWFIB', 'RFIB', 'RMCSA', 'RMCMA'].includes(type)) {
    const p = pick('passage', PASSAGES);
    const base = { id: id + p.id, title: p.title };
    if (type === 'SWT') return { ...base, text: plain(p.text), keywords: p.keywords, model: p.model };
    if (type === 'RMCSA') return { ...base, text: plain(p.text), ...p.mcs, options: p.mcs.options };
    if (type === 'RMCMA') return { ...base, text: plain(p.text), ...p.mcm };
    const b = blanksFrom(p.text, r);
    if (type === 'RFIB') {
      const extra = shuffle(b.blanks.map(x => x.distractors[0]), r).slice(0, 3);
      return { ...base, segments: b.segments, blanks: b.blanks.map(x => ({ answer: x.answer })), pool: shuffle([...b.blanks.map(x => x.answer), ...extra], r) };
    }
    return { ...base, segments: b.segments, blanks: b.blanks };
  }
  const L = pick('lecture', LECTURES);
  const base = { id: id + L.id, title: L.title, audio: L.text };
  switch (type) {
    case 'RL': return { ...base, keywords: L.keywords, model: L.model };
    case 'SST': return { ...base, keywords: L.keywords, model: L.model };
    case 'LMCSA': return { ...base, ...L.mcs };
    case 'LMCMA': return { ...base, ...L.mcm };
    case 'HCS': return { ...base, q: 'Click on the paragraph that best relates to the recording.', ...L.hcs };
    case 'SMW': return { ...base, audio: L.text.slice(0, L.text.lastIndexOf(L.smw.ending)).trim(), q: 'Select the option that best completes the recording.', options: L.smw.options, answer: L.smw.answer };
    case 'LFIB': return { ...base, ...lfibFrom(L) };
    case 'HIW': return { ...base, ...hiwFrom(L) };
  }
  throw new Error('No generator for ' + type);
}

export function buildItems(type, count, seed = Date.now()) {
  const r = rng(seed); const pick = picker(r);
  return Array.from({ length: count }, () => ({ type, item: makeItem(type, r, pick) }));
}

export function buildMock(n, length = 'full') {
  const r = rng(n * 7919 + (length === 'quick' ? 17 : 0)); const pick = picker(r);
  const counts = MOCK_COUNTS[length];
  const sections = { SW: [{ type: 'PI', item: makeItem('PI', r, pick) }], R: [], L: [] };
  for (const t of ORDER) for (let i = 0; i < counts[t]; i++) sections[TASKS[t].section].push({ type: t, item: makeItem(t, r, pick) });
  return ['SW', 'R', 'L'].map(k => ({ key: k, items: sections[k] }));
}

export function buildSkillTest(skill, seed = Date.now()) {
  const r = rng(seed); const pick = picker(r);
  const plan = SKILL_TESTS[skill];
  const sections = { SW: [], R: [], L: [] };
  for (const t of ORDER) for (let i = 0; i < (plan[t] || 0); i++) sections[TASKS[t].section].push({ type: t, item: makeItem(t, r, pick) });
  return ['SW', 'R', 'L'].map(k => ({ key: k, items: sections[k] })).filter(s => s.items.length);
}

export function buildDrill(types, seed = Date.now()) {
  const r = rng(seed); const pick = picker(r);
  const sections = { SW: [], R: [], L: [] };
  for (const t of ORDER.filter(t => types.includes(t))) for (let i = 0; i < 3; i++) sections[TASKS[t].section].push({ type: t, item: makeItem(t, r, pick) });
  return ['SW', 'R', 'L'].map(k => ({ key: k, items: sections[k] })).filter(s => s.items.length);
}
