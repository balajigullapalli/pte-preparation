// Pure scoring functions. score(type, item, response) -> { ratio, raw, max, traits, issues, answer, estimated }
// Every issue is { code, msg, data? } so the Mistake Coach can track recurring patterns (see patterns.js).
// Objective tasks are exact. Speaking/writing use rubric-style heuristics and are labelled as estimates.
import { TASKS, TARGETS } from './tasks.js';
import { MISSPELLINGS, UNCOUNTABLE, DISCOURSE, COMPLEX, ACADEMIC } from './lang.js';

// ---------- text helpers ----------
export const words = (s = '') => String(s).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
export const wordCount = (s = '') => String(s).trim().split(/\s+/).filter(Boolean).length;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const stem = w => w.replace(/(ings|ing|ers|er|ies|ied|ed|es|s|ly|ments|ment|tions|tion)$/, '').replace(/e$/, '').slice(0, 7);
const has = (text, phrase) => new RegExp('\\b' + phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text);
const I = (code, msg, data) => (data ? { code, msg, data } : { code, msg });
export const issueText = i => (typeof i === 'string' ? i : i?.msg || '');
export const issueCode = i => (typeof i === 'string' ? 'OTHER' : i?.code || 'OTHER');

export function lcsLen(a, b) {
  const dp = Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

// keywords may be "word" or "alt1|alt2" (any alternative counts)
export function keywordCoverage(text, keywords = []) {
  if (!keywords.length) return { ratio: 0, hit: [], missed: [] };
  const toks = new Set(words(text).map(stem));
  const hit = [], missed = [];
  for (const k of keywords) {
    const ok = k.split('|').some(alt => {
      const parts = words(alt);
      return parts.length > 1 ? has(text, alt) || parts.every(p => toks.has(stem(p))) : toks.has(stem(parts[0] || ''));
    });
    (ok ? hit : missed).push(k.split('|')[0]);
  }
  return { ratio: hit.length / keywords.length, hit, missed };
}

export function sentences(text = '') {
  return String(text).trim().split(/(?<=[.!?])\s+(?=[A-Za-z"'])/).filter(s => s.trim());
}

export function spellingIssues(text = '') {
  const out = []; const seen = new Set();
  for (const w of words(text)) if (MISSPELLINGS[w] && !seen.has(w)) { seen.add(w); out.push(I('SPELLING', `Spelling: "${w}" → "${MISSPELLINGS[w]}"`, { wrong: w, right: MISSPELLINGS[w] })); }
  return out;
}

export function grammarIssues(text = '') {
  const t = String(text);
  const out = [];
  const sents = sentences(t);
  if (t.trim() && /^[a-z]/.test(t.trim())) out.push(I('GR_CAPITAL', 'Start every sentence with a capital letter.'));
  sents.slice(1).forEach(s => { if (/^[a-z]/.test(s)) out.push(I('GR_CAPITAL', `Capital letter missing: "${s.slice(0, 25)}…"`)); });
  if (/(^|\s)i(\s|'|$)/.test(t)) out.push(I('GR_I', 'Write "I" (capital), not "i".'));
  const dbl = t.match(/\b(\w+)\s+\1\b/i); if (dbl) out.push(I('GR_REPEAT', `Repeated word: "${dbl[0]}".`));
  if (t.trim() && !/[.!?]["')]?$/.test(t.trim())) out.push(I('GR_FULLSTOP', 'End with a full stop.'));
  if (/\s[,.;:]/.test(t)) out.push(I('GR_PUNCT', 'No space before punctuation ( , . ; : ).'));
  if (/[,.;:][A-Za-z]/.test(t.replace(/\d[.,]\d/g, ''))) out.push(I('GR_PUNCT', 'Put a space after punctuation.'));
  const rules = [
    [/\b(people|children|they|we|students|governments) (is|was|has)\b/i, 'GR_SVA', 'Subject-verb agreement: plural subject needs "are/were/have".'],
    [/\b(he|she|it|this|everyone|everybody|the government) (have|are|were|do)\b/i, 'GR_SVA', 'Subject-verb agreement: singular subject needs "has/is/was/does".'],
    [/\bthere is (many|several|a lot of|lots of|numerous)\b/i, 'GR_SVA', '"There is many…" → "There are many…".'],
    [/\b(more|most) (better|worse|easier|bigger|cheaper)\b/i, 'GR_COMPARATIVE', 'Double comparative: write "better", not "more better".'],
    [/\b(can|could|should|must|will|would|may|might) (to )?(\w+[^su\W']s|\w*[^e\W]ed)\b/i, 'GR_MODAL', 'After a modal verb use the base form ("can help", not "can helps/helped").'],
    [/\ban ([bcdfgjklmnpqrstvwxz])/i, 'GR_ARTICLE', 'Use "a" before a consonant sound ("a book").'],
    [/\ba ([aeio])\w/i, 'GR_ARTICLE', 'Use "an" before a vowel sound ("an idea").'],
    [/\b(didn't|did not|doesn't|does not) \w+ed\b/i, 'GR_MODAL', 'After "did not/does not" use the base verb.']];
  for (const [re, code, msg] of rules) if (re.test(t) && !/\ba (one|uni|euro|use)/i.test(t.match(re)?.[0] || '')) out.push(I(code, msg));
  for (const u of UNCOUNTABLE) if (has(t, u)) out.push(I('GR_UNCOUNTABLE', `"${u}" is uncountable — write "${u.replace(/s$/, '')}".`));
  if (/\btheir (is|are)\b/i.test(t)) out.push(I('GR_THEIR', '"their is/are" → "there is/are".'));
  sents.forEach(s => { if (wordCount(s) > 45) out.push(I('GR_RUNON', `Very long sentence (${wordCount(s)} words) — risk of a run-on; split it.`)); });
  return out;
}

function vocabStats(text) {
  const w = words(text);
  const uniq = new Set(w);
  const academic = [...uniq].filter(x => ACADEMIC.some(a => x.startsWith(a.slice(0, Math.max(5, a.length - 2)))));
  const discourse = DISCOURSE.filter(d => has(text, d));
  const complex = COMPLEX.filter(d => has(text, d));
  return { ttr: w.length ? uniq.size / w.length : 0, academic, discourse, complex,
    avgLen: w.length ? w.reduce((a, b) => a + b.length, 0) / w.length : 0 };
}

const result = (raw, max, extra = {}) => ({ raw: Math.max(0, raw), max, ratio: max ? clamp(raw / max, 0, 1) : 0, traits: {}, issues: [], ...extra });

// ---------- speaking ----------
function speakTraits(resp, contentRatio) {
  const issues = [];
  const tr = resp?.transcript || '';
  const wc = wordCount(tr);
  if (!wc) return { fluency: 0, pron: 0, issues: [I('SPK_SILENCE', 'No speech was detected. Start speaking within 3 seconds of the tone — the microphone closes after 3 seconds of silence.')], wpm: 0 };
  const secs = resp.speakingTime && resp.speakingTime > 1 ? resp.speakingTime : wc / 2.4;
  const wpm = Math.round(wc / secs * 60);
  let fluency = 5;
  if (wpm < 90) { fluency -= 2; issues.push(I('SPK_SLOW', `Pace ${wpm} words/min is slow. Aim for 120–160 wpm with a smooth, even rhythm.`)); }
  else if (wpm < 110) { fluency -= 1; issues.push(I('SPK_SLOW', `Pace ${wpm} words/min is a bit slow. Aim for 120–160 wpm.`)); }
  else if (wpm > 195) { fluency -= 1; issues.push(I('SPK_FAST', `Pace ${wpm} words/min is rushed. Slow down slightly and keep words clear.`)); }
  const d = resp.firstWordDelay || 0;
  if (d > 3) { fluency -= 2; issues.push(I('SPK_LATE', `You started after ${d.toFixed(1)}s. In the real test the mic closes after 3s of silence — start immediately.`)); }
  else if (d > 2) { fluency -= 1; issues.push(I('SPK_LATE', `Start faster (${d.toFixed(1)}s delay). Begin within 1–2 seconds.`)); }
  if (resp.pauses > 0) { fluency -= Math.min(2, resp.pauses * 0.5); issues.push(I('SPK_PAUSE', `${resp.pauses} long pause(s) detected. Never stop — if you lose a word, skip it and keep going.`)); }
  if (/\b(um+|uh+|er+|ah+|hmm+)\b/i.test(tr)) { fluency -= 1; issues.push(I('SPK_FILLER', 'Fillers (um/uh/er) detected. PTE penalises hesitation — pause silently for < 0.5s instead.')); }
  const confs = (resp.confidences || []).filter(c => c > 0);
  let pron;
  if (confs.length) {
    const c = confs.reduce((a, b) => a + b, 0) / confs.length;
    pron = c >= 0.92 ? 5 : c >= 0.86 ? 4 : c >= 0.76 ? 3 : c >= 0.6 ? 2 : 1;
    if (pron < 5) issues.push(I('SPK_PRON', `Pronunciation clarity ≈ ${Math.round(c * 100)}% (speech-recogniser confidence). Stress key syllables, finish word endings (-ed, -s, -t).`));
  } else {
    pron = clamp(Math.round(2 + contentRatio * 3), 0, 5);
  }
  return { fluency: clamp(Math.round(fluency), 0, 5), pron, issues, wpm };
}

function scoreSpeaking(type, item, resp = {}) {
  const tr = resp.transcript || '';
  const estimated = !!resp.typed || !(resp.confidences || []).some(c => c > 0);
  if (type === 'ASQ') {
    const ok = (item.accept || item.answers || []).some(a => keywordCoverage(tr, [a]).ratio === 1);
    const r = result(ok ? 1 : 0, 1, { answer: (item.answers || []).join(' / '), estimated });
    r.traits = { Vocabulary: ok ? 1 : 0 };
    if (!ok) r.issues.push(tr ? I('ASQ_WRONG', `Expected: "${item.answers[0]}". Answer with one word or a short phrase — no full sentence needed.`, { right: item.answers[0] }) : I('SPK_SILENCE', 'No answer detected.'));
    return r;
  }
  if (type === 'RA' || type === 'RS') {
    const ref = words(item.text), got = words(tr);
    const match = ref.length ? lcsLen(ref, got) / ref.length : 0;
    const content = type === 'RA' ? Math.round(match * 5) : (match >= 0.99 ? 3 : match >= 0.5 ? 2 : match > 0 ? 1 : 0);
    const st = speakTraits(resp, match);
    const max = type === 'RA' ? 15 : 13;
    const r = result(got.length ? content + st.fluency + st.pron : 0, max, { answer: item.text, estimated });
    r.traits = { Content: content, 'Oral fluency': st.fluency, Pronunciation: st.pron };
    const missed = [...new Set(ref.filter(w => !got.includes(w)))];
    if (got.length && missed.length) r.issues.push(I(type === 'RA' ? 'RA_SKIPPED' : 'RS_MEMORY', `Words missed or misheard (${missed.length}/${ref.length}): ${missed.slice(0, 12).join(', ')}.`, { words: missed.slice(0, 12) }));
    r.issues.push(...st.issues);
    return r;
  }
  const cov = keywordCoverage(tr, item.keywords || []);
  const wc = wordCount(tr);
  const minWords = type === 'SGD' ? 90 : 45;
  let content = Math.round(cov.ratio * 6);
  if (wc && wc < minWords) content = Math.min(content, wc < minWords / 2 ? 2 : 4);
  const st = speakTraits(resp, cov.ratio);
  const r = result(wc ? content + st.fluency + st.pron : 0, 16, { answer: item.model || '', estimated });
  r.traits = { Content: content, 'Oral fluency': st.fluency, Pronunciation: st.pron };
  if (wc && cov.missed.length) r.issues.push(I(type === 'RTS' ? 'RTS_POINTS' : 'SPK_KEYWORDS', `Key points not mentioned: ${cov.missed.join(', ')}.`));
  if (wc && wc < minWords) r.issues.push(I('SPK_SHORT', `Only ${wc} words. Aim for ${type === 'SGD' ? '100–140 words (speak ~90s)' : '60–80 words (speak 30–35s)'}.`));
  r.issues.push(...st.issues);
  return r;
}

// ---------- writing ----------
function gradeGrammar(text, perHundred = false) {
  const g = grammarIssues(text);
  const n = perHundred ? g.length / Math.max(1, wordCount(text) / 100) : g.length;
  return { g, score: n === 0 ? 2 : n <= (perHundred ? 1.5 : 1) ? 1 : 0 };
}

function scoreWriting(type, item, resp = {}) {
  const text = (resp.text || '').trim();
  const wc = wordCount(text);
  const v = vocabStats(text);
  const spell = spellingIssues(text);
  const gram = gradeGrammar(text, type === 'WE');
  const cov = keywordCoverage(text, item.keywords || []);
  const estimated = true;

  if (type === 'SWT') {
    const n = sentences(text).length;
    const formOk = wc >= 5 && wc <= 75 && n === 1 && /[.]$/.test(text);
    const r = result(0, 9, { answer: item.model || '', estimated });
    if (!text) { r.issues.push(I('EMPTY', 'No response.')); return r; }
    if (!formOk) {
      if (n !== 1) r.issues.push(I('SWT_FORM', `You wrote ${n} sentences. SWT must be ONE sentence ending in a full stop — join ideas with "while", "which", "and", ";".`));
      if (wc < 5 || wc > 75) r.issues.push(I('SWT_FORM', `${wc} words. Must be 5–75 words (ideal 30–50).`));
      if (!/[.]$/.test(text)) r.issues.push(I('SWT_FORM', 'End with exactly one full stop.'));
      r.traits = { Content: 0, Form: 0, Grammar: 0, Vocabulary: 0 };
      return r;
    }
    const content = clamp(Math.round(cov.ratio * 4), 0, 4);
    const vocab = v.academic.length >= 3 || v.ttr > 0.75 ? 2 : 1;
    r.traits = { Content: content, Form: 1, Grammar: gram.score, Vocabulary: vocab };
    r.raw = content + 1 + gram.score + vocab; r.ratio = r.raw / 9;
    if (cov.missed.length) r.issues.push(I('SUM_CONTENT', `Main ideas missing: ${cov.missed.join(', ')}.`));
    if (wc > 55) r.issues.push(I('SWT_LONG', `${wc} words — keep it to 30–50 so grammar stays clean.`));
    r.issues.push(...gram.g, ...spell);
    return r;
  }

  if (type === 'WE') {
    const r = result(0, 26, { answer: item.model || '', estimated });
    if (!text) { r.issues.push(I('EMPTY', 'No response.')); return r; }
    const form = wc >= 200 && wc <= 300 ? 2 : (wc >= 120 && wc <= 380) ? 1 : 0;
    if (form < 2) r.issues.push(I('WE_LENGTH', `${wc} words. Write 200–300 words (aim 240–270). Under 120 or over 380 scores 0.`));
    if (form === 0) { r.traits = { Content: 0, Form: 0, 'Development & coherence': 0, Grammar: 0, 'Linguistic range': 0, Vocabulary: 0, Spelling: 0 }; return r; }
    const paras = text.split(/\n\s*\n|\n/).filter(p => wordCount(p) > 8).length;
    const content = clamp(Math.round(cov.ratio * 4) + (v.discourse.some(d => /example|instance|such as/.test(d)) ? 1 : 0) + (wc >= 220 ? 1 : 0), 0, 6);
    let dev = 0;
    dev += paras >= 4 ? 2 : paras === 3 ? 1 : 0;
    dev += v.discourse.length >= 6 ? 2 : v.discourse.length >= 3 ? 1 : 0;
    dev += /in conclusion|to conclude|to sum up|overall,/i.test(text) ? 1 : 0;
    dev += /\b(this essay|i (firmly )?(believe|agree|disagree)|in my (view|opinion)|i would argue)\b/i.test(text) ? 1 : 0;
    const sents = sentences(text);
    const avgS = wc / Math.max(1, sents.length);
    let range = 0;
    range += avgS >= 14 && avgS <= 28 ? 2 : avgS >= 10 ? 1 : 0;
    range += v.complex.length >= 5 ? 2 : v.complex.length >= 2 ? 1 : 0;
    range += v.ttr >= 0.55 ? 2 : v.ttr >= 0.45 ? 1 : 0;
    const vocab = v.academic.length >= 10 ? 2 : v.academic.length >= 5 ? 1 : 0;
    const spelling = spell.length === 0 ? 2 : spell.length === 1 ? 1 : 0;
    r.traits = { Content: content, Form: form, 'Development & coherence': dev, Grammar: gram.score, 'Linguistic range': range, Vocabulary: vocab, Spelling: spelling };
    r.raw = Object.values(r.traits).reduce((a, b) => a + b, 0); r.ratio = r.raw / 26;
    if (cov.missed.length) r.issues.push(I('WE_OFFTOPIC', `Prompt keywords not addressed: ${cov.missed.join(', ')}. Repeat the prompt's key nouns in your intro and each body paragraph.`));
    if (paras < 4) r.issues.push(I('WE_PARAS', `${paras} paragraph(s). Use 4: introduction, body 1, body 2, conclusion (blank line between).`));
    if (!/in conclusion|to conclude|to sum up/i.test(text)) r.issues.push(I('WE_PARAS', 'No clear conclusion. Start the last paragraph with "In conclusion,".'));
    if (v.discourse.length < 6) r.issues.push(I('WE_LINKERS', `Only ${v.discourse.length} linking phrases (${v.discourse.join(', ') || 'none'}). Use 6+: Firstly, Furthermore, For instance, However, Consequently, In conclusion.`));
    if (v.complex.length < 5) r.issues.push(I('WE_COMPLEX', 'Use more complex sentences (which / although / whereas / not only…but also / given that).'));
    if (v.academic.length < 10) r.issues.push(I('WE_VOCAB', `Academic vocabulary: ${v.academic.length} words. Add words like significant, crucial, consequently, substantial, mitigate, foster.`));
    r.issues.push(...gram.g, ...spell);
    return r;
  }

  // SST
  const r = result(0, 12, { answer: item.model || '', estimated });
  if (!text) { r.issues.push(I('EMPTY', 'No response.')); return r; }
  const form = wc >= 50 && wc <= 70 ? 2 : (wc >= 40 && wc <= 100) ? 1 : 0;
  if (form < 2) r.issues.push(I('SST_LENGTH', `${wc} words. Write 50–70 words. Under 40 or over 100 scores 0.`));
  if (form === 0) { r.traits = { Content: 0, Form: 0, Grammar: 0, Vocabulary: 0, Spelling: 0 }; return r; }
  const content = clamp(Math.round(cov.ratio * 4), 0, 4);
  const vocab = v.academic.length >= 3 ? 2 : v.academic.length >= 1 ? 1 : 0;
  const spelling = spell.length === 0 ? 2 : spell.length === 1 ? 1 : 0;
  r.traits = { Content: content, Form: form, Grammar: gram.score, Vocabulary: vocab, Spelling: spelling };
  r.raw = content + form + gram.score + vocab + spelling; r.ratio = r.raw / 12;
  if (cov.missed.length) r.issues.push(I('SUM_CONTENT', `Key points from the lecture missing: ${cov.missed.join(', ')}.`));
  r.issues.push(...gram.g, ...spell);
  return r;
}

// ---------- objective ----------
const norm = s => String(s ?? '').trim().toLowerCase();

function contextOf(item, i) {
  if (!item.segments) return '';
  const before = item.segments[i].split(/\s+/).slice(-6).join(' ');
  const after = (item.segments[i + 1] || '').split(/\s+/).slice(0, 5).join(' ');
  return `…${before} ___ ${after}…`;
}

function scoreBlanks(type, item, resp = {}) {
  const blanks = item.blanks || [];
  const ans = resp.answers || [];
  let raw = 0; const issues = [];
  blanks.forEach((b, i) => {
    const got = norm(ans[i]); const right = norm(b.answer);
    if (got === right) { raw++; return; }
    const shown = got ? `"${ans[i]}"` : '(empty)';
    if (type === 'LFIB') {
      if (got && editDistance(got, right) <= 2) issues.push(I('LFIB_SPELLING', `Blank ${i + 1}: ${shown} → "${b.answer}" — spelling mistake! Exact spelling is required.`, { wrong: got, right: b.answer }));
      else issues.push(I('LFIB_MISSED', `Blank ${i + 1}: ${shown} → "${b.answer}"`, { right: b.answer }));
      return;
    }
    const ctx = contextOf(item, i);
    if (!got) issues.push(I('FIB_EMPTY', `Blank ${i + 1} left empty → "${b.answer}". Never leave a blank — there is no negative marking.`, { right: b.answer, ctx }));
    else if (stem(got).slice(0, 4) === stem(right).slice(0, 4)) issues.push(I('FIB_WORDFORM', `Blank ${i + 1}: ${shown} → "${b.answer}" — right word family, wrong FORM (noun/verb/adjective/tense). ${ctx}`, { wrong: got, right: b.answer, ctx }));
    else issues.push(I('FIB_MEANING', `Blank ${i + 1}: ${shown} → "${b.answer}" — meaning/collocation. ${ctx}`, { wrong: got, right: b.answer, ctx }));
  });
  const r = result(raw, blanks.length, { answer: blanks.map(b => b.answer).join(', ') });
  r.issues = issues;
  return r;
}

function scoreObjective(type, item, resp = {}) {
  const kind = TASKS[type].kind;
  if (['dropdown', 'drag', 'typeblanks'].includes(kind)) return scoreBlanks(type, item, resp);
  if (kind === 'mcm') {
    const sel = resp.selected || [];
    const good = sel.filter(i => item.answers.includes(i)).length, bad = sel.length - good;
    const r = result(good - bad, item.answers.length, { answer: item.answers.map(i => item.options[i]).join(' | ') });
    if (bad) r.issues.push(I('MCM_OVERSELECT', `${bad} wrong option(s) chosen — each wrong pick cancels a right one. Only tick options you are sure about.`));
    if (good < item.answers.length) r.issues.push(I('MC_WRONG', `Missed correct option(s): ${item.answers.filter(i => !sel.includes(i)).map(i => item.options[i]).join(' | ')}`));
    return r;
  }
  if (kind === 'mcs') {
    const ok = resp.selected === item.answer;
    const r = result(ok ? 1 : 0, 1, { answer: item.options?.[item.answer] });
    if (!ok) r.issues.push(I(type === 'HCS' ? 'HCS_DETAIL' : 'MC_WRONG', `Correct answer: "${item.options?.[item.answer]}".${item.why ? ' ' + item.why : ''}`));
    return r;
  }
  if (kind === 'order') {
    const o = resp.order || [];
    let raw = 0;
    for (let i = 0; i < o.length - 1; i++) if (o[i + 1] === o[i] + 1) raw++;
    const r = result(raw, Math.max(1, (item.sentences || []).length - 1), { answer: (item.sentences || []).map((s, i) => `${i + 1}. ${s}`).join('\n') });
    if (o.length && o[0] !== 0) r.issues.push(I('RO_FIRST', 'Wrong first sentence. The opener introduces the topic and has no pronoun (this/they/it) or connector (however/therefore).'));
    if (raw < r.max) r.issues.push(I('RO_PAIRS', 'Some pairs were broken. Chain sentences using pronouns, "a → the" references, time order and connectors.'));
    return r;
  }
  if (kind === 'hiw') {
    const clicked = resp.clicked || [];
    const good = clicked.filter(i => item.wrongIdx.includes(i)).length, bad = clicked.length - good;
    const r = result(good - bad, item.wrongIdx.length, { answer: item.wrongIdx.map(i => `${item.words[i]} (said: ${item.spoken?.[i] ?? '?'})`).join(', ') });
    if (bad) r.issues.push(I('HIW_FALSE', `${bad} correct word(s) clicked by mistake (−1 each). Click only when you clearly hear a different word.`));
    if (good < item.wrongIdx.length) r.issues.push(I('HIW_MISSED', `Missed: ${item.wrongIdx.filter(i => !clicked.includes(i)).map(i => `"${item.words[i]}" (audio said "${item.spoken?.[i]}")`).join(', ')}. Follow the text with your cursor as the audio plays.`));
    return r;
  }
  if (kind === 'type') { // WFD
    const ref = words(item.text), got = words(resp.text);
    const pool = [...got]; let raw = 0; const missed = [];
    for (const w of ref) { const k = pool.indexOf(w); if (k >= 0) { raw++; pool.splice(k, 1); } else missed.push(w); }
    const r = result(raw, ref.length, { answer: item.text });
    if (!got.length) { r.issues.push(I('EMPTY', 'Nothing typed. Always type something — even the first few words score points.')); return r; }
    for (const m of missed) {
      const near = pool.find(p => editDistance(p, m) <= 2 && m.length > 3);
      if (near) {
        pool.splice(pool.indexOf(near), 1);
        if (near + 's' === m || m + 's' === near || near + 'es' === m || m + 'es' === near) r.issues.push(I('WFD_PLURAL', `Plural "-s": you wrote "${near}" → "${m}"`, { wrong: near, right: m }));
        else if (/ed$/.test(m) !== /ed$/.test(near)) r.issues.push(I('WFD_TENSE', `Tense "-ed": you wrote "${near}" → "${m}"`, { wrong: near, right: m }));
        else r.issues.push(I('WFD_SPELLING', `Spelling: you wrote "${near}" → "${m}"`, { wrong: near, right: m }));
      } else if (/^(a|an|the|of|to|in|on|for|and|is|are|be|by|at|as|with|from|that|this|it|will|has|have|been)$/.test(m)) r.issues.push(I('WFD_SMALL', `Small word missing: "${m}" — every word scores, including a/the/of/to.`, { right: m }));
      else r.issues.push(I('WFD_MISSED', `Missing word: "${m}"`, { right: m }));
    }
    return r;
  }
  return result(0, 1);
}

export function score(type, item = {}, response = {}) {
  const t = TASKS[type];
  if (!t) throw new Error('Unknown task ' + type);
  try {
    if (t.kind === 'speak') return scoreSpeaking(type, item, response || {});
    if (t.kind === 'write') return scoreWriting(type, item, response || {});
    return scoreObjective(type, item, response || {});
  } catch (e) {
    const r = result(0, 1); r.issues.push(I('OTHER', 'Could not score this response: ' + e.message)); return r;
  }
}

// ---------- aggregation ----------
export function skillScores(results) {
  const acc = {};
  for (const r of results) {
    const w = TASKS[r.type]?.skills || {};
    for (const [k, wt] of Object.entries(w)) {
      acc[k] ??= { s: 0, w: 0 };
      acc[k].s += (r.ratio || 0) * wt; acc[k].w += wt;
    }
  }
  const out = {};
  for (const [k, v] of Object.entries(acc)) out[k] = Math.round(clamp(10 + 80 * v.s / v.w, 10, 90));
  return out;
}

export function overall(skills) {
  const v = Object.values(skills);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
}

export function band(s) {
  for (const key of ['superior', 'proficient', 'competent']) {
    const t = TARGETS[key];
    if (['L', 'R', 'W', 'S'].every(k => (s[k] ?? 0) >= t[k])) return { key, name: t.name, points: t.points };
  }
  return { key: 'below', name: 'Below Competent', points: 0 };
}
