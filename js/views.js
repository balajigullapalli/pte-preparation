// All pages of the site (except the exam frame itself).
import { TASKS, ORDER, TARGETS, SKILLS, SECTION_NAMES, SKILL_TESTS, SKILL_TEST_NAMES } from './tasks.js';
import { buildItems, buildMock, buildSkillTest, buildDrill, rng, shuffle } from './generate.js';
import { score, skillScores, overall, band, words, lcsLen, issueText } from './scoring.js';
import { TIPS, SKILL_ADVICE, summarise } from './feedback.js';
import { PATTERNS, analyse, personalSpelling, personalFIB, remindersFor } from './patterns.js';
import { runExam } from './runner.js';
import * as store from './store.js';
import { bg } from './bg3d.js';
import { speak } from './speech.js';
import { SPELLING_DRILL, COLLOCATIONS } from './lang.js';
import { segmented, sliders, icon } from './ui.js';

const $ = s => document.querySelector(s);
const app = () => $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUP = TARGETS.superior;
const SK = ['L', 'R', 'W', 'S'];
const COLOR = { L: 'var(--L)', R: 'var(--R)', W: 'var(--W)', S: 'var(--S)' };
export const AUDIO = {}; // attemptId -> [audioUrl per result] (this session only)

export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }
const chips = t => Object.keys(TASKS[t].skills).map(k => `<span class="chip ${k}">${SKILLS[k]}</span>`).join(' ');
const skillChips = ks => (ks || []).map(k => `<span class="chip ${k}">${SKILLS[k]}</span>`).join(' ');
const pct = v => Math.round(v * 100) + '%';
const cls = r => r >= 0.8 ? 'good' : r >= 0.5 ? 'mid' : 'bad';
const pcls = r => r >= 0.8 ? 'pill-ok' : r >= 0.5 ? 'pill-mid' : 'pill-bad';
const pointsBadge = b => `<span class="badge-points p${b.points}">${b.name} · ${b.points} points</span>`;
const copy = (txt, msg = 'Copied') => { navigator.clipboard?.writeText(txt); toast(msg); };

function gauge(k, value, target) {
  const r = 52, c = 2 * Math.PI * r, arc = 0.75;
  const v = value == null ? 0 : Math.max(0, Math.min(1, (value - 10) / 80));
  const tg = (target - 10) / 80;
  const ang = (-225 + tg * 270) * Math.PI / 180;
  const ok = value != null && value >= target;
  return `<div class="gauge"><svg viewBox="0 0 130 118">
    <circle cx="65" cy="65" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="11" stroke-dasharray="${c * arc} ${c}" transform="rotate(135 65 65)" stroke-linecap="round"/>
    <circle class="garc" cx="65" cy="65" r="${r}" fill="none" stroke="${COLOR[k]}" stroke-width="11" stroke-dasharray="0 ${c}" data-len="${c * arc * v}" data-c="${c}" transform="rotate(135 65 65)" stroke-linecap="round" style="transition:stroke-dasharray 1.4s cubic-bezier(.2,.8,.2,1)"/>
    <line x1="${65 + 40 * Math.cos(ang)}" y1="${65 + 40 * Math.sin(ang)}" x2="${65 + 62 * Math.cos(ang)}" y2="${65 + 62 * Math.sin(ang)}" stroke="var(--text)" stroke-width="3" stroke-linecap="round"/>
    <text x="65" y="70" text-anchor="middle" fill="var(--text)" font-family="Outfit" font-size="28" font-weight="800">${value ?? '—'}</text>
    <text x="65" y="92" text-anchor="middle" fill="${ok ? 'var(--good)' : 'var(--muted)'}" font-size="11" font-weight="600">${ok ? '✓ Superior' : 'target ' + target}</text></svg>
    <div class="t">${SKILLS[k]}</div></div>`;
}
const animateGauges = () => requestAnimationFrame(() => setTimeout(() => document.querySelectorAll('.garc').forEach(a => a.setAttribute('stroke-dasharray', `${a.dataset.len} ${a.dataset.c}`)), 60));

function superiorProgress(s) {
  return SK.reduce((a, k) => a + (s[k] == null ? 0 : Math.min(1, Math.max(0, (s[k] - 10) / (SUP[k] - 10)))), 0) / 4;
}
function skillBars(s, show = SK) {
  return show.filter(k => s[k] != null).map(k => `<div class="skillbar"><div class="head"><span>${SKILLS[k]}</span><span><b>${s[k]}</b> <span class="muted">/ target ${SUP[k]}</span> ${s[k] >= SUP[k] ? '<span class="pill-ok">✓</span>' : `<span class="pill-bad">needs +${SUP[k] - s[k]}</span>`}</span></div>
    <div class="track"><div class="fill" style="width:${(s[k] - 10) / 80 * 100}%;background:${COLOR[k]}"></div><div class="target" style="left:${(SUP[k] - 10) / 80 * 100}%"></div></div></div>`).join('');
}
const currentSkills = () => { const s = store.load(); return { ...s.baseline, ...store.meter().skills }; };
const nextMockNo = () => Math.max(0, ...Object.keys(store.load().mocksDone).map(k => +k.split('-')[0])) + 1;

// ---------------- exam start + finish ----------------
function hint(type) {
  const rem = remindersFor(type, store.load().attempts);
  const tip = TIPS[type];
  return `<div class="coachbar">${rem.length
    ? rem.map(p => `<b>Your mistake pattern:</b> ${esc(p.title)} (seen ${p.count}×) — <b>Rule:</b> ${esc(p.rule)}`).join('<br>')
    : `<b>Tip:</b> ${esc(tip.tricks[0])}`}
    <details><summary>More tips for ${TASKS[type].name}</summary><ul>${tip.tricks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${tip.template ? `<div style="white-space:pre-wrap;background:#fff;border:1px dashed #ccc;padding:8px;border-radius:4px">${esc(tip.template)}</div>` : ''}</details></div>`;
}
function answered(type, r = {}) {
  switch (TASKS[type].kind) {
    case 'speak': return !!(r.transcript || '').trim();
    case 'write': case 'type': return !!(r.text || '').trim();
    case 'dropdown': case 'drag': case 'typeblanks': return (r.answers || []).some(a => (a || '').trim());
    case 'mcs': return r.selected != null;
    case 'mcm': return (r.selected || []).length > 0;
    case 'order': return (r.order || []).length > 0;
    case 'hiw': return (r.clicked || []).length > 0;
  }
  return false;
}
function start({ title, mode, sections, meta = {} }) {
  runExam({ title, mode, sections, hint: mode === 'practice' ? hint : null, onFinish: (all, partial) => {
    const out = meta.kind === 'mock' ? all : all.filter(o => answered(o.type, o.response));
    if (!out.length) { toast('Nothing was answered, so there is nothing to evaluate.'); location.hash = meta.back || '#/'; return; }
    const results = out.map(o => ({ type: o.type, item: o.item, response: o.response, ...score(o.type, o.item, o.response) }));
    const skills = skillScores(results);
    const att = { id: 'a' + Date.now().toString(36), date: new Date().toISOString(), title, mode, partial, ...meta,
      results: results.map(r => ({ ...r, response: { ...r.response, audioUrl: undefined } })), skills, overall: overall(skills), evaluated: false };
    store.addAttempt(att);
    AUDIO[att.id] = out.map(o => o.audioUrl);
    location.hash = '#/results/' + att.id;
  } });
}
export const startPractice = (type, n) => start({ title: TASKS[type].name, mode: 'practice', sections: [{ key: TASKS[type].section, items: buildItems(type, n, Date.now()) }], meta: { kind: 'practice', types: [type], back: '#/practice' } });
export const startMock = (n, length) => start({ title: `Mock Test #${n} (${length === 'quick' ? 'Quick' : 'Full'})`, mode: 'mock', sections: buildMock(n, length), meta: { kind: 'mock', mockNo: n, length } });
export const startSkill = k => start({ title: `${SKILLS[k]} test`, mode: 'mock', sections: buildSkillTest(k, Date.now()), meta: { kind: 'skill', skill: k } });
export const startDrill = types => { const t = types[Math.floor(Math.random() * types.length)];
  start({ title: 'Mistake drill — ' + TASKS[t].name, mode: 'practice', sections: [{ key: 'XD', label: 'Mistake drill', items: buildItems(t, 1, Date.now()) }], meta: { kind: 'drill', types, back: '#/coach' } }); };

// ---------------- ROADMAP (the guide) ----------------
function roadmap() {
  const s = store.load(); const atts = s.attempts; const m = currentSkills();
  const pats = analyse(atts); const active = codes => pats.some(p => !p.fixed && codes.includes(p.code));
  const tried = types => types.every(t => atts.some(a => (a.results || []).some(r => r.type === t)));
  const mocks = atts.filter(a => a.kind === 'mock' && !a.partial);
  const topTask = pats.find(p => !p.fixed)?.drill;
  return [
    { t: 'Diagnose', d: 'Take one quick mock to find your real weak spots.', done: mocks.length > 0, go: ['Start a quick mock', `#/mock/start/${nextMockNo()}/quick`] },
    { t: 'Remove zero-score traps', d: 'SWT = 1 sentence, SST 50–70 words, essay 200–300, never silent, never leave blanks.', done: tried(['SWT', 'WE', 'SST']) && !active(['SWT_FORM', 'SST_LENGTH', 'WE_LENGTH', 'SPK_SILENCE', 'FIB_EMPTY', 'EMPTY']), go: ['Take the Writing test', '#/skill/W'] },
    { t: 'Writing → 85', d: 'WFD spelling, essay template, SWT formula. Biggest gap (+14 from your real test).', done: m.W >= SUP.W, go: topTask && PATTERNS[pats.find(p => !p.fixed)?.code]?.skill?.includes('W') ? [topTask[0], topTask[1]] : ['Practise Write From Dictation ×10', '#/go/WFD/10'] },
    { t: 'Speaking → 88', d: 'Fluency first: start instantly, never stop, templates for DI/RL.', done: m.S >= SUP.S, go: ['Take the Speaking test', '#/skill/S'] },
    { t: 'Prove it', d: 'Superior in 2 mocks in a row (all four skills).', done: mocks.length >= 2 && mocks.slice(0, 2).every(a => band(a.skills).points === 20), go: ['Take a full mock', `#/mock/start/${nextMockNo()}/full`] },
    { t: 'Book the real test', d: 'Book PTE Academic at Pearson Parramatta, then follow the exam-day checklist.', done: false, go: ['Read the exam-day checklist', '#/tricks/day'] },
  ];
}

// ---------------- HOME ----------------
export function home() {
  const s = store.load();
  const m = store.meter();
  const hasData = Object.keys(m.skills).length > 0;
  const shown = currentSkills();
  const prog = superiorProgress(shown);
  const b = band(shown);
  const stages = roadmap(); const now = stages.findIndex(x => !x.done);
  const cur = stages[now];
  const pats = analyse(s.attempts).filter(p => !p.fixed).slice(0, 3);
  app().innerHTML = `
  <section class="cine">
    <div class="grain"></div>
    <div class="cine-inner">
      <div>
        <div class="eyebrow">Australian PR · Superior English · 20 points</div>
        <h1 class="display">The road<br>to <em>Superior.</em></h1>
        <p class="lead">Listening <b>69</b> &nbsp;·&nbsp; Reading <b>70</b> &nbsp;·&nbsp; Writing <b>85</b> &nbsp;·&nbsp; Speaking <b>88</b><br><span class="muted">All four, in one sitting.</span></p>
        <div class="next-step">
          <div class="eyebrow">Step ${now + 1} of 6 — ${esc(cur.t)}</div>
          <p>${esc(cur.d)}</p>
          <a class="btn big light" href="${cur.go[1]}">${esc(cur.go[0])} <span class="arrow">→</span></a>
        </div>
      </div>
      <div class="glass tilt">
        <div class="row"><span class="eyebrow" style="margin:0">Superior meter</span><span class="spacer"></span>${pointsBadge(b)}</div>
        <div class="gauges mt">${SK.map(k => gauge(k, shown[k], SUP[k])).join('')}</div>
        <div class="row mt" style="align-items:baseline"><span class="bignum" data-count="${Math.round(prog * 100)}" data-suffix="%">0%</span><span class="muted">of the way there</span></div>
        <div class="progressline"><div style="width:0" id="pl"></div></div>
        <p class="small muted mt" style="margin-bottom:0">${hasData ? 'Updates after every test — recent tests count most.' : 'Starting from your real PTE result. Take any test to begin tracking.'}</p>
      </div>
    </div>
    <a class="scrollcue" href="#roadmap" onclick="event.preventDefault();document.getElementById('roadmap').scrollIntoView({behavior:'smooth'})"><span></span></a>
  </section>

  ${!s.seenIntro ? `<div class="card primary mt2" id="intro"><div class="row"><h3 style="margin:0">How this works</h3><span class="spacer"></span><button class="btn sm ghost" id="gotit">Got it</button></div>
    <div class="grid g3 mt">
      <div><span class="num-badge">1</span><b>Take a test</b><p class="small muted">A mock, one skill, or a single question — submit whenever you like.</p></div>
      <div><span class="num-badge">2</span><b>Evaluate, then Summarise</b><p class="small muted">Your score, what went wrong and the exact trick to fix it.</p></div>
      <div><span class="num-badge">3</span><b>Follow My mistakes</b><p class="small muted">Repeating mistakes are tracked and drilled until they're gone.</p></div></div></div>` : ''}

  <div class="sec-head mt2" id="roadmap"><span class="eyebrow">01</span><h2>The roadmap</h2></div>
  <div class="roadmap">${stages.map((x, i) => `<a class="stage ${x.done ? 'done' : i === now ? 'now' : ''}" href="${x.go[1]}" style="text-decoration:none;color:inherit"><div class="n">${x.done ? '✓' : i + 1}</div><b>${esc(x.t)}</b><span class="muted">${esc(x.d)}</span></a>`).join('')}</div>

  ${pats.length ? `<div class="sec-head mt2"><span class="eyebrow">02</span><h2>Fix these next</h2><span class="spacer"></span><a href="#/coach">All my mistakes →</a></div>
  <div class="grid g3">${pats.map(p => `<div class="card tilt"><div class="row">${skillChips(p.skill)}<span class="spacer"></span><span class="chip bad">${p.count}×${p.recurring ? ' · repeating' : ''}</span></div>
    <h3 class="mt" style="font-size:1.25rem">${esc(p.title)}</h3><div class="rule small">${esc(p.rule)}</div><a class="btn sm mt" href="${p.drill[1]}">${esc(p.drill[0])} <span class="arrow">→</span></a></div>`).join('')}</div>` : ''}

  <div class="sec-head mt2"><span class="eyebrow">${pats.length ? '03' : '02'}</span><h2>Start something</h2></div>
  <div class="grid g3">
    ${[['doc', 'Mock test', 'Full (2 h) or quick (45 min). Real order, timings, one-play audio.', '#/mock'],
       ['pen', 'Writing test', 'Pick one task — essay, summary or dictation — and submit it alone.', '#/skill/W'],
       ['mic', 'Speaking test', 'Read Aloud, Repeat Sentence, Describe Image and more.', '#/skill/S'],
       ['target', 'One question type', 'Any of the 22 tasks, with tips on screen.', '#/practice'],
       ['alert', 'My mistakes', 'Repeating mistakes, the rule for each, and drills.', '#/coach'],
       ['cal', 'Two-week plan', 'A day-by-day plan with checkboxes.', '#/plan']]
      .map(([i, t, d, h]) => `<a class="card action" href="${h}"><div class="ico">${icon(i)}</div><h3>${t}</h3><p class="muted small" style="margin:0">${d}</p><span class="go">Open <span class="arrow">→</span></span></a>`).join('')}
  </div>`;
  // move the 3D canvas into the hero
  const cv = document.getElementById('bg3d'); app().querySelector('.cine').prepend(cv); bg().setTheme?.();
  requestAnimationFrame(() => { $('#pl') && ($('#pl').style.width = Math.round(prog * 100) + '%'); });
  animateGauges();
  $('#gotit') && ($('#gotit').onclick = () => { s.seenIntro = true; store.save(); $('#intro').remove(); });
}

// ---------------- ONE-SKILL TEST PAGE (pick one task and submit it alone, or take the full set) ----------------
const TASK_ICON = { SWT: 'doc', WE: 'pen', SST: 'head', WFD: 'pen', RA: 'book', RS: 'mic', DI: 'target', RL: 'head', ASQ: 'mic', SGD: 'mic', RTS: 'mic',
  RWFIB: 'book', RMCMA: 'book', RO: 'book', RFIB: 'book', RMCSA: 'book', LMCMA: 'head', LFIB: 'head', HCS: 'head', LMCSA: 'head', SMW: 'head', HIW: 'head' };
const taskTime = t => { const x = TASKS[t]; if (x.kind === 'write') return `${Math.round(x.time / 60)} min`; if (x.kind === 'speak') return `${x.prep ? x.prep + 's prep + ' : ''}${x.time}s speaking`; return t === 'WFD' ? '≈ 1 min' : '1–2 min'; };
export function skillPage(k) {
  const plan = SKILL_TESTS[k]; const types = ORDER.filter(t => plan[t]);
  const total = Object.values(plan).reduce((a, b) => a + b, 0);
  const st = store.typeStats();
  app().innerHTML = `<div class="sec-head"><span class="eyebrow" style="color:${COLOR[k]}">${SKILLS[k]} · target ${SUP[k]}</span><h1>${SKILL_TEST_NAMES[k]}</h1></div>
  <p class="lead muted">Choose <b>one task</b>. You get one question, click <b>Submit</b>, then <b>Evaluate</b> — results for that question only. Want another? Click “Next question” on the results page.</p>
  <div class="grid g2 mt">${types.map(t => `<a class="card action" href="#/skill/${k}/${t}">
      <div class="row"><div class="ico" style="color:${COLOR[k]}">${icon(TASK_ICON[t])}</div><span class="spacer"></span>${st[t] ? `<span class="chip ${st[t].avg >= .8 ? 'good' : st[t].avg >= .5 ? 'warn' : 'bad'}">your avg ${pct(st[t].avg)}</span>` : ''}</div>
      <h3>${TASKS[t].name}</h3><p class="muted small" style="margin:0">${esc(TIPS[t].strategy)}</p>
      <div class="row small muted mt"><span>1 question</span><span>·</span><span>${taskTime(t)}</span></div>
      <span class="go">Start this task <span class="arrow">→</span></span></a>`).join('')}</div>
  `;
}
export const startSkillTask = (k, t) => start({ title: `${TASKS[t].name} — ${SKILL_TEST_NAMES[k]}`, mode: 'mock',
  sections: [{ key: 'X' + k, label: SKILL_TEST_NAMES[k], items: buildItems(t, 1, Date.now()) }], meta: { kind: 'skill', skill: k, types: [t], back: '#/skill/' + k } });

// ---------------- MOCKS ----------------
export function mocks() {
  const done = store.load().mocksDone;
  const maxN = nextMockNo() - 1;
  const list = Array.from({ length: Math.max(12, maxN + 6) }, (_, i) => i + 1);
  let length = 'full';
  app().innerHTML = `<h1>Mock tests</h1>
  <p class="muted">Each mock number is a fixed set of questions, so you can retake Mock #7 later and compare. <b>Full</b> is about 2 hours like the real exam. <b>Quick</b> is about 45 minutes with every task type.</p>
  <div class="card row" style="gap:18px">
    <div><div class="eyebrow">Length</div><div class="seg mt" id="len" style="margin-top:6px"><button data-v="full" class="on">Full · 2 h</button><button data-v="quick">Quick · 45 min</button></div></div>
    <div><div class="eyebrow">Mock number</div><div class="stepper" style="margin-top:6px"><button id="dec" aria-label="Previous">−</button><input id="mn" type="number" min="1" value="${maxN + 1}"><button id="inc" aria-label="Next">+</button></div></div>
    <span class="spacer"></span><button class="btn big" id="go">Start mock <span class="arrow">→</span></button></div>
  <div class="grid g4 mt">${list.map(n => {
    const f = done[`${n}-full`], q = done[`${n}-quick`];
    return `<div class="card"><div class="row"><h3 style="margin:0">Mock ${n}</h3><span class="spacer"></span>${f || q ? '<span class="chip good">done</span>' : ''}</div>
      <p class="small muted">${f ? `Full: <a href="#/results/${f.id}">score ${f.overall}</a><br>` : ''}${q ? `Quick: <a href="#/results/${q.id}">score ${q.overall}</a>` : ''}${!f && !q ? 'Not taken yet' : ''}</p>
      <div class="row"><a class="btn sm" href="#/mock/start/${n}/full">Full</a><a class="btn sm ghost" href="#/mock/start/${n}/quick">Quick</a></div></div>`;
  }).join('')}</div>
  <h2 class="mt2">One-skill tests</h2>
  <p class="muted">Only that skill's questions, one after another, then <b>Submit</b>. No switching to other parts.</p>
  <div class="grid g4">${[['W', 'pen', 'Summaries, essay, dictation'], ['S', 'mic', 'All 7 speaking tasks'], ['R', 'book', 'Blanks, re-order, multiple choice'], ['L', 'head', 'All 8 listening tasks']].map(([k, ic, d]) => `<a class="card action" href="#/skill/${k}"><div class="ico" style="color:${COLOR[k]}">${icon(ic)}</div><h3>${SKILLS[k]} test</h3><p class="small muted" style="margin:0">${d} · target ${SUP[k]}</p><span class="go">Start <span class="arrow">→</span></span></a>`).join('')}</div>`;
  segmented($('#len'), v => length = v);
  const mn = $('#mn');
  $('#dec').onclick = () => mn.value = Math.max(1, (+mn.value || 1) - 1);
  $('#inc').onclick = () => mn.value = (+mn.value || 0) + 1;
  $('#go').onclick = () => location.hash = `#/mock/start/${Math.max(1, +mn.value || 1)}/${length}`;
}

// ---------------- PRACTICE ----------------
export function practice(filter = 'all') {
  const st = store.typeStats();
  const rec = new Set(analyse(store.load().attempts).filter(p => !p.fixed).slice(0, 6).flatMap(p => p.types));
  app().innerHTML = `<h1>Practice one question type</h1>
  <p class="muted">Pick a task and do one question at a time: Submit → Evaluate → Next question. Practice mode shows tips and your own mistake reminders on screen, lets you replay audio and skip prep time.</p>
  <div class="seg" id="filt">${[['all', 'All'], ['W', 'Writing'], ['S', 'Speaking'], ['R', 'Reading'], ['L', 'Listening']].map(([k, l]) => `<button data-v="${k}" class="${filter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div id="plist"></div>`;
  const render = f => {
    const show = t => f === 'all' || TASKS[t].skills[f];
    $('#plist').innerHTML = ['SW', 'R', 'L'].map(k => { const ts = ORDER.filter(t => TASKS[t].section === k && show(t)); return ts.length ? `<h2 class="mt2">${SECTION_NAMES[k]}</h2><div class="grid g3">${ts.map(t => `
      <div class="card reveal"><div class="row"><b>${TASKS[t].name}</b><span class="spacer"></span>${rec.has(t) ? '<span class="chip bad">fix this</span>' : ''}</div>
        <div style="margin:6px 0">${chips(t)} ${st[t] ? `<span class="chip ${st[t].avg >= .8 ? 'good' : st[t].avg >= .5 ? 'warn' : 'bad'}">your avg ${pct(st[t].avg)}</span>` : ''}</div>
        <p class="small muted">${esc(TIPS[t].strategy)}</p>
        <div class="row mt"><button class="btn sm" data-start="${t}">Start one question <span class="arrow">→</span></button><span class="spacer"></span><a class="small" href="#/tricks/${t}">Tips</a></div></div>`).join('')}</div>` : ''; }).join('');
    $('#plist').querySelectorAll('[data-start]').forEach(b => b.onclick = () => { location.hash = `#/go/${b.dataset.start}/1`; });
  };
  segmented($('#filt'), render);
  render(filter);
}

// ---------------- MISTAKE COACH ----------------
function patternCard(p, { history, i = 0, compact = false } = {}) {
  const prev = history?.[p.code];
  const maxSev = 12;
  return `<div class="card pattern mt reveal" style="animation-delay:${i * 60}ms">
    <div class="row"><h3>${esc(p.title)}</h3>${skillChips(p.skill)}<span class="spacer"></span>
      ${history ? (prev ? `<span class="chip bad">Repeated — also in ${prev} earlier test${prev > 1 ? 's' : ''}</span>` : '<span class="chip warn">new this time</span>')
        : `<span class="chip ${p.recentCount ? 'bad' : 'warn'}">${p.count}× in ${p.attempts} test${p.attempts > 1 ? 's' : ''} · ${p.recentCount ? 'still happening' : 'improving'}</span>`}</div>
    ${!history ? `<div class="sev"><div style="width:${Math.min(100, p.severity / maxSev * 100)}%"></div></div>` : ''}
    <div class="grid g2 mt">
      <div>
        <div class="why"><b>Why it costs points:</b> ${esc(p.why)}</div>
        <h4 class="mt">How to fix it</h4><ol class="steps">${p.fix.map(f => `<li>${esc(f)}</li>`).join('')}</ol>
      </div>
      <div>
        <div class="rule"><span class="eyebrow" style="color:var(--good)">Never-again rule</span><br>${esc(p.rule)}</div>
        ${p.examples?.length ? `<h4 class="mt">Your examples</h4><ul class="issues small">${p.examples.slice(0, compact ? 2 : 4).map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
        <a class="btn sm mt" href="${p.drill[1]}">${esc(p.drill[0])} <span class="arrow">→</span></a>
      </div>
    </div></div>`;
}

export function coach() {
  const s = store.load();
  const pats = analyse(s.attempts);
  const active = pats.filter(p => !p.fixed), fixed = pats.filter(p => p.fixed);
  const spell = personalSpelling(s.attempts), fib = personalFIB(s.attempts);
  if (!pats.length) {
    app().innerHTML = `<h1>My mistakes</h1><div class="card empty"><h3>No mistakes recorded yet</h3>
      <p class="muted">Take any test and click <b>Evaluate</b>. The coach will spot your repeating mistakes, explain why they cost points, and give you a rule and a drill for each.</p>
      <a class="btn" href="#/mock/start/${nextMockNo()}/quick">Start a quick mock</a> <a class="btn ghost" href="#/skill/W">Writing test</a></div>`;
    return;
  }
  const drillTypes = [...new Set(active.flatMap(p => p.types))].filter(t => TASKS[t] && !TASKS[t].unscored).slice(0, 3);
  const rules = active.slice(0, 8).map(p => p.rule);
  app().innerHTML = `<h1>My mistakes</h1>
  <p class="muted">The coach reads every test you've taken, finds the mistakes you <b>repeat</b>, and ranks them by how many points they cost you (Writing and Speaking count most). A mistake is marked <b>fixed</b> when it doesn't appear in your last two tests of that task.</p>
  <div class="grid g4">
    <div class="card stat"><div class="v" style="color:var(--bad)">${active.length}</div><div class="l">mistakes to fix</div></div>
    <div class="card stat"><div class="v" style="color:var(--warn)">${active.filter(p => p.recurring).length}</div><div class="l">repeating (2+ tests)</div></div>
    <div class="card stat"><div class="v" style="color:var(--good)">${fixed.length}</div><div class="l">fixed</div></div>
    <div class="card stat"><div class="v">${s.attempts.length}</div><div class="l">tests analysed</div></div>
  </div>
  <div class="grid g2 mt">
    <div class="card primary"><h3>My never-again checklist</h3><p class="small muted">Read this before every practice session and before the real exam.</p>
      <ol>${rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol><button class="btn sm ghost" id="cpy">Copy checklist</button></div>
    <div class="card"><h3>Drill my top mistakes</h3><p class="muted small">3 questions each of the tasks where your top mistakes happen, with your rules shown on screen.</p>
      <p>${drillTypes.map(t => `<span class="chip">${TASKS[t].name}</span>`).join(' ')}</p>
      <button class="btn big" id="drill" ${drillTypes.length ? '' : 'disabled'}>Start mistake drill</button></div>
  </div>
  <h2 class="mt2">Fix these, in this order</h2>
  ${active.map((p, i) => patternCard(p, { i })).join('') || '<div class="card">Nothing active — great work!</div>'}
  ${spell.length ? `<h2 class="mt2">My spelling list</h2><div class="card"><p class="muted small">Words you misspelled in dictation, Listening FIB and writing. Every one of these cost a point.</p>
    <table class="t"><tr><th>Correct spelling</th><th>You wrote</th><th>Times</th></tr>${spell.slice(0, 25).map(w => `<tr><td><b>${esc(w.right)}</b></td><td class="pill-bad">${esc(w.wrongs.join(', '))}</td><td>${w.count}</td></tr>`).join('')}</table>
    <a class="btn mt" href="#/trainers/spelling/mine">Train my words</a></div>` : ''}
  ${fib.length ? `<h2 class="mt2">My fill-in-the-blank mistakes</h2><div class="card"><p class="muted small">Click a sentence to reveal the right word. Say the full phrase out loud — that's how collocations stick.</p>
    ${fib.slice(0, 20).map(f => `<details class="mt"><summary>${esc(f.ctx)} <span class="chip ${f.code === 'FIB_WORDFORM' ? 'warn' : 'bad'}">${f.code === 'FIB_WORDFORM' ? 'word form' : f.code === 'FIB_EMPTY' ? 'left empty' : 'meaning'}</span></summary>
      <p><span class="pill-ok">✓ ${esc(f.right)}</span>${f.wrong ? ` &nbsp; you chose <s>${esc(f.wrong)}</s>` : ''}</p></details>`).join('')}</div>` : ''}
  ${fixed.length ? `<h2 class="mt2">Fixed</h2><div class="card">${fixed.map(p => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="pill-ok">✓</span> ${esc(p.title)} <span class="spacer"></span><span class="small muted">rule: ${esc(p.rule)}</span></div>`).join('')}</div>` : ''}`;
  $('#cpy').onclick = () => copy(rules.map((r, i) => `${i + 1}. ${r}`).join('\n'), 'Checklist copied');
  $('#drill').onclick = () => startDrill(drillTypes);
}

// ---------------- RESULTS ----------------
function responseText(r) {
  const res = r.response || {}; const it = r.item;
  switch (TASKS[r.type].kind) {
    case 'speak': return res.transcript ? `${res.typed ? '(typed) ' : ''}“${res.transcript}”` : '(no speech captured)';
    case 'write': case 'type': return res.text || '(empty)';
    case 'dropdown': case 'drag': case 'typeblanks': return (res.answers || []).map((a, i) => `${i + 1}) ${a || '—'}`).join('   ');
    case 'mcs': return res.selected != null ? it.options[res.selected] : '(no answer)';
    case 'mcm': return (res.selected || []).map(i => it.options[i]).join(' | ') || '(no answer)';
    case 'order': return (res.order || []).map(i => it.sentences[i]).join('\n') || '(nothing placed)';
    case 'hiw': return (res.clicked || []).map(i => it.words[i]).join(', ') || '(no words clicked)';
  }
  return '';
}
const promptOf = r => { const it = r.item; return it.prompt || it.title || it.q || (it.text && it.text.slice(0, 90) + '…') || ''; };

export function results(id) {
  const a = store.getAttempt(id);
  if (!a) { app().innerHTML = '<div class="card">Test not found. <a href="#/progress">See all tests</a></div>'; return; }
  const b = band({ L: 0, R: 0, W: 0, S: 0, ...a.skills });
  const audio = AUDIO[a.id] || [];
  app().innerHTML = `<div class="row"><h1 style="margin:0">${esc(a.title)}</h1><span class="spacer"></span><span class="muted small">${new Date(a.date).toLocaleString()}</span></div>
  <p class="muted">${a.results.length === 1 ? '1 question' : a.results.length + ' questions'} submitted. Step 1: <b>Evaluate</b> to see your scores. Step 2: <b>Summarise</b> to see your mistake patterns and how to fix them.</p>
  <div class="row"><button class="btn big" id="eval">1 · Evaluate</button><button class="btn accent big" id="summ" ${a.evaluated ? '' : 'disabled'}>2 · Summarise my mistakes</button>
    ${a.kind && a.kind !== 'mock' && a.types?.length ? `<span class="spacer"></span><button class="btn ghost big" id="another">Next question <span class="arrow">→</span></button>` : ''}</div>
  <div id="summout"></div><div id="evalout"></div>`;
  const showEval = () => {
    a.evaluated = true; store.updateAttempt(a); bg().pulse();
    $('#summ').disabled = false;
    const touched = SK.filter(k => a.skills[k] != null);
    const byType = {};
    a.results.forEach(r => { byType[r.type] ??= { n: 0, raw: 0, max: 0, sum: 0 }; const t = byType[r.type]; t.n++; t.raw += r.raw; t.max += r.max; t.sum += r.ratio; });
    $('#evalout').innerHTML = `<div class="grid g2 mt reveal">
      <div class="card"><h3>Your scores (estimate)</h3>${skillBars(a.skills)}
        ${touched.length === 4 ? `<div class="row mt">${pointsBadge(b)}<span class="spacer"></span><span>Overall <b style="font-size:1.5rem;font-family:Outfit">${a.overall}</b></span></div>` : `<p class="small muted mt">This test covers ${touched.map(k => SKILLS[k]).join(', ')}. These scores update your home-page meter.</p>`}
        <p class="small muted">Multiple choice, fill-in-the-blank and dictation are marked exactly. Speaking & writing are estimated with PTE-style rules.</p></div>
      <div class="card"><h3>By question type</h3><table class="t"><tr><th>Task</th><th>Score</th><th></th></tr>
        ${Object.entries(byType).map(([t, v]) => `<tr><td>${TASKS[t].name} <span class="muted small">×${v.n}</span></td><td>${v.raw}/${v.max}</td><td class="${pcls(v.sum / v.n)}">${pct(v.sum / v.n)}</td></tr>`).join('')}</table></div></div>
    <h2 class="mt2">Question by question <span class="small muted">(click to open)</span></h2>
    ${a.results.map((r, i) => `<details class="card item-card ${cls(r.ratio)} mt">
      <summary class="row"><b>Q${i + 1}. ${TASKS[r.type].name}</b><span class="muted small" style="max-width:420px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(promptOf(r))}</span><span class="spacer"></span><b>${r.raw}/${r.max}</b> <span class="${pcls(r.ratio)}">${pct(r.ratio)}</span></summary>
      <div class="grid g2 mt">
        <div><div class="small muted">Your answer</div><div class="answerbox">${esc(responseText(r))}</div>${audio[i] ? `<audio controls src="${audio[i]}" style="width:100%;margin-top:6px"></audio>` : ''}</div>
        <div><div class="small muted">${['speak', 'write'].includes(TASKS[r.type].kind) ? 'Model answer' : 'Correct answer'}</div><div class="answerbox">${esc(r.answer || '')}</div></div>
      </div>
      ${Object.keys(r.traits || {}).length ? `<div class="traits mt">${Object.entries(r.traits).map(([k, v]) => `<span>${k}: <b>${v}</b></span>`).join('')}</div>` : ''}
      ${r.issues?.length ? `<div class="mt"><b>What went wrong</b><ul class="issues">${r.issues.map(x => `<li>${esc(issueText(x))}${x.code && PATTERNS[x.code] ? ` <span class="small muted">→ rule: ${esc(PATTERNS[x.code].rule)}</span>` : ''}</li>`).join('')}</ul></div>` : '<p class="pill-ok mt">✓ Perfect — nothing to fix.</p>'}
      </details>`).join('')}`;
  };
  const showSumm = () => {
    const sum = summarise(a.results, a.skills);
    const gapLines = sum.gaps.filter(g => g.gap > 0);
    const these = analyse([a]);
    const others = store.load().attempts.filter(x => x.id !== a.id);
    const history = Object.fromEntries(analyse(others).map(p => [p.code, p.attempts]));
    const repeated = these.filter(p => history[p.code]);
    $('#summout').innerHTML = `<div class="card mt reveal"><h2>Summary</h2>
      ${gapLines.length ? `<p>To reach Superior from this test you need: ${gapLines.map(g => `<span class="chip ${g.k}">${g.name} +${g.gap}</span>`).join(' ')}</p>
        <ul>${gapLines.map(g => `<li><b>${g.name}:</b> ${SKILL_ADVICE[g.k]}</li>`).join('')}</ul>` : '<p class="pill-ok">Every skill in this test is at Superior level. Keep it consistent!</p>'}
      <p><b>${these.length}</b> mistake pattern${these.length === 1 ? '' : 's'} found${repeated.length ? `, <b style="color:var(--bad)">${repeated.length} of them repeated</b> from earlier tests — fix those first` : ''}.</p></div>
    ${[...repeated, ...these.filter(p => !history[p.code])].slice(0, 8).map((p, i) => patternCard(p, { history, i, compact: true })).join('')}
    <div class="card soft mt"><h3>Practise next</h3><div class="row">${sum.types.slice(0, 4).map(t => `<a class="btn sm ${t.avg < .5 ? '' : 'ghost'}" href="#/go/${t.type}/5">${TASKS[t.type].name} ×5 <span style="opacity:.8">(${pct(t.avg)})</span></a>`).join('')}<a class="btn sm accent" href="#/coach">Open My mistakes →</a></div></div>`;
    $('#summout').scrollIntoView({ behavior: 'smooth' });
  };
  $('#eval').onclick = () => { showEval(); $('#evalout').scrollIntoView({ behavior: 'smooth' }); };
  $('#another') && ($('#another').onclick = () => {
    if (a.kind === 'skill') startSkillTask(a.skill, a.types[0]);
    else if (a.kind === 'drill') startDrill(a.types);
    else startPractice(a.types[0], 1);
  });
  $('#summ').onclick = showSumm;
  if (a.evaluated) showEval();
}

// ---------------- PLAN ----------------
const PLAN = [
  ['Diagnose', [['Quick mock to find your weak spots', '#/mock/start/1/quick'], ['Open "My mistakes" and read your top 3 rules', '#/coach'], ['Write From Dictation ×10', '#/go/WFD/10']]],
  ['Writing engine', [['Memorise the essay template (trainer)', '#/trainers/template'], ['Write Essay ×1 (timed)', '#/go/WE/1'], ['WFD ×10', '#/go/WFD/10'], ['Spelling trainer — my words', '#/trainers/spelling/mine']]],
  ['Speaking fluency', [['Read Aloud ×5', '#/go/RA/5'], ['Repeat Sentence ×10', '#/go/RS/10'], ['Describe Image ×3 with template', '#/go/DI/3']]],
  ['Reading ↔ Writing', [['Summarize Written Text ×3', '#/go/SWT/3'], ['R&W Fill in the Blanks ×10', '#/go/RWFIB/10'], ['Collocation trainer', '#/trainers/collocations'], ['WFD ×10', '#/go/WFD/10']]],
  ['Long speaking', [['Re-tell Lecture ×3', '#/go/RL/3'], ['Summarize Group Discussion ×2', '#/go/SGD/2'], ['Respond to a Situation ×3', '#/go/RTS/3'], ['Repeat Sentence ×10', '#/go/RS/10']]],
  ['Listening → Writing', [['Write Essay ×1', '#/go/WE/1'], ['Summarize Spoken Text ×2', '#/go/SST/2'], ['Listening FIB ×3', '#/go/LFIB/3'], ['WFD ×10', '#/go/WFD/10']]],
  ['Full mock #1', [['Full mock (2 hours)', '#/mock/start/2/full'], ['Evaluate → Summarise → drill top mistakes', '#/coach']]],
  ['Writing test', [['Writing test', '#/skill/W'], ['Rewrite your weakest essay with the template', '#/go/WE/1']]],
  ['Speaking test', [['Speaking test', '#/skill/S'], ['Shadow 10 minutes of news (outside the app)', '#/tricks/RA']]],
  ['Mistake day', [['Mistake drill', '#/coach'], ['WFD ×10', '#/go/WFD/10'], ['Spelling trainer — my words', '#/trainers/spelling/mine']]],
  ['Essay sprint', [['Write Essay ×2 (different prompts)', '#/go/WE/2'], ['SWT ×3', '#/go/SWT/3']]],
  ['Speaking polish', [['Describe Image ×5', '#/go/DI/5'], ['Re-tell Lecture ×3', '#/go/RL/3'], ['Repeat Sentence ×10', '#/go/RS/10']]],
  ['Full mock #2', [['Full mock (2 hours)', '#/mock/start/3/full'], ['Summarise + fix', '#/coach']]],
  ['Taper & exam day', [['Quick mock (light)', '#/mock/start/4/quick'], ['Read your never-again checklist', '#/coach'], ['Read the exam-day checklist', '#/tricks/day'], ['Sleep 8 hours', '#/plan']]],
];
export function plan() {
  const s = store.load();
  const doneDay = d => PLAN[d][1].every((_, j) => s.plan[`${d}-${j}`]);
  const total = PLAN.reduce((a, p) => a + p[1].length, 0), done = Object.values(s.plan).filter(Boolean).length;
  const today = PLAN.findIndex((_, d) => !doneDay(d));
  app().innerHTML = `<h1>2-week study plan</h1>
  <p class="muted">Built around your gap: <b>Writing +14</b> and <b>Speaking +3</b>, while keeping Reading ≥ 70 and Listening ≥ 69. About 90 minutes a day. Tick tasks as you go.</p>
  <div class="card"><div class="row"><b>${done} of ${total} tasks done</b><span class="spacer"></span>${today >= 0 ? `<a class="btn sm" href="#day${today}">Go to today (Day ${today + 1})</a>` : ''}<button class="btn sm ghost" id="reset">Reset</button></div><div class="progressline mt"><div style="width:${done / total * 100}%"></div></div></div>
  <div class="grid g2 mt">${PLAN.map(([title, tasks], d) => `<div class="card day ${doneDay(d) ? 'done' : ''}" id="day${d}" ${d === today ? 'style="border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)"' : ''}><div class="num">${doneDay(d) ? '✓' : 'D' + (d + 1)}</div><div style="flex:1">
    <h3>${title}${d === today ? ' <span class="chip">today</span>' : ''}</h3>${tasks.map(([t, h], j) => `<label class="check"><input type="checkbox" data-k="${d}-${j}" ${s.plan[`${d}-${j}`] ? 'checked' : ''}><span>${esc(t)} <a href="${h}" class="small">open →</a></span></label>`).join('')}</div></div>`).join('')}</div>`;
  document.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { s.plan[c.dataset.k] = c.checked; store.save(); plan(); });
  $('#reset').onclick = () => { if (confirm('Clear all plan checkboxes?')) { s.plan = {}; store.save(); plan(); } };
}

// ---------------- TIPS ----------------
export function tricks(focus) {
  app().innerHTML = `<h1>Tips, templates &amp; tricks</h1>
  <div class="grid g2">
    <div class="card"><h3 style="color:var(--W)">Writing 85 comes from…</h3><ol>
      <li><b>Write From Dictation</b> — each correct word counts for Listening <i>and</i> Writing. Perfect spelling = fast points.</li>
      <li><b>Write Essay</b> — template, 4 paragraphs, zero grammar/spelling errors.</li>
      <li><b>SWT / SST</b> — form rules first (1 sentence / 50–70 words).</li>
      <li><b>Fill in the Blanks</b> — collocations, word form, exact spelling.</li></ol></div>
    <div class="card"><h3 style="color:var(--S)">Speaking 88 comes from…</h3><ol>
      <li><b>Read Aloud</b> & <b>Repeat Sentence</b> — start instantly, never stop, never self-correct.</li>
      <li><b>Describe Image</b> & <b>Re-tell Lecture</b> — template + keywords, 35+ seconds non-stop.</li>
      <li><b>Group Discussion / Situation</b> — cover every speaker / every point, polite tone.</li></ol>
      <p class="small muted">Golden rule: smooth fluency beats perfect content.</p></div>
  </div>
  <div class="card mt" id="tip-day"><h3>Exam-day checklist</h3><ul>
    <li>Arrive 30 minutes early at Pearson Parramatta with your passport (name must match the booking exactly).</li>
    <li>Test the mic in Personal Introduction: mic 2 fingers from your mouth, slightly to the side.</li>
    <li>Ignore other candidates — start speaking at normal volume right after the tone.</li>
    <li>Use the erasable noteboard for keywords in Re-tell Lecture, Group Discussion and SST.</li>
    <li>Timing: essay 20 min (17 write + 3 check), SWT ≤ 7 min, Reading ~30 min (most on blanks), save energy for dictation at the very end.</li>
    <li>Read your never-again checklist (My mistakes page) the night before.</li>
    <li>Superior must be in ONE sitting — no combining tests, no PTE one-skill retake.</li></ul></div>
  <div class="row mt"><input id="tq" class="field" placeholder="Search tips (e.g. essay, fluency, spelling)" style="flex:1"></div>
  <div id="tiplist"></div>`;
  const render = q => {
    $('#tiplist').innerHTML = ORDER.concat('PI').filter(t => !q || (TASKS[t].name + JSON.stringify(TIPS[t])).toLowerCase().includes(q)).map(t => {
      const tip = TIPS[t];
      return `<div class="card mt" id="tip-${t}"><div class="row"><h3 style="margin:0">${TASKS[t].name}</h3>${chips(t)}<span class="spacer"></span>${t !== 'PI' ? `<a class="btn sm" href="#/go/${t}/3">Practise</a>` : ''}</div>
      <p class="mt">${esc(tip.strategy)}</p><ul>${tip.tricks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${tip.template ? `<div class="template">${esc(tip.template)}</div><button class="btn sm ghost mt" data-copy="${t}">Copy template</button>` : ''}
      ${tip.learn?.length ? `<p class="small muted mt"><b>How to learn:</b> ${tip.learn.map(esc).join(' · ')}</p>` : ''}</div>`;
    }).join('');
    document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(TIPS[b.dataset.copy].template, 'Template copied'));
  };
  render('');
  $('#tq').oninput = e => render(e.target.value.toLowerCase().trim());
  if (focus) setTimeout(() => document.getElementById('tip-' + focus)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
}

// ---------------- TRAINERS ----------------
export function trainers(which = 'spelling', mode) {
  const mine = personalSpelling(store.load().attempts).map(w => w.right);
  app().innerHTML = `<h1>Trainers</h1>
  <div class="seg" id="ttabs"><button data-v="spelling" class="${which === 'spelling' ? 'on' : ''}">Spelling</button><button data-v="collocations" class="${which === 'collocations' ? 'on' : ''}">Collocations</button><button data-v="template" class="${which === 'template' ? 'on' : ''}">Template memoriser</button></div>
  <div id="tr" class="mt"></div>`;
  segmented($('#ttabs'), v => setTimeout(() => location.hash = '#/trainers/' + v, 260));
  const box = $('#tr');
  if (which === 'spelling') {
    const r = rng(Date.now());
    const useMine = mode === 'mine' && mine.length;
    const list = (useMine ? [...shuffle(mine, r), ...shuffle(SPELLING_DRILL, r)] : shuffle(SPELLING_DRILL, r)).slice(0, 15);
    let i = 0, ok = 0; const wrong = [];
    box.insertAdjacentHTML('beforebegin', `<p class="muted">${useMine ? `Starting with <b>your own misspelled words</b> (${mine.length}).` : `Academic words often misspelled in dictation.${mine.length ? ` <a href="#/trainers/spelling/mine">Train my ${mine.length} words instead →</a>` : ''}`}</p>`);
    const step = () => {
      if (i >= list.length) { box.innerHTML = `<div class="card reveal"><h2>${ok}/${list.length} correct</h2>${wrong.length ? `<p>Write these 3 times each: <b>${wrong.join(', ')}</b></p>` : ''}<button class="btn" id="again">Go again</button></div>`; $('#again').onclick = () => trainers('spelling', mode); return; }
      box.innerHTML = `<div class="card reveal" style="max-width:560px"><p class="muted">Word ${i + 1} of ${list.length} · score ${ok}</p><button class="btn" id="say">Play word ▸</button>
        <input id="sp" class="field mt" style="width:100%" autocomplete="off" spellcheck="false" placeholder="Type the word, press Enter"><div id="fb" class="mt"></div></div>`;
      const say = () => speak(list[i], { rate: 0.85 }); say(); $('#say').onclick = say;
      const inp = $('#sp'); inp.focus();
      inp.onkeydown = e => { if (e.key !== 'Enter') return;
        const good = inp.value.trim().toLowerCase() === list[i];
        if (good) ok++; else wrong.push(list[i]);
        $('#fb').innerHTML = good ? '<span class="pill-ok">✓ Correct</span>' : `<span class="pill-bad">✗ ${esc(inp.value)}</span> → <b>${list[i]}</b>`;
        inp.disabled = true; i++; setTimeout(step, good ? 700 : 1800); };
    };
    step();
  } else if (which === 'collocations') {
    const r = rng(Date.now()); const list = shuffle(COLLOCATIONS, r).slice(0, 20); let i = 0, ok = 0;
    const step = () => {
      if (i >= list.length) { box.innerHTML = `<div class="card reveal"><h2>${ok}/${list.length} correct</h2><p class="muted">Collocations are the #1 trick for Reading & Writing Fill in the Blanks.</p><button class="btn" id="again">Go again</button></div>`; $('#again').onclick = () => trainers('collocations'); return; }
      const [a, b] = list[i];
      const opts = shuffle([b, ...shuffle(COLLOCATIONS.filter(c => c[1] !== b), r).slice(0, 3).map(c => c[1])], r);
      box.innerHTML = `<div class="card reveal" style="max-width:640px"><p class="muted">${i + 1}/${list.length} · score ${ok}</p><h2>${esc(a)} ______</h2><div class="grid g2 mt">${opts.map(o => `<button class="btn ghost" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-o]').forEach(btn => btn.onclick = () => {
        const good = btn.dataset.o === b; if (good) ok++;
        btn.style.background = good ? 'var(--good-soft)' : 'var(--bad-soft)';
        if (!good) box.querySelector(`[data-o="${CSS.escape(b)}"]`).style.background = 'var(--good-soft)';
        i++; setTimeout(step, good ? 600 : 1400);
      });
    };
    step();
  } else {
    const types = Object.keys(TIPS).filter(t => TIPS[t].template);
    box.innerHTML = `<div class="card"><p class="muted">Type the template from memory. Aim for 90%+ before your exam — then your brain is free to think about content.</p>
      <div class="row"><select id="tt" class="field">${types.map(t => `<option value="${t}" ${t === 'WE' ? 'selected' : ''}>${TASKS[t].name}</option>`).join('')}</select><button class="btn sm ghost" id="peek">Peek for 5 s</button></div>
      <textarea id="tw" class="field mt" style="width:100%;min-height:220px"></textarea>
      <div class="row mt"><button class="btn" id="chk">Check</button><span id="tres"></span></div><div id="tshow" class="template mt" style="display:none"></div></div>`;
    $('#peek').onclick = () => { const s = $('#tshow'); s.textContent = TIPS[$('#tt').value].template; s.style.display = 'block'; setTimeout(() => s.style.display = 'none', 5000); };
    $('#chk').onclick = () => {
      const ref = words(TIPS[$('#tt').value].template.replace(/\[[^\]]*\]/g, ' ')), got = words($('#tw').value.replace(/\[[^\]]*\]/g, ' '));
      const m = ref.length ? lcsLen(ref, got) / ref.length : 0;
      $('#tres').innerHTML = `<b class="${pcls(m)}">${pct(m)} match</b>`;
      const s = $('#tshow'); s.textContent = TIPS[$('#tt').value].template; s.style.display = 'block';
    };
  }
}

// ---------------- PROGRESS (history + points calculator + baseline) ----------------
export function progress() {
  const s = store.load(); const atts = s.attempts;
  const pts = [...atts].reverse().slice(-25);
  const W = 760, H = 260, x = i => 40 + i * (W - 60) / Math.max(1, pts.length - 1), y = v => H - 30 - (v - 10) / 80 * (H - 50);
  const line = k => { const p = pts.map((a, i) => a.skills[k] != null ? [x(i), y(a.skills[k])] : null).filter(Boolean); return p.length ? `<polyline fill="none" stroke="${COLOR[k]}" stroke-width="2.5" points="${p.map(q => q.join(',')).join(' ')}"/>${p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${COLOR[k]}"/>`).join('')}` : ''; };
  app().innerHTML = `<h1>Progress</h1>
  ${atts.length ? `<div class="card"><div class="row">${SK.map(k => `<span class="chip ${k}">${SKILLS[k]} — dashed line = target ${SUP[k]}</span>`).join(' ')}</div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:10px">
      ${[10, 30, 50, 70, 90].map(v => `<line x1="40" x2="${W - 20}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="30" y="${y(v) + 4}" fill="var(--muted)" font-size="11" text-anchor="end">${v}</text>`).join('')}
      ${SK.map(k => `<line x1="40" x2="${W - 20}" y1="${y(SUP[k])}" y2="${y(SUP[k])}" stroke="${COLOR[k]}" stroke-dasharray="5 5" opacity=".5"/>`).join('')}
      ${SK.map(line).join('')}</svg></div>
  <div class="card mt"><table class="t"><tr><th>Date</th><th>Test</th><th>L</th><th>R</th><th>W</th><th>S</th><th>Overall</th></tr>
    ${atts.map(a => `<tr><td class="small">${new Date(a.date).toLocaleDateString()}</td><td><a href="#/results/${a.id}">${esc(a.title)}</a></td>${SK.map(k => `<td class="${a.skills[k] == null ? 'muted' : a.skills[k] >= SUP[k] ? 'pill-ok' : ''}">${a.skills[k] ?? '–'}</td>`).join('')}<td><b>${a.overall}</b></td></tr>`).join('')}</table>
    <button class="btn sm ghost mt" id="clr">Clear all history</button></div>` : `<div class="card empty"><h3>No tests yet</h3><p class="muted">Your scores will appear here after your first test.</p><a class="btn" href="#/mock">Take a mock</a></div>`}
  <h2 class="mt2">Points calculator</h2>
  <div class="card"><p class="muted small">Type any four PTE scores (from one sitting) to see the points band. Tests taken on or after 7 Aug 2025.</p>
    <div class="row">${SK.map(k => `<label>${SKILLS[k]} <input class="field" type="number" min="10" max="90" data-c="${k}" value="${s.baseline[k]}" style="width:80px"></label>`).join('')}</div><div id="cres" class="mt"></div>
    <table class="t mt"><tr><th>Level</th><th>Points</th><th>L</th><th>R</th><th>W</th><th>S</th></tr>
    ${['superior', 'proficient', 'competent'].map(l => { const t = TARGETS[l]; return `<tr><td>${t.name}</td><td>${t.points}</td>${SK.map(k => `<td>${t[k]}</td>`).join('')}</tr>`; }).join('')}</table>
    <p class="small muted">Always confirm current rules on immi.homeaffairs.gov.au or with a registered migration agent.</p></div>
  <h2 class="mt2">My real PTE score</h2>
  <div class="card"><p class="muted small">The home meter starts from this. Update it after each real test.</p><div class="row">${SK.map(k => `<label>${SKILLS[k]} <input class="field" style="width:80px" type="number" min="10" max="90" data-k="${k}" value="${s.baseline[k]}"></label>`).join('')}<button class="btn sm" id="savebase">Save</button></div></div>`;
  const calc = () => { const v = {}; document.querySelectorAll('[data-c]').forEach(i => v[i.dataset.c] = +i.value || 0); $('#cres').innerHTML = `${pointsBadge(band(v))}<div class="mt">${skillBars(v)}</div>`; };
  document.querySelectorAll('[data-c]').forEach(i => i.oninput = calc); calc();
  $('#savebase').onclick = () => { document.querySelectorAll('[data-k]').forEach(i => s.baseline[i.dataset.k] = Math.max(10, Math.min(90, +i.value || 10))); store.save(); toast('Saved'); };
  $('#clr') && ($('#clr').onclick = () => { if (confirm('Delete all test history and mistake records?')) { store.clearHistory(); progress(); } });
}
