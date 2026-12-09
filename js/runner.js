// Exam engine: renders each PTE task in a test-centre style frame, runs timers/audio/recording, collects responses.
import { TASKS, SECTION_NAMES, SECTION_TIME } from './tasks.js';
import { speak, speakLines, stopSpeaking, beep, record, canRecognise } from './speech.js';
import { chartSVG } from './chart.js';
import { wordCount } from './scoring.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const INSTR = {
  PI: 'Read the prompt below. In 25 seconds, you must reply in your own words, as naturally and clearly as possible. You have 30 seconds to record your response.',
  RA: 'Look at the text below. In 35 seconds, you must read this text aloud as naturally and clearly as possible. You have 40 seconds to read aloud.',
  RS: 'You will hear a sentence. Please repeat the sentence exactly as you hear it. You will hear the sentence only once.',
  DI: 'Look at the image below. In 25 seconds, please speak into the microphone and describe in detail what the image is showing. You will have 40 seconds to give your response.',
  RL: 'You will hear a lecture. After listening to the lecture, in 10 seconds, please speak into the microphone and retell what you have just heard in your own words. You will have 40 seconds to give your response.',
  ASQ: 'You will hear a question. Please give a simple and short answer. Often just one or a few words is enough.',
  SGD: 'You will hear three people having a discussion. When you hear the beep, summarize the whole discussion. You will have 10 seconds to prepare and 2 minutes to give your response.',
  RTS: 'Listen to and read a description of a situation. You will have 20 seconds to think about your answer. Then you will hear a beep. You will have 40 seconds to answer the question. Please answer as completely as you can.',
  SWT: 'Read the passage below and summarize it using one sentence. Type your response in the box at the bottom of the screen. You have 10 minutes to finish this task. Your response will be judged on the quality of your writing and on how well your response presents the key points in the passage.',
  WE: 'You will have 20 minutes to plan, write and revise an essay about the topic below. Your response will be judged on how well you develop a position, organize your ideas, present supporting details, and control the elements of standard written English. You should write 200-300 words.',
  RWFIB: 'Below is a text with blanks. Click on each blank, a list of choices will appear. Select the appropriate answer choice for each blank.',
  RMCMA: 'Read the text and answer the question by selecting all the correct responses. More than one response is correct.',
  RO: 'The text boxes in the left panel have been placed in a random order. Restore the original order by moving them to the right panel (click a box, then click the arrow).',
  RFIB: 'In the text below some words are missing. Drag words from the box below to the appropriate place in the text (or click a word, then click a gap). To undo an answer choice, click the gap.',
  RMCSA: 'Read the text and answer the multiple-choice question by selecting the correct response. Only one response is correct.',
  SST: 'You will hear a short lecture. Write a summary for a fellow student who was not present at the lecture. The summary should be 50-70 words. You have 10 minutes to finish this task. Your response will be judged on the quality of your writing and on how well your response presents the key points presented in the lecture.',
  LMCMA: 'Listen to the recording and answer the question by selecting all the correct responses. You will need to select more than one response.',
  LFIB: 'You will hear a recording. Type the missing words in each blank.',
  HCS: 'You will hear a recording. Click on the paragraph that best relates to the recording.',
  LMCSA: 'Listen to the recording and answer the single-choice question by selecting the correct response. Only one response is correct.',
  SMW: 'You will hear a recording about a topic. At the end of the recording the last word or group of words has been replaced by a beep. Select the correct option to complete the recording.',
  HIW: 'You will hear a recording. Below is a transcription of the recording. Some words in the transcription differ from what the speaker said. Please click on the words that are different.',
  WFD: 'You will hear a sentence. Type the sentence in the box below exactly as you hear it. Write as much of the sentence as you can. You will hear the sentence only once.',
};

export function runExam({ title, mode = 'practice', sections, onFinish, hint }) {
  const strict = mode === 'mock';
  document.body.classList.add('exam');
  window.scrollTo(0, 0);
  const app = document.getElementById('app');
  const flat = [];
  sections.forEach(s => s.items.forEach(it => flat.push({ ...it, section: s.key, label: s.label })));
  const secName = f => f.label || SECTION_NAMES[f.section] || '';
  const responses = flat.map(() => null);
  const audios = {};
  let aborted = false;
  let idx = -1, ctx = null, clockTimer = null, sectionEnd = null, curSection = null, introShown = new Set();
  const scored = flat.filter(f => !TASKS[f.type].unscored).length;

  app.innerHTML = `<div class="pte">
    <div class="pte-top"><span class="logo">PTE <b>Academic</b></span><span class="grow"></span><span id="ptitle">${esc(title)}</span><span class="clock" id="clock">--:--</span></div>
    <div class="pte-sub"><span id="psec"></span><span id="pcount"></span></div>
    <div class="pte-body" id="pbody"></div>
    <div class="pte-foot"><button class="pte-btn grey" id="quit">Exit</button><span style="flex:1"></span>
      ${canRecognise ? '' : '<span style="font-size:12px;color:#b26a00">Speech recognition needs Google Chrome/Edge — speaking will use typed transcripts.</span>'}
      <button class="pte-btn outline" id="submitnow">Submit</button><button class="pte-btn" id="next">Next</button></div></div>`;
  const body = app.querySelector('#pbody'), clockEl = app.querySelector('#clock');
  app.querySelector('#next').onclick = () => advance();
  // Submit is always available: it scores only the questions reached so far.
  app.querySelector('#submitnow').onclick = async () => {
    const last = idx === flat.length - 1;
    const done = flat.slice(0, idx + 1).filter(f => !TASKS[f.type].unscored).length;
    if (!last && !confirm(`Submit ${done} question${done === 1 ? '' : 's'} now and see your results? The rest will be skipped.`)) return;
    await collectCurrent(); finish(!last, idx);
  };
  app.querySelector('#quit').onclick = () => { if (confirm('Leave this test without saving?')) { handle.abort(); location.hash = '#/'; } };

  function setClock(sec, onEnd) {
    clearInterval(clockTimer);
    const end = Date.now() + sec * 1000;
    const tick = () => {
      const left = Math.max(0, (end - Date.now()) / 1000);
      const secLeft = sectionEnd ? Math.max(0, (sectionEnd - Date.now()) / 1000) : null;
      const show = secLeft != null && secLeft < left ? secLeft : left;
      clockEl.textContent = fmt(show); clockEl.classList.toggle('warn', show < 60);
      if (left <= 0) { clearInterval(clockTimer); onEnd?.(); }
      if (secLeft != null && secLeft <= 0) { clearInterval(clockTimer); sectionTimeout(); }
    };
    tick(); clockTimer = setInterval(tick, 500);
  }
  function sectionClockOnly() {
    clearInterval(clockTimer);
    if (!sectionEnd) { clockEl.textContent = '--:--'; clockEl.classList.remove('warn'); return; }
    setClock(99999);
  }
  async function sectionTimeout() {
    await collectCurrent();
    const sec = flat[idx].section;
    while (idx + 1 < flat.length && flat[idx + 1].section === sec) { idx++; responses[idx] = responses[idx] || {}; }
    sectionEnd = null; ctx = null; show(idx + 1);
  }

  async function collectCurrent() {
    if (!ctx || idx < 0) return;
    const c = ctx; ctx = null; c.dead = true;
    stopSpeaking();
    try { responses[idx] = (await c.collect?.()) || {}; } catch (e) { console.error(e); responses[idx] = {}; }
    if (responses[idx]?.audioUrl) audios[idx] = responses[idx].audioUrl;
  }

  async function advance() {
    const btn = app.querySelector('#next'); btn.disabled = true;
    await collectCurrent();
    btn.disabled = false;
    show(idx + 1);
  }

  function finish(partial = false, upto = flat.length - 1) {
    if (aborted) return;
    const out = flat.slice(0, upto + 1).map((f, i) => ({ type: f.type, item: f.item, response: responses[i] || {}, audioUrl: audios[i] })).filter(x => !TASKS[x.type].unscored);
    if (!out.length) { alert('Answer at least one question before submitting.'); return; }
    aborted = true; window.__exam = null;
    clearInterval(clockTimer); stopSpeaking();
    document.body.classList.remove('exam');
    onFinish(out, partial);
  }

  function show(i) {
    if (aborted) return;
    if (i >= flat.length) return finish();
    const f = flat[i];
    // Section intro (mock/skill tests) the first time we enter a section.
    if (f.section !== curSection && !introShown.has(f.section) && sections.length > 1) {
      introShown.add(f.section); curSection = f.section; sectionEnd = null;
      clearInterval(clockTimer); clockEl.textContent = '--:--';
      app.querySelector('#psec').textContent = SECTION_NAMES[f.section];
      body.innerHTML = `<div class="section-intro"><h2>${SECTION_NAMES[f.section]}</h2>
        <p>${f.section === 'SW' ? 'You will be tested on speaking and writing. Use a headset with a microphone. Speak as soon as you hear the tone.' : f.section === 'R' ? `Reading tasks. ${strict ? 'You have about 30 minutes for this part.' : ''}` : `Listening tasks. Each recording plays ${strict ? 'only once' : 'automatically (you may replay in practice)'}.`}</p>
        <button class="pte-btn" id="begin">Begin ${f.section === 'SW' ? 'Part 1' : f.section === 'R' ? 'Part 2' : 'Part 3'}</button></div>`;
      body.querySelector('#begin').onclick = () => { idx = i - 1; show(i); };
      idx = i - 1; ctx = null; return;
    }
    if (f.section !== curSection) sectionEnd = null;
    idx = i; curSection = f.section;
    const num = flat.slice(0, i + 1).filter(x => !TASKS[x.type].unscored).length;
    app.querySelector('#psec').textContent = `${secName(f)} · ${TASKS[f.type].name}`;
    const nb = app.querySelector('#next'), sb = app.querySelector('#submitnow'); const last = i === flat.length - 1;
    nb.style.display = last ? 'none' : '';               // last (or only) question: Submit only, no Next
    sb.classList.toggle('submit', last); sb.classList.toggle('outline', !last);
    app.querySelector('#pcount').textContent = TASKS[f.type].unscored ? 'Not scored' : `${num} of ${scored}`;
    if (strict && !sectionEnd && SECTION_TIME[f.section] && !(f.section === 'L' && f.type === 'SST')) sectionEnd = Date.now() + SECTION_TIME[f.section] * 1000;
    if (f.section === 'SW') sectionEnd = null;
    const coach = !strict && hint ? hint(f.type) : '';
    body.innerHTML = `${coach}<div class="instr">${INSTR[f.type]}</div><div id="task"></div>`;
    ctx = { dead: false, strict, type: f.type, item: f.item, el: body.querySelector('#task'), setClock, sectionClockOnly, next: advance };
    sectionClockOnly();
    (RENDER[f.type] || renderSpeak)(ctx);
  }

  show(0);
  const handle = { abort: () => { aborted = true; if (ctx) ctx.dead = true; ctx?.collect?.(); clearInterval(clockTimer); stopSpeaking(); document.body.classList.remove('exam'); } };
  window.__exam = handle;
  return handle;
}

// ---------------- shared widgets ----------------
function statusBox(label) {
  const d = document.createElement('div'); d.className = 'status-box';
  d.innerHTML = `<div class="lbl">${label}</div><div class="st">Status: Waiting…</div><div class="pbar"><div></div></div><div class="ctrl" style="margin-top:8px"></div>`;
  return { el: d, set: (t, p, rec) => { d.querySelector('.st').textContent = t; if (p != null) d.querySelector('.pbar > div').style.width = Math.round(p * 100) + '%'; d.querySelector('.pbar').classList.toggle('rec', !!rec); }, ctrl: d.querySelector('.ctrl') };
}

async function countdown(ctx, sec, onTick) {
  ctx.skip = false;
  for (let t = sec; t > 0; t -= 0.25) { if (ctx.dead || ctx.skip) return; onTick?.(t); await sleep(250); }
}

// Plays text (or dialogue lines) once in mocks; in practice a Replay button appears afterwards.
async function playAudio(ctx, box, { text, lines, delay = 3 }) {
  box.ctrl.innerHTML = '';
  await countdown(ctx, delay, t => box.set(`Beginning in ${Math.ceil(t)} seconds`, 0));
  if (ctx.dead) return;
  box.set('Playing', 0);
  if (lines) await speakLines(lines, { onProgress: p => box.set('Playing', p) });
  else await speak(text, { onProgress: p => box.set('Playing', p) });
  if (ctx.dead) return;
  box.set('Completed', 1);
  if (!ctx.strict) {
    const b = document.createElement('button'); b.className = 'pte-btn grey'; b.textContent = '↻ Replay (practice only)';
    b.onclick = () => { b.remove(); playAudio(ctx, box, { text, lines, delay: 0 }); };
    box.ctrl.appendChild(b);
  }
}

// ---------------- speaking ----------------
function renderSpeak(ctx) {
  const { type, item, el } = ctx; const t = TASKS[type];
  let content = '';
  if (type === 'RA' || type === 'PI') content = `<div class="readtext">${esc(item.text)}</div>`;
  if (type === 'DI') content = `<div class="chart-wrap">${chartSVG(item.chart)}</div>`;
  if (type === 'RTS') content = `<div class="readtext">${esc(item.text)}</div>`;
  if (type === 'SGD') content = `<p style="text-align:center;color:#666">🎧 Discussion: <b>${esc(item.title)}</b></p>`;
  if (type === 'RL') content = `<p style="text-align:center;color:#666">🎓 Lecture: <b>${esc(item.title)}</b></p>`;
  el.innerHTML = content;
  const audioBox = ['RS', 'RL', 'ASQ', 'SGD', 'RTS'].includes(type) ? statusBox('Audio') : null;
  const recBox = statusBox('Recorded Answer');
  if (audioBox) el.appendChild(audioBox.el);
  el.appendChild(recBox.el);
  const typedArea = document.createElement('div'); el.appendChild(typedArea);
  let recorder = null, result = null;

  (async () => {
    if (audioBox) {
      const audio = type === 'ASQ' ? item.q : type === 'RTS' ? item.text : item.audio || item.text;
      const save = ctx.strict; ctx.strict = true; // never offer replay before answering a speaking item
      await playAudio(ctx, audioBox, type === 'SGD' ? { lines: item.lines, delay: 3 } : { text: audio, delay: type === 'RS' || type === 'ASQ' ? 1 : 3 });
      ctx.strict = save;
    }
    if (ctx.dead) return;
    if (t.prep) {
      if (!ctx.strict) { const b = document.createElement('button'); b.className = 'pte-btn grey'; b.textContent = 'Skip preparation'; b.onclick = () => { ctx.skip = true; b.remove(); }; recBox.ctrl.appendChild(b); }
      await countdown(ctx, t.prep, s => recBox.set(`Beginning in ${Math.ceil(s)} seconds`, 0));
      recBox.ctrl.innerHTML = '';
    }
    if (ctx.dead) return;
    await beep();
    if (ctx.dead) return;
    recBox.set('Recording…', 0, true);
    const stopBtn = document.createElement('button'); stopBtn.className = 'pte-btn grey'; stopBtn.textContent = '■ Stop recording';
    recBox.ctrl.appendChild(stopBtn);
    recorder = await record(t.time, { closeOnSilence: ctx.strict, onTick: p => recBox.set(`Recording… ${Math.round((1 - p) * t.time)}s left`, p, true) });
    stopBtn.onclick = () => recorder.stop();
    result = await recorder.done;
    recBox.ctrl.innerHTML = '';
    recBox.set(result.closed?.startsWith('silence') ? 'Completed (microphone closed after silence)' : 'Completed', 1);
    if (result.audioUrl) recBox.ctrl.innerHTML = `<audio controls src="${result.audioUrl}" style="width:100%"></audio>`;
    if (!canRecognise || (!result.transcript && !ctx.dead)) {
      typedArea.innerHTML = `<div class="note">${canRecognise ? 'No speech was transcribed.' : 'Your browser cannot transcribe speech (use Chrome or Edge for automatic speaking scores).'} Type exactly what you said so it can be evaluated (fluency/pronunciation will be estimated):</div><textarea class="short" id="typed"></textarea>`;
    }
  })();

  ctx.collect = async () => {
    if (recorder && !result) { recorder.stop(); result = await recorder.done; }
    const typed = typedArea.querySelector('#typed')?.value?.trim();
    const r = result || { transcript: '', confidences: [] };
    if (typed) return { ...r, transcript: typed, typed: true, confidences: [] };
    return r;
  };
}

// ---------------- writing ----------------
function writingBox(ctx, minutes, cls = '') {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<textarea class="${cls}" spellcheck="false" autocomplete="off"></textarea><div class="wc">Total Word Count: <b>0</b></div>`;
  const ta = wrap.querySelector('textarea');
  ta.addEventListener('input', () => wrap.querySelector('b').textContent = wordCount(ta.value));
  ta.addEventListener('paste', e => { if (ctx.strict) e.preventDefault(); });
  ctx.collect = () => ({ text: ta.value });
  return { wrap, ta, start: () => ctx.setClock(minutes * 60, () => ctx.next()) };
}

const RENDER = {
  SWT(ctx) {
    ctx.el.innerHTML = `<div class="readtext">${esc(ctx.item.text)}</div><div style="margin-top:14px"></div>`;
    const w = writingBox(ctx, 10, 'short'); ctx.el.appendChild(w.wrap); w.start();
  },
  WE(ctx) {
    ctx.el.innerHTML = `<div class="readtext"><b>${esc(ctx.item.prompt)}</b></div><div style="margin-top:14px"></div>`;
    const w = writingBox(ctx, 20); ctx.el.appendChild(w.wrap); w.start();
    w.wrap.insertAdjacentHTML('beforeend', '<div class="note">Tip: leave a blank line between paragraphs. Spell-check is OFF, just like the real test.</div>');
  },
  SST(ctx) {
    const box = statusBox('Audio'); ctx.el.appendChild(box.el);
    const w = writingBox(ctx, 10, 'short'); ctx.el.appendChild(w.wrap); w.ta.disabled = true;
    playAudio(ctx, box, { text: ctx.item.audio, delay: 7 }).then(() => { w.ta.disabled = false; w.ta.focus(); });
    w.start();
  },

  RWFIB(ctx) {
    const { segments, blanks } = ctx.item;
    ctx.el.innerHTML = `<div class="readtext">${segments.map((s, i) => esc(s) + (i < blanks.length ? `<select data-i="${i}"><option value=""></option>${blanks[i].options.map(o => `<option>${esc(o)}</option>`).join('')}</select>` : '')).join('')}</div>`;
    ctx.collect = () => ({ answers: [...ctx.el.querySelectorAll('select')].map(s => s.value) });
  },
  RFIB(ctx) {
    const { segments, blanks, pool } = ctx.item;
    ctx.el.innerHTML = `<div class="readtext">${segments.map((s, i) => esc(s) + (i < blanks.length ? `<span class="dropzone" data-i="${i}"></span>` : '')).join('')}</div><div class="pool">${pool.map(w => `<span class="word" draggable="true">${esc(w)}</span>`).join('')}</div>`;
    const poolEl = ctx.el.querySelector('.pool'); let sel = null;
    const place = (zone, word) => {
      if (zone.dataset.w) poolEl.insertAdjacentHTML('beforeend', `<span class="word" draggable="true">${esc(zone.dataset.w)}</span>`);
      zone.dataset.w = word.textContent; zone.textContent = word.textContent; zone.classList.add('filled'); word.remove(); bind();
    };
    function bind() {
      poolEl.querySelectorAll('.word').forEach(w => {
        w.onclick = () => { poolEl.querySelectorAll('.word').forEach(x => x.classList.remove('sel')); sel = w; w.classList.add('sel'); };
        w.ondragstart = e => { sel = w; e.dataTransfer.setData('text', w.textContent); };
      });
    }
    ctx.el.querySelectorAll('.dropzone').forEach(z => {
      z.ondragover = e => e.preventDefault();
      z.ondrop = e => { e.preventDefault(); if (sel) place(z, sel); sel = null; };
      z.onclick = () => {
        if (sel) { place(z, sel); sel = null; return; }
        if (z.dataset.w) { poolEl.insertAdjacentHTML('beforeend', `<span class="word" draggable="true">${esc(z.dataset.w)}</span>`); delete z.dataset.w; z.textContent = ''; z.classList.remove('filled'); bind(); }
      };
    });
    bind();
    ctx.collect = () => ({ answers: [...ctx.el.querySelectorAll('.dropzone')].map(z => z.dataset.w || '') });
  },
  RMCSA(ctx) { choice(ctx, false, `<div class="readtext">${esc(ctx.item.text)}</div>`); },
  RMCMA(ctx) { choice(ctx, true, `<div class="readtext">${esc(ctx.item.text)}</div>`); },
  RO(ctx) {
    const { sentences, shuffled } = ctx.item;
    const letters = 'ABCDEF';
    ctx.el.innerHTML = `<div class="ro"><div class="panel" id="src"><h5>Source</h5></div><div class="panel" id="dst"><h5>Target</h5></div></div>`;
    const src = ctx.el.querySelector('#src'), dst = ctx.el.querySelector('#dst');
    shuffled.forEach((orig, k) => src.insertAdjacentHTML('beforeend', `<div class="para" data-o="${orig}"><b>${letters[k]}</b><span style="flex:1">${esc(sentences[orig])}</span><span class="tools"></span></div>`));
    const refresh = () => {
      src.querySelectorAll('.para .tools').forEach(t => t.innerHTML = '');
      dst.querySelectorAll('.para .tools').forEach(t => t.innerHTML = '<button data-a="up">▲</button><button data-a="down">▼</button>');
    };
    ctx.el.addEventListener('click', e => {
      const btn = e.target.closest('button[data-a]');
      const p = e.target.closest('.para'); if (!p) return;
      if (btn) { e.stopPropagation(); if (btn.dataset.a === 'up' && p.previousElementSibling?.classList.contains('para')) p.parentNode.insertBefore(p, p.previousElementSibling); if (btn.dataset.a === 'down' && p.nextElementSibling) p.parentNode.insertBefore(p.nextElementSibling, p); return; }
      (p.parentNode === src ? dst : src).appendChild(p); refresh();
    });
    ctx.el.querySelectorAll('.para').forEach(p => { p.draggable = true; p.ondragstart = e => { e.dataTransfer.setData('text', p.dataset.o); window.__drag = p; }; });
    [src, dst].forEach(panel => { panel.ondragover = e => e.preventDefault(); panel.ondrop = e => {
      e.preventDefault(); const p = window.__drag; if (!p) return;
      const after = [...panel.querySelectorAll('.para')].find(x => e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
      after ? panel.insertBefore(p, after) : panel.appendChild(p); refresh(); }; });
    ctx.collect = () => ({ order: [...dst.querySelectorAll('.para')].map(p => +p.dataset.o) });
  },

  LMCSA(ctx) { listenChoice(ctx, false); },
  LMCMA(ctx) { listenChoice(ctx, true); },
  HCS(ctx) { listenChoice(ctx, false); },
  SMW(ctx) {
    const box = statusBox('Audio'); ctx.el.appendChild(box.el);
    const holder = document.createElement('div'); ctx.el.appendChild(holder);
    choice({ ...ctx, el: holder, setCollect: c => ctx.collect = c }, false, '');
    (async () => {
      const save = ctx.strict; ctx.strict = true;
      await playAudio(ctx, box, { text: ctx.item.audio, delay: 3 });
      ctx.strict = save;
      if (!ctx.dead) beep(1000, 600);
    })();
  },
  LFIB(ctx) {
    const box = statusBox('Audio'); ctx.el.appendChild(box.el);
    const tx = document.createElement('div'); tx.className = 'readtext';
    tx.innerHTML = ctx.item.parts.map(p => p.text != null ? esc(p.text) + ' ' : `<input class="lfib-in" data-i="${p.blank}" autocomplete="off" spellcheck="false">${esc(p.after)} `).join('');
    ctx.el.appendChild(tx);
    playAudio(ctx, box, { text: ctx.item.audio, delay: 7 });
    ctx.collect = () => ({ answers: [...tx.querySelectorAll('input')].sort((a, b) => a.dataset.i - b.dataset.i).map(i => i.value) });
  },
  HIW(ctx) {
    const box = statusBox('Audio'); ctx.el.appendChild(box.el);
    const tx = document.createElement('div'); tx.className = 'readtext';
    tx.innerHTML = ctx.item.words.map((w, i) => `<span class="hiw-w" data-i="${i}">${esc(w)}</span>`).join(' ');
    tx.onclick = e => e.target.classList.contains('hiw-w') && e.target.classList.toggle('on');
    ctx.el.appendChild(tx);
    playAudio(ctx, box, { text: ctx.item.audio, delay: 7 });
    ctx.collect = () => ({ clicked: [...tx.querySelectorAll('.on')].map(s => +s.dataset.i) });
  },
  WFD(ctx) {
    const box = statusBox('Audio'); ctx.el.appendChild(box.el);
    ctx.el.insertAdjacentHTML('beforeend', '<input type="text" class="wfd" autocomplete="off" spellcheck="false" placeholder="Type the sentence here">');
    const inp = ctx.el.querySelector('.wfd');
    playAudio(ctx, box, { text: ctx.item.text, delay: 7 }).then(() => inp.focus());
    ctx.collect = () => ({ text: inp.value });
  },
};

function choice(ctx, multi, pre) {
  const it = ctx.item;
  const name = 'q' + Math.random().toString(36).slice(2);
  ctx.el.innerHTML = `${pre}<p style="margin-top:16px"><b>${esc(it.q || '')}</b></p>${it.options.map((o, i) => `<label class="opt"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${i}"><span>${esc(o)}</span></label>`).join('')}`;
  const collect = () => {
    const v = [...ctx.el.querySelectorAll('input:checked')].map(i => +i.value);
    return multi ? { selected: v } : { selected: v.length ? v[0] : null };
  };
  if (ctx.setCollect) ctx.setCollect(collect); else ctx.collect = collect;
}

function listenChoice(ctx, multi) {
  const box = statusBox('Audio');
  const holder = document.createElement('div');
  ctx.el.appendChild(box.el); ctx.el.appendChild(holder);
  choice({ ...ctx, el: holder, setCollect: c => ctx.collect = c }, multi, '');
  playAudio(ctx, box, { text: ctx.item.audio, delay: 7 });
}
