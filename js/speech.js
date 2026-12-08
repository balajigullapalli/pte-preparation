// Browser audio: text-to-speech for the listening prompts, a PTE-style tone, and speech capture.
const synth = window.speechSynthesis;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canRecognise = !!SR;
export const canSpeak = !!synth;

let voices = [];
function loadVoices() { voices = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; }
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
function pickVoice(i = 0) {
  const pref = ['en-AU', 'en-GB', 'en-US', 'en-IN'];
  const sorted = [...voices].sort((a, b) => (pref.indexOf(a.lang) + 9) % 13 - (pref.indexOf(b.lang) + 9) % 13);
  return sorted.length ? sorted[i % sorted.length] : null;
}

let cancelled = false;
export function stopSpeaking() { cancelled = true; synth?.cancel(); }

// Speaks text sentence-by-sentence (avoids Chrome's long-utterance cut-off). Resolves when done.
export function speak(text, { voice = 0, rate = 0.95, pitch = 1, onProgress } = {}) {
  if (!synth) return Promise.resolve();
  cancelled = false; synth.cancel();
  const chunks = text.match(/[^.!?]+[.!?]*/g) || [text];
  const total = chunks.reduce((a, c) => a + c.length, 0); let done = 0;
  return chunks.reduce((p, c) => p.then(() => new Promise(res => {
    if (cancelled) return res();
    const u = new SpeechSynthesisUtterance(c.trim());
    const v = pickVoice(voice); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-AU';
    u.rate = rate; u.pitch = pitch;
    const guard = setTimeout(res, 2000 + c.length * 120);
    u.onend = u.onerror = () => { clearTimeout(guard); done += c.length; onProgress?.(done / total); res(); };
    synth.speak(u);
  })), Promise.resolve());
}

export async function speakLines(lines, opts = {}) {
  const map = {}; let k = 0;
  for (const [who, t] of lines) { map[who] ??= k++; if (cancelled) break; await speak(t, { ...opts, voice: map[who] * 3, pitch: [1, 0.85, 1.15][map[who] % 3] }); }
}

let actx;
export function beep(freq = 880, ms = 350) {
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.15, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
    o.start(); o.stop(actx.currentTime + ms / 1000);
  } catch { /* no audio */ }
  return new Promise(r => setTimeout(r, ms));
}

let micStream;
async function getMic() {
  if (micStream) return micStream;
  try { micStream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { micStream = null; }
  return micStream;
}

// Records for up to `seconds`. Returns { stop(), done: Promise<response> }.
// response = { transcript, confidences, firstWordDelay, speakingTime, pauses, audioUrl, typed:false }
export async function record(seconds, { onTick, closeOnSilence = true } = {}) {
  const t0 = performance.now();
  let first = null, last = null, pauses = 0, finals = [], confs = [], interim = '', ended = false;
  let rec, mr, chunks = [];
  const stream = await getMic();
  if (stream && window.MediaRecorder) { try { mr = new MediaRecorder(stream); mr.ondataavailable = e => chunks.push(e.data); mr.start(); } catch { mr = null; } }
  if (SR) {
    rec = new SR(); rec.lang = 'en-AU'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = e => {
      const now = performance.now();
      if (first == null) first = now;
      if (last != null && now - last > 1800) pauses++;
      last = now; interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) { finals.push(r[0].transcript); confs.push(r[0].confidence || 0); } else interim += r[0].transcript;
      }
    };
    rec.onend = () => { if (!ended) { try { rec.start(); } catch {} } };
    rec.onerror = () => {};
    try { rec.start(); } catch {}
  }
  let resolveDone; const done = new Promise(r => resolveDone = r);
  const iv = setInterval(() => {
    const el = (performance.now() - t0) / 1000;
    onTick?.(Math.min(1, el / seconds), el);
    if (el >= seconds) finish();
    if (closeOnSilence && SR) {
      if (first == null && el > 3.5) finish('silence-start');
      if (last != null && (performance.now() - last) / 1000 > 4) finish('silence');
    }
  }, 200);
  let reason = 'time';
  function finish(why) {
    if (ended) return; ended = true; if (why) reason = why; clearInterval(iv);
    try { rec?.stop(); } catch {}
    const stopAudio = new Promise(r => { if (mr && mr.state !== 'inactive') { mr.onstop = r; mr.stop(); } else r(); });
    setTimeout(async () => {
      await stopAudio;
      const audioUrl = chunks.length ? URL.createObjectURL(new Blob(chunks, { type: chunks[0].type || 'audio/webm' })) : null;
      const transcript = (finals.join(' ') + ' ' + interim).trim();
      resolveDone({ transcript, confidences: confs, firstWordDelay: first ? (first - t0) / 1000 - 0.6 : null,
        speakingTime: first && last ? (last - first) / 1000 + 0.8 : 0, pauses, audioUrl, typed: !SR, closed: reason });
    }, SR ? 700 : 50);
  }
  return { stop: () => finish(), done };
}
