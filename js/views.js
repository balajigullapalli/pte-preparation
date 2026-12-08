// All pages of the site (except the exam frame itself).
import { TASKS, ORDER, TARGETS, SKILLS, SECTION_NAMES } from './tasks.js';
import { buildItems, buildMock, buildSkillTest, buildDrill, rng, shuffle } from './generate.js';
import { score, skillScores, overall, band, words, lcsLen } from './scoring.js';
import { TIPS, SKILL_ADVICE, summarise } from './feedback.js';
import { runExam } from './runner.js';
import * as store from './store.js';
import { bg } from './bg3d.js';
import { speak } from './speech.js';
import { SPELLING_DRILL, COLLOCATIONS } from './lang.js';

const $ = s => document.querySelector(s);
const app = () => $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUP = TARGETS.superior;
const SK = ['L', 'R', 'W', 'S'];
const COLOR = { L: 'var(--L)', R: 'var(--R)', W: 'var(--W)', S: 'var(--S)' };
export const AUDIO = {}; // attemptId -> {index: url} (session only)

export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }
const chips = t => Object.keys(TASKS[t].skills).map(k => `<span class="chip ${k}">${k}</span>`).join(' ');
const pct = v => Math.round(v * 100) + '%';
const cls = r => r >= 0.8 ? 'good' : r >= 0.5 ? 'mid' : 'bad';
const pointsBadge = b => `<span class="badge-points p${b.points}">${b.points === 20 ? '🏆' : b.points === 10 ? '⭐' : '⚠️'} ${b.name} · ${b.points} points</span>`;

function gauge(k, value, target) {
  const r = 52, c = 2 * Math.PI * r, arc = 0.75;
  const v = value == null ? 0 : Math.max(0, Math.min(1, (value - 10) / 80));
  const tg = (target - 10) / 80;
  const ang = (-225 + tg * 270) * Math.PI / 180;
  const ok = value != null && value >= target;
  return `<div class="gauge"><svg viewBox="0 0 130 120">
    <circle cx="65" cy="65" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="11" stroke-dasharray="${c * arc} ${c}" transform="rotate(135 65 65)" stroke-linecap="round"/>
    <circle class="garc" cx="65" cy="65" r="${r}" fill="none" stroke="${COLOR[k]}" stroke-width="11" stroke-dasharray="0 ${c}" data-len="${c * arc * v}" data-c="${c}" transform="rotate(135 65 65)" stroke-linecap="round" style="transition:stroke-dasharray 1.4s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 6px ${COLOR[k]})"/>
    <line x1="${65 + 40 * Math.cos(ang)}" y1="${65 + 40 * Math.sin(ang)}" x2="${65 + 62 * Math.cos(ang)}" y2="${65 + 62 * Math.sin(ang)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <text x="65" y="70" text-anchor="middle" fill="#fff" font-family="Outfit" font-size="28" font-weight="800">${value ?? '—'}</text>
    <text x="65" y="92" text-anchor="middle" fill="${ok ? '#34d399' : '#9aa3c7'}" font-size="11">${ok ? '✓ Superior' : 'target ' + target}</text></svg>
    <div class="t">${SKILLS[k]}</div></div>`;
}
const animateGauges = () => requestAnimationFrame(() => setTimeout(() => document.querySelectorAll('.garc').forEach(a => a.setAttribute('stroke-dasharray', `${a.dataset.len} ${a.dataset.c}`)), 60));

function superiorProgress(s) {
  const ks = SK.filter(k => s[k] != null); if (!ks.length) return 0;
  return ks.reduce((a, k) => a + Math.min(1, Math.max(0, (s[k] - 10) / (SUP[k] - 10))), 0) / 4;
}
function skillBars(s, show = SK) {
  return show.filter(k => s[k] != null).map(k => `<div class="skillbar"><div class="head"><span>${SKILLS[k]}</span><span><b>${s[k]}</b> <span class="muted">/ target ${SUP[k]}</span> ${s[k] >= SUP[k] ? '<span class="pill-ok">✓</span>' : `<span class="pill-bad">+${SUP[k] - s[k]}</span>`}</span></div>
    <div class="track"><div class="fill" style="width:${(s[k] - 10) / 80 * 100}%;background:${COLOR[k]}"></div><div class="target" style="left:${(SUP[k] - 10) / 80 * 100}%"></div></div></div>`).join('');
}

// ---------------- exam start + finish ----------------
function start({ title, mode, sections, meta = {} }) {
  runExam({ title, mode, sections, onFinish: (out, partial) => {
    const results = out.map(o => ({ type: o.type, item: o.item, response: o.response, ...score(o.type, o.item, o.response) }));
    const skills = skillScores(results);
    const att = { id: 'a' + Date.now().toString(36), date: new Date().toISOString(), title, mode, partial, ...meta,
      results: results.map(r => ({ ...r, response: { ...r.response, audioUrl: undefined } })), skills, overall: overall(skills), evaluated: false };
    store.addAttempt(att);
    AUDIO[att.id] = out.map(o => o.audioUrl);
    location.hash = '#/results/' + att.id;
  } });
}
export const startPractice = (type, n) => start({ title: `${TASKS[type].name} ×${n}`, mode: 'practice', sections: [{ key: TASKS[type].section, items: buildItems(type, n, Date.now()) }], meta: { kind: 'practice', types: [type] } });
export const startMock = (n, length) => start({ title: `Mock Test #${n} (${length === 'quick' ? 'Quick' : 'Full'})`, mode: 'mock', sections: buildMock(n, length), meta: { kind: 'mock', mockNo: n, length } });
export const startSkill = k => start({ title: `${SKILLS[k]}-only test`, mode: 'mock', sections: buildSkillTest(k, Date.now()), meta: { kind: 'skill', skill: k } });
export const startDrill = types => start({ title: 'Weak-spot drill', mode: 'practice', sections: buildDrill(types, Date.now()), meta: { kind: 'drill', types } });

// ---------------- HOME ----------------
export function home() {
  const s = store.load();
  const m = store.meter();
  const hasData = Object.keys(m.skills).length > 0;
  const shown = hasData ? { ...s.baseline, ...m.skills } : s.baseline;
  const prog = superiorProgress(shown);
  const b = band(shown);
  const last = s.attempts[0];
  bg().setProgress(Object.fromEntries(SK.map(k => [k, shown[k] / SUP[k]])));
  const nextMock = Math.max(0, ...Object.keys(s.mocksDone).map(k => +k.split('-')[0])) + 1;
  app().innerHTML = `
  <section class="hero">
    <div>
      <span class="chip">🇦🇺 Australian PR · Superior English = 20 points</span>
      <h1 class="mt">Road to <span class="gradtext">Superior</span><br>L69 · R70 · W85 · S88</h1>
      <p class="lead">Real PTE-style mocks, section practice and instant evaluation — with tricks, templates and a meter that tracks how close you are after every exam.</p>
      <div class="row mt"><a class="btn big" href="#/mock/start/${nextMock}/full">▶ Start Mock #${nextMock}</a><a class="btn ghost big" href="#/practice">Practice a section</a></div>
      <p class="small muted mt">Your best real result: L${s.baseline.L} R${s.baseline.R} W${s.baseline.W} S${s.baseline.S} → <b style="color:var(--amber)">Proficient (10 pts)</b>. Gap: Writing +${Math.max(0, SUP.W - s.baseline.W)}, Speaking +${Math.max(0, SUP.S - s.baseline.S)}.</p>
    </div>
    <div class="card meter reveal">
      <div class="row"><h3 style="margin:0">Superior Meter</h3><span class="spacer"></span>${pointsBadge(b)}</div>
      <p class="small muted">${hasData ? 'Recency-weighted estimate from your last attempts (skills not practised yet use your real PTE baseline).' : 'Showing your real PTE baseline — take a mock or practice to start the meter.'}</p>
      <div class="gauges">${SK.map(k => gauge(k, shown[k], SUP[k])).join('')}</div>
      <div class="row mt"><span class="big gradtext">${Math.round(prog * 100)}%</span><span class="muted">of the way to Superior in all four skills</span></div>
      <div class="progressline"><div style="width:0" id="pl"></div></div>
      <p class="small mt">${SK.filter(k => shown[k] < SUP[k]).map(k => `<span class="chip ${k}">${SKILLS[k]} needs +${SUP[k] - shown[k]}</span>`).join(' ') || '🎉 All four skills at Superior level — book the test when you hit this 2–3 times in a row!'}</p>
    </div>
  </section>
  <h2 class="mt2">What do you want to do?</h2>
  <div class="grid g3">
    ${[['📝', 'Full Mock Test', 'Complete exam, real order & timings, one-play audio. Unlimited mocks.', '#/mock'],
       ['⚡', 'Quick Mock', 'All 22 task types in ~45 minutes.', `#/mock/start/${nextMock}/quick`],
       ['✍️', 'Writing-only Test', 'Essay, SWT, SST, WFD, FIBs — everything that moves Writing (+14 needed).', '#/skill/W'],
       ['🎙️', 'Speaking-only Test', 'RA, RS, DI, RL, ASQ, SGD, RTS (+3 needed).', '#/skill/S'],
       ['🎯', 'Practice by task', 'Any of the 22 question types, as many times as you like.', '#/practice'],
       ['🩺', 'Weak-Spot Drill', 'Auto-picks your 3 lowest-scoring task types.', '#/drill'],
       ['📅', '2-Week Plan', 'Day-by-day plan focused on Writing & Speaking.', '#/plan'],
       ['🧠', 'Tricks & Templates', 'Cheat codes, templates and exam-day secrets.', '#/tricks'],
       ['🔤', 'Trainers', 'Spelling, collocations and template memoriser.', '#/trainers']]
      .map(([i, t, d, h]) => `<a class="card action" href="${h}"><div class="ico">${i}</div><h3>${t}</h3><p class="muted small">${d}</p></a>`).join('')}
  </div>
  ${last ? `<h2 class="mt2">Latest attempt</h2><a class="card action" href="#/results/${last.id}"><div class="row"><b>${esc(last.title)}</b><span class="spacer"></span><span class="muted small">${new Date(last.date).toLocaleString()}</span></div>
    <div class="grid g2 mt"><div>${skillBars(last.skills)}</div><div class="row" style="justify-content:center"><div style="text-align:center"><div class="big gradtext" style="font-family:Outfit;font-size:3rem;font-weight:800">${last.overall}</div><div class="muted small">overall (estimate)</div></div></div></div></a>` : ''}
  <h2 class="mt2">Your real PTE score (baseline)</h2>
  <div class="card"><div class="row">${SK.map(k => `<label>${SKILLS[k]} <input class="field" style="width:80px" type="number" min="10" max="90" data-k="${k}" value="${s.baseline[k]}"></label>`).join('')}<button class="btn sm" id="savebase">Save</button></div>
  <p class="small muted">Update this after each real PTE test. Superior must come from ONE sitting.</p></div>`;
  requestAnimationFrame(() => { $('#pl') && ($('#pl').style.width = Math.round(prog * 100) + '%'); });
  animateGauges();
  $('#savebase').onclick = () => { document.querySelectorAll('[data-k]').forEach(i => s.baseline[i.dataset.k] = Math.max(10, Math.min(90, +i.value || 10))); store.save(); toast('Baseline saved'); home(); };
  document.querySelectorAll('.action').forEach(a => a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(); a.style.setProperty('--mx', (e.clientX - r.left) / r.width * 100 + '%'); a.style.setProperty('--my', (e.clientY - r.top) / r.height * 100 + '%'); }));
}

// ---------------- MOCKS ----------------
export function mocks() {
  const s = store.load();
  const done = s.mocksDone;
  const maxN = Math.max(0, ...Object.keys(done).map(k => +k.split('-')[0]));
  const list = Array.from({ length: Math.max(12, maxN + 6) }, (_, i) => i + 1);
  app().innerHTML = `<h1>Mock Tests <span class="gradtext">∞</span></h1>
  <p class="muted">Every mock number is a different, fixed combination of questions from the bank — so Mock #7 is always the same test and you can retake it. Full mock ≈ 2 hours (like the real exam). Quick mock ≈ 45 minutes.</p>
  <div class="card row"><b>Go to mock #</b><input id="mn" class="field" type="number" min="1" value="${maxN + 1}" style="width:100px">
    <button class="btn" id="gofull">Full mock</button><button class="btn ghost" id="goquick">Quick mock</button></div>
  <div class="grid g4 mt">${list.map(n => {
    const f = done[`${n}-full`], q = done[`${n}-quick`];
    return `<div class="card"><div class="row"><h3 style="margin:0">Mock #${n}</h3><span class="spacer"></span>${f || q ? '<span class="pill-ok">✓</span>' : ''}</div>
      <p class="small muted">${f ? `Full: <a href="#/results/${f.id}">${f.overall}</a> ` : ''}${q ? `Quick: <a href="#/results/${q.id}">${q.overall}</a>` : ''}${!f && !q ? 'Not attempted yet' : ''}</p>
      <div class="row"><a class="btn sm" href="#/mock/start/${n}/full">Full</a><a class="btn sm ghost" href="#/mock/start/${n}/quick">Quick</a></div></div>`;
  }).join('')}</div>
  <h2 class="mt2">Skill-only tests</h2>
  <div class="grid g4">${SK.map(k => `<a class="card action" href="#/skill/${k}"><span class="chip ${k}">${SKILLS[k]}</span><h3 class="mt">${SKILLS[k]} only</h3><p class="small muted">Target ${SUP[k]}</p></a>`).join('')}</div>`;
  $('#gofull').onclick = () => location.hash = `#/mock/start/${Math.max(1, +$('#mn').value || 1)}/full`;
  $('#goquick').onclick = () => location.hash = `#/mock/start/${Math.max(1, +$('#mn').value || 1)}/quick`;
}

// ---------------- PRACTICE ----------------
export function practice() {
  const st = store.typeStats();
  const sec = k => ORDER.filter(t => TASKS[t].section === k);
  app().innerHTML = `<h1>Practice by task type</h1>
  <p class="muted">Pick any question type and how many questions. Each practice set ends with <b>Evaluate</b> and <b>Summarise</b>. Practice mode lets you replay audio and skip preparation time.</p>
  ${['SW', 'R', 'L'].map(k => `<h2 class="mt2">${SECTION_NAMES[k]}</h2><div class="grid g3">${sec(k).map(t => `
    <div class="card"><div class="row"><b>${TASKS[t].name}</b></div><div class="mt" style="margin-top:6px">${chips(t)}
      ${st[t] ? `<span class="chip">avg ${pct(st[t].avg)}</span>` : ''}</div>
      <p class="small muted">${esc(TIPS[t].strategy)}</p>
      <div class="row">${[1, 3, 5, 10].map(n => `<a class="btn sm ${n === 3 ? '' : 'ghost'}" href="#/go/${t}/${n}">${n}</a>`).join('')}<a class="small" href="#/tricks/${t}">tricks →</a></div></div>`).join('')}</div>`).join('')}`;
}

// ---------------- DRILL ----------------
export function drill() {
  const st = store.typeStats();
  const ranked = ORDER.filter(t => st[t]).map(t => ({ t, avg: st[t].avg, w: Object.entries(TASKS[t].skills).reduce((a, [k, v]) => a + v * (k === 'W' ? 1.6 : k === 'S' ? 1.2 : 1), 0) }))
    .sort((a, b) => (1 - b.avg) * b.w - (1 - a.avg) * a.w);
  const weakest = ranked.slice(0, 3).map(x => x.t);
  const fallback = ['WFD', 'WE', 'RS'];
  const pick = weakest.length ? weakest : fallback;
  app().innerHTML = `<h1>Weak-Spot Drill 🩺</h1>
  <p class="muted">Ranks task types by (how badly you score) × (how much they move Writing and Speaking — your gap skills).</p>
  <div class="card"><h3>Next drill: ${pick.map(t => TASKS[t].name).join(' · ')}</h3>
    <p class="small muted">${weakest.length ? '3 questions of each.' : 'No history yet — starting with the three highest-impact tasks for your Writing & Speaking gap.'}</p>
    <button class="btn big" id="go">Start drill</button></div>
  ${ranked.length ? `<div class="card mt"><table class="t"><tr><th>Task</th><th>Skills</th><th>Your average</th></tr>${ranked.map(x => `<tr><td>${TASKS[x.t].name}</td><td>${chips(x.t)}</td><td class="${x.avg >= .8 ? 'pill-ok' : x.avg >= .5 ? 'pill-mid' : 'pill-bad'}">${pct(x.avg)}</td></tr>`).join('')}</table></div>` : ''}`;
  $('#go').onclick = () => startDrill(pick);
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
function promptOf(r) {
  const it = r.item;
  return it.prompt || it.title || it.q || (it.text && it.text.slice(0, 90) + '…') || '';
}

export function results(id) {
  const a = store.getAttempt(id);
  if (!a) { app().innerHTML = '<div class="card">Attempt not found. <a href="#/history">History</a></div>'; return; }
  const b = band({ L: 0, R: 0, W: 0, S: 0, ...a.skills });
  const audio = AUDIO[a.id] || [];
  app().innerHTML = `<div class="row"><h1 style="margin:0">${esc(a.title)}</h1><span class="spacer"></span><span class="muted">${new Date(a.date).toLocaleString()}</span></div>
  <p class="muted">${a.results.length} answers submitted${a.partial ? ' (finished early)' : ''}.</p>
  <div class="row"><button class="btn big" id="eval">🔍 Evaluate</button><button class="btn ghost big" id="summ" ${a.evaluated ? '' : 'disabled'}>🧾 Summarise — what went wrong & how to fix it</button></div>
  <div id="evalout"></div><div id="summout"></div>`;
  const showEval = () => {
    a.evaluated = true; store.updateAttempt(a); bg().pulse();
    $('#summ').disabled = false;
    const touched = SK.filter(k => a.skills[k] != null);
    const full = touched.length === 4;
    const byType = {};
    a.results.forEach(r => { byType[r.type] ??= { n: 0, raw: 0, max: 0, sum: 0 }; const t = byType[r.type]; t.n++; t.raw += r.raw; t.max += r.max; t.sum += r.ratio; });
    $('#evalout').innerHTML = `<div class="grid g2 mt reveal">
      <div class="card"><h3>Estimated scores</h3>${skillBars(a.skills)}
        ${full ? `<div class="row mt">${pointsBadge(b)}<span class="spacer"></span><span>Overall <b style="font-size:1.6rem;font-family:Outfit">${a.overall}</b></span></div>` : `<p class="small muted mt">This set touches ${touched.map(k => SKILLS[k]).join(', ')} only. Its scores feed your home-page meter.</p>`}
        <p class="small muted">Objective tasks are marked exactly. Speaking & writing are estimated with PTE-style rubrics${a.results.some(r => r.estimated) ? ' (approximate)' : ''}.</p></div>
      <div class="card"><h3>By task type</h3><table class="t"><tr><th>Task</th><th>Score</th><th></th></tr>
        ${Object.entries(byType).map(([t, v]) => `<tr><td>${TASKS[t].name} <span class="muted small">×${v.n}</span></td><td>${v.raw}/${v.max}</td><td class="${v.sum / v.n >= .8 ? 'pill-ok' : v.sum / v.n >= .5 ? 'pill-mid' : 'pill-bad'}">${pct(v.sum / v.n)}</td></tr>`).join('')}</table></div></div>
    <h2 class="mt2">Question by question</h2>
    ${a.results.map((r, i) => {
      return `<details class="card item-card ${cls(r.ratio)} mt reveal" style="animation-delay:${Math.min(i, 15) * 40}ms">
      <summary class="row"><b>Q${i + 1}. ${TASKS[r.type].name}</b> ${chips(r.type)}<span class="muted small" style="max-width:420px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(promptOf(r))}</span><span class="spacer"></span><b>${r.raw}/${r.max}</b> <span class="${cls(r.ratio) === 'good' ? 'pill-ok' : cls(r.ratio) === 'mid' ? 'pill-mid' : 'pill-bad'}">${pct(r.ratio)}</span></summary>
      <div class="grid g2 mt">
        <div><div class="small muted">Your answer</div><div class="answerbox">${esc(responseText(r))}</div>${audio[i] ? `<audio controls src="${audio[i]}" style="width:100%;margin-top:6px"></audio>` : ''}</div>
        <div><div class="small muted">${TASKS[r.type].kind === 'speak' || TASKS[r.type].kind === 'write' ? 'Model / expected answer' : 'Correct answer'}</div><div class="answerbox">${esc(r.answer || '')}</div></div>
      </div>
      ${Object.keys(r.traits || {}).length ? `<div class="traits mt">${Object.entries(r.traits).map(([k, v]) => `<span>${k}: <b>${v}</b></span>`).join('')}</div>` : ''}
      ${r.issues?.length ? `<div class="mt"><b>What went wrong</b><ul class="issues">${r.issues.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '<p class="pill-ok mt">✓ Perfect — nothing to fix.</p>'}
      <p class="small"><b>Trick:</b> ${esc(TIPS[r.type].tricks?.[0] || TIPS[r.type].strategy)}</p>
      </details>`; }).join('')}`;
  };
  const showSumm = () => {
    const sum = summarise(a.results, a.skills);
    const gapLines = sum.gaps.filter(g => g.gap > 0);
    $('#summout').innerHTML = `<div class="card mt2 reveal"><h2>🧾 Summary</h2>
      ${gapLines.length ? `<p>To reach <b>Superior</b> from this attempt you need: ${gapLines.map(g => `<span class="chip ${g.k}">${g.name} +${g.gap}</span>`).join(' ')}</p>
        <ul>${gapLines.map(g => `<li><b>${g.name}:</b> ${SKILL_ADVICE[g.k]}</li>`).join('')}</ul>` : '<p class="pill-ok">🎉 Every skill touched by this attempt is at Superior level. Keep it consistent!</p>'}
    </div>
    <h2 class="mt2">Fix these first (highest impact)</h2>
    ${sum.types.slice(0, 6).map((t, i) => { const tip = TIPS[t.type]; return `<div class="card mt reveal" style="animation-delay:${i * 90}ms">
      <div class="row"><h3 style="margin:0">${i + 1}. ${TASKS[t.type].name}</h3>${chips(t.type)}<span class="spacer"></span><span class="${t.avg >= .8 ? 'pill-ok' : t.avg >= .5 ? 'pill-mid' : 'pill-bad'}">${pct(t.avg)}</span></div>
      <div class="grid g2 mt"><div>
        <h4>❌ What went wrong</h4><ul class="issues">${t.top.length ? t.top.map(x => `<li>${esc(x.text)}${x.count > 1 ? ` <span class="muted">(×${x.count})</span>` : ''}</li>`).join('') : '<li>Nothing major — keep practising for consistency.</li>'}</ul>
        <h4>📈 How to improve</h4><p>${esc(tip.strategy)}</p>
        ${tip.learn?.length ? `<h4>📚 How to learn it</h4><ul>${tip.learn.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      </div><div>
        <h4>🧠 Tricks / cheat codes</h4><ul>${tip.tricks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        ${tip.template ? `<h4>📋 Template</h4><div class="template">${esc(tip.template)}</div><button class="btn sm ghost mt" data-copy="${t.type}">Copy template</button>` : ''}
      </div></div>
      <div class="row mt"><a class="btn sm" href="#/go/${t.type}/5">Practise ${TASKS[t.type].name} now ×5</a><a class="btn sm ghost" href="#/tricks/${t.type}">All tips</a></div></div>`; }).join('')}`;
    document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { navigator.clipboard?.writeText(TIPS[b.dataset.copy].template); toast('Template copied'); });
    $('#summout').scrollIntoView({ behavior: 'smooth' });
  };
  $('#eval').onclick = () => { showEval(); $('#evalout').scrollIntoView({ behavior: 'smooth' }); };
  $('#summ').onclick = showSumm;
  if (a.evaluated) showEval();
}

// ---------------- PLAN ----------------
const PLAN = [
  ['Diagnose', [['Quick Mock to find your baseline', '#/mock/start/1/quick'], ['Read the Essay template 3 times', '#/tricks/WE'], ['Write From Dictation ×10', '#/go/WFD/10']]],
  ['Writing engine', [['Memorise essay template (trainer)', '#/trainers/template'], ['Write Essay ×1 (timed)', '#/go/WE/1'], ['WFD ×10', '#/go/WFD/10'], ['Spelling trainer 15 words', '#/trainers/spelling']]],
  ['Speaking fluency', [['Read Aloud ×5', '#/go/RA/5'], ['Repeat Sentence ×10', '#/go/RS/10'], ['Describe Image ×3 with template', '#/go/DI/3']]],
  ['Reading-Writing link', [['Summarize Written Text ×3', '#/go/SWT/3'], ['R&W Fill in the Blanks ×10', '#/go/RWFIB/10'], ['Collocation trainer 20', '#/trainers/collocations'], ['WFD ×10', '#/go/WFD/10']]],
  ['Long speaking', [['Re-tell Lecture ×3', '#/go/RL/3'], ['Summarize Group Discussion ×2', '#/go/SGD/2'], ['Respond to a Situation ×3', '#/go/RTS/3'], ['Repeat Sentence ×10', '#/go/RS/10']]],
  ['Listening → Writing', [['Write Essay ×1', '#/go/WE/1'], ['Summarize Spoken Text ×2', '#/go/SST/2'], ['Listening FIB ×3', '#/go/LFIB/3'], ['WFD ×10', '#/go/WFD/10']]],
  ['Full mock #1', [['Full Mock (2 hours)', '#/mock/start/2/full'], ['Evaluate → Summarise → fix the top 3', '#/history']]],
  ['Writing-only test', [['Writing-only skill test', '#/skill/W'], ['Rewrite your weakest essay with the template', '#/go/WE/1']]],
  ['Speaking-only test', [['Speaking-only skill test', '#/skill/S'], ['Shadow 10 minutes of news (outside the app)', '#/tricks/RA']]],
  ['Weak-spot day', [['Weak-Spot Drill', '#/drill'], ['WFD ×10', '#/go/WFD/10'], ['Spelling trainer', '#/trainers/spelling']]],
  ['Essay sprint', [['Write Essay ×2 (different prompts)', '#/go/WE/2'], ['SWT ×3', '#/go/SWT/3']]],
  ['Speaking polish', [['Describe Image ×5', '#/go/DI/5'], ['Re-tell Lecture ×3', '#/go/RL/3'], ['Repeat Sentence ×10', '#/go/RS/10']]],
  ['Full mock #2', [['Full Mock (2 hours)', '#/mock/start/3/full'], ['Summarise + fix', '#/history']]],
  ['Taper & exam-day', [['Quick mock (light)', '#/mock/start/4/quick'], ['Review all templates', '#/tricks'], ['Read exam-day checklist', '#/tricks/day'], ['Sleep 8 hours', '#/plan']]],
];
export function plan() {
  const s = store.load();
  const doneDay = d => PLAN[d][1].every((_, j) => s.plan[`${d}-${j}`]);
  const total = PLAN.reduce((a, p) => a + p[1].length, 0), done = Object.values(s.plan).filter(Boolean).length;
  app().innerHTML = `<h1>2-Week Plan 📅</h1>
  <p class="muted">Built around your gap: <b>Writing +14</b> and <b>Speaking +3</b>, while keeping Reading ≥70 and Listening ≥69. ~90 minutes a day. Book the real test only when mocks show W85+ and S88+ two or three times in a row.</p>
  <div class="card"><div class="row"><b>${done}/${total} tasks done</b><span class="spacer"></span><button class="btn sm ghost" id="reset">Reset plan</button></div><div class="progressline mt"><div style="width:${done / total * 100}%"></div></div></div>
  <div class="grid g2 mt">${PLAN.map(([title, tasks], d) => `<div class="card day ${doneDay(d) ? 'done' : ''}"><div class="num">D${d + 1}</div><div style="flex:1">
    <h3>${title}</h3>${tasks.map(([t, h], j) => `<label class="check"><input type="checkbox" data-k="${d}-${j}" ${s.plan[`${d}-${j}`] ? 'checked' : ''}><span>${esc(t)} <a href="${h}" class="small">open →</a></span></label>`).join('')}</div></div>`).join('')}</div>`;
  document.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { s.plan[c.dataset.k] = c.checked; store.save(); plan(); });
  $('#reset').onclick = () => { if (confirm('Clear all plan checkboxes?')) { s.plan = {}; store.save(); plan(); } };
}

// ---------------- TRICKS ----------------
export function tricks(focus) {
  app().innerHTML = `<h1>Tricks, Templates &amp; Cheat Codes 🧠</h1>
  <div class="card"><h3>Where your Writing & Speaking points really come from</h3>
  <p>PTE scores are <b>integrated</b>: one task feeds several skills. For your gap, these move the needle most:</p>
  <div class="grid g2"><div><b class="gradtext">Writing (need 85)</b><ol><li><b>Write From Dictation</b> — every correct word counts for Listening <i>and</i> Writing. Perfect spelling = fast points.</li><li><b>Write Essay</b> — template + 4 paragraphs + zero grammar/spelling errors.</li><li><b>Summarize Written Text</b> & <b>Summarize Spoken Text</b> — form rules first (1 sentence / 50–70 words).</li><li><b>R&amp;W Fill in the Blanks</b> & <b>Listening FIB</b> — collocations + exact spelling.</li></ol></div>
  <div><b class="gradtext">Speaking (need 88)</b><ol><li><b>Read Aloud</b> & <b>Repeat Sentence</b> — fluency: start instantly, never stop, never self-correct.</li><li><b>Describe Image</b> & <b>Re-tell Lecture</b> — template + keywords, 35–38 seconds of continuous speech.</li><li><b>SGD / RTS</b> — cover every speaker / every point, polite tone.</li></ol></div></div>
  <p class="small muted">Golden rule for 88+ speaking: oral fluency beats content. A smooth answer with a few missed words scores higher than a perfect answer with hesitations.</p></div>
  <div class="card mt" id="tip-day"><h3>✅ Exam-day checklist</h3><ul>
    <li>Arrive 30 minutes early at Pearson Parramatta with your passport (name must match the booking exactly).</li>
    <li>Test the mic in Personal Introduction: mic 2 fingers from mouth, slightly to the side (no breathing noise).</li>
    <li>Ignore other candidates talking — start speaking at normal volume immediately after the tone.</li>
    <li>Use the erasable noteboard for RL/SGD/SST keywords; ask for a new one between parts.</li>
    <li>Time plan: Essay 20 min (17 write + 3 check), SWT ≤ 7 min, Reading ~30 min total (spend most on FIBs), Listening: save energy for WFD at the very end.</li>
    <li>Don't panic about one bad item — each item is a small part of the total.</li>
    <li>Results usually arrive within 48 hours. Superior must be in ONE sitting (no combining, no PTE one-skill retake).</li></ul></div>
  <div class="row mt"><input id="tq" class="field" placeholder="Search tips… (e.g. essay, fluency, spelling)" style="flex:1"></div>
  <div id="tiplist"></div>`;
  const render = q => {
    $('#tiplist').innerHTML = ORDER.concat('PI').filter(t => !q || (TASKS[t].name + JSON.stringify(TIPS[t])).toLowerCase().includes(q)).map(t => {
      const tip = TIPS[t];
      return `<div class="card mt" id="tip-${t}"><div class="row"><h3 style="margin:0">${TASKS[t].name}</h3>${chips(t)}<span class="spacer"></span>${t !== 'PI' ? `<a class="btn sm" href="#/go/${t}/3">Practise</a>` : ''}</div>
      <p class="mt">${esc(tip.strategy)}</p><ul>${tip.tricks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${tip.template ? `<div class="template">${esc(tip.template)}</div><button class="btn sm ghost mt" data-copy="${t}">Copy template</button>` : ''}
      ${tip.learn?.length ? `<p class="small muted mt">📚 ${tip.learn.map(esc).join(' · ')}</p>` : ''}</div>`;
    }).join('');
    document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { navigator.clipboard?.writeText(TIPS[b.dataset.copy].template); toast('Template copied'); });
  };
  render('');
  $('#tq').oninput = e => render(e.target.value.toLowerCase().trim());
  if (focus) setTimeout(() => document.getElementById('tip-' + focus)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
}

// ---------------- TRAINERS ----------------
export function trainers(which) {
  app().innerHTML = `<h1>Trainers 🔤</h1>
  <div class="row"><a class="btn ${which === 'spelling' || !which ? '' : 'ghost'}" href="#/trainers/spelling">Spelling (for WFD/LFIB)</a><a class="btn ${which === 'collocations' ? '' : 'ghost'}" href="#/trainers/collocations">Collocations (for RWFIB)</a><a class="btn ${which === 'template' ? '' : 'ghost'}" href="#/trainers/template">Template memoriser</a></div>
  <div id="tr" class="mt"></div>`;
  const box = $('#tr');
  if (!which || which === 'spelling') {
    const r = rng(Date.now()); const list = shuffle(SPELLING_DRILL, r).slice(0, 15); let i = 0, ok = 0;
    const step = () => {
      if (i >= list.length) { box.innerHTML = `<div class="card reveal"><h2>${ok}/${list.length} correct</h2><a class="btn" href="#/trainers/spelling" onclick="setTimeout(()=>location.reload(),10)">Again</a></div>`; return; }
      box.innerHTML = `<div class="card reveal"><p class="muted">Word ${i + 1} of ${list.length} · score ${ok}</p><button class="btn" id="say">🔊 Play word</button>
        <input id="sp" class="field mt" style="width:100%" autocomplete="off" spellcheck="false" placeholder="Type the word and press Enter"><div id="fb" class="mt"></div></div>`;
      const say = () => speak(list[i], { rate: 0.85 }); say(); $('#say').onclick = say;
      const inp = $('#sp'); inp.focus();
      inp.onkeydown = e => { if (e.key !== 'Enter') return;
        const good = inp.value.trim().toLowerCase() === list[i];
        if (good) ok++;
        $('#fb').innerHTML = good ? '<span class="pill-ok">✓ Correct</span>' : `<span class="pill-bad">✗ ${esc(inp.value)}</span> → <b>${list[i]}</b>`;
        inp.disabled = true; i++; setTimeout(step, good ? 700 : 1800); };
    };
    step();
  } else if (which === 'collocations') {
    const r = rng(Date.now()); const list = shuffle(COLLOCATIONS, r).slice(0, 20); let i = 0, ok = 0;
    const step = () => {
      if (i >= list.length) { box.innerHTML = `<div class="card reveal"><h2>${ok}/${list.length} correct</h2><p class="muted">Collocations are the #1 trick for Reading & Writing FIB.</p><a class="btn" href="#/trainers/collocations" onclick="setTimeout(()=>location.reload(),10)">Again</a></div>`; return; }
      const [a, b] = list[i];
      const opts = shuffle([b, ...shuffle(COLLOCATIONS.filter(c => c[1] !== b), r).slice(0, 3).map(c => c[1])], r);
      box.innerHTML = `<div class="card reveal"><p class="muted">${i + 1}/${list.length} · score ${ok}</p><h2>${esc(a)} ______</h2><div class="grid g2 mt">${opts.map(o => `<button class="btn ghost" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-o]').forEach(btn => btn.onclick = () => {
        const good = btn.dataset.o === b; if (good) ok++;
        btn.style.background = good ? 'rgba(52,211,153,.4)' : 'rgba(251,113,133,.4)';
        if (!good) box.querySelector(`[data-o="${CSS.escape(b)}"]`).style.background = 'rgba(52,211,153,.4)';
        i++; setTimeout(step, good ? 600 : 1400);
      });
    };
    step();
  } else {
    const types = Object.keys(TIPS).filter(t => TIPS[t].template);
    box.innerHTML = `<div class="card"><p class="muted">Type the template from memory. The match score shows how well you know it — aim for 90%+ before your exam.</p>
      <select id="tt" class="field">${types.map(t => `<option value="${t}">${TASKS[t].name}</option>`).join('')}</select>
      <button class="btn sm ghost" id="peek">Peek (5s)</button>
      <textarea id="tw" class="field mt" style="width:100%;min-height:220px"></textarea>
      <div class="row mt"><button class="btn" id="chk">Check</button><span id="tres"></span></div><div id="tshow" class="template mt" style="display:none"></div></div>`;
    $('#peek').onclick = () => { const s = $('#tshow'); s.textContent = TIPS[$('#tt').value].template; s.style.display = 'block'; setTimeout(() => s.style.display = 'none', 5000); };
    $('#chk').onclick = () => {
      const ref = words(TIPS[$('#tt').value].template.replace(/\[[^\]]*\]/g, ' ')), got = words($('#tw').value.replace(/\[[^\]]*\]/g, ' '));
      const m = ref.length ? lcsLen(ref, got) / ref.length : 0;
      $('#tres').innerHTML = `<b class="${m >= .9 ? 'pill-ok' : m >= .6 ? 'pill-mid' : 'pill-bad'}">${pct(m)} match</b>`;
      const s = $('#tshow'); s.textContent = TIPS[$('#tt').value].template; s.style.display = 'block';
    };
  }
}

// ---------------- HISTORY ----------------
export function history() {
  const s = store.load(); const atts = s.attempts;
  const pts = [...atts].reverse().slice(-25);
  const W = 760, H = 260, x = i => 40 + i * (W - 60) / Math.max(1, pts.length - 1), y = v => H - 30 - (v - 10) / 80 * (H - 50);
  const line = k => { const p = pts.map((a, i) => a.skills[k] != null ? `${x(i)},${y(a.skills[k])}` : null).filter(Boolean); return p.length ? `<polyline fill="none" stroke="${COLOR[k]}" stroke-width="3" points="${p.join(' ')}"/>${p.map(q => `<circle cx="${q.split(',')[0]}" cy="${q.split(',')[1]}" r="4" fill="${COLOR[k]}"/>`).join('')}` : ''; };
  app().innerHTML = `<h1>History 📈</h1>
  ${atts.length ? `<div class="card"><div class="row">${SK.map(k => `<span class="chip ${k}">${SKILLS[k]} (target ${SUP[k]})</span>`).join(' ')}</div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:10px">
      ${[10, 30, 50, 70, 90].map(v => `<line x1="40" x2="${W - 20}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.08)"/><text x="30" y="${y(v) + 4}" fill="#9aa3c7" font-size="11" text-anchor="end">${v}</text>`).join('')}
      ${SK.map(k => `<line x1="40" x2="${W - 20}" y1="${y(SUP[k])}" y2="${y(SUP[k])}" stroke="${COLOR[k]}" stroke-dasharray="5 5" opacity=".45"/>`).join('')}
      ${SK.map(line).join('')}</svg></div>
  <div class="card mt"><table class="t"><tr><th>Date</th><th>Attempt</th><th>L</th><th>R</th><th>W</th><th>S</th><th>Overall</th></tr>
    ${atts.map(a => `<tr><td class="small">${new Date(a.date).toLocaleDateString()}</td><td><a href="#/results/${a.id}">${esc(a.title)}</a></td>${SK.map(k => `<td class="${a.skills[k] == null ? 'muted' : a.skills[k] >= SUP[k] ? 'pill-ok' : ''}">${a.skills[k] ?? '–'}</td>`).join('')}<td><b>${a.overall}</b></td></tr>`).join('')}</table>
    <button class="btn sm ghost mt" id="clr">Clear history</button></div>` : '<div class="card">No attempts yet. <a href="#/mock">Take a mock</a> or <a href="#/practice">practise a task</a>.</div>'}`;
  $('#clr') && ($('#clr').onclick = () => { if (confirm('Delete all history?')) { store.clearHistory(); history(); } });
}

// ---------------- POINTS CALCULATOR ----------------
export function calculator() {
  const s = store.load();
  app().innerHTML = `<h1>English points calculator 🇦🇺</h1>
  <p class="muted">For PTE Academic tests taken on or after 7 August 2025 (Home Affairs, LIN 25/016). All four scores must be from one sitting.</p>
  <div class="card"><div class="row">${SK.map(k => `<label>${SKILLS[k]} <input class="field" type="number" min="10" max="90" data-k="${k}" value="${s.baseline[k]}" style="width:80px"></label>`).join('')}</div><div id="cres" class="mt"></div></div>
  <div class="card mt"><table class="t"><tr><th>Level</th><th>Points</th><th>Listening</th><th>Reading</th><th>Writing</th><th>Speaking</th></tr>
  ${['superior', 'proficient', 'competent'].map(l => { const t = TARGETS[l]; return `<tr><td>${t.name}</td><td>${t.points}</td>${SK.map(k => `<td>${t[k]}</td>`).join('')}</tr>`; }).join('')}</table>
  <p class="small muted">Tests on/before 6 Aug 2025 used flat 50/65/79 thresholds. Always confirm current rules on immi.homeaffairs.gov.au or with a registered migration agent.</p></div>`;
  const calc = () => {
    const v = {}; document.querySelectorAll('[data-k]').forEach(i => v[i.dataset.k] = +i.value || 0);
    const b = band(v);
    $('#cres').innerHTML = `${pointsBadge(b)}<div class="mt">${skillBars(v)}</div>`;
  };
  document.querySelectorAll('[data-k]').forEach(i => i.oninput = calc); calc();
}
