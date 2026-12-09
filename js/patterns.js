// Mistake Coach: a catalogue of mistake patterns (why they cost points, how to fix them, a "never again" rule)
// and analysis of the attempt history to find recurring patterns, fixed ones, and personal review lists.
import { issueCode } from './scoring.js';

// skill: which skills lose points. cost: 1 (minor) – 3 (big). tasks: task types where it shows up.
export const PATTERNS = {
  // ---------- speaking ----------
  SPK_SILENCE: { title: 'Silence / no answer', skill: ['S'], cost: 3, tasks: ['RA', 'RS', 'DI', 'RL', 'ASQ', 'SGD', 'RTS'],
    why: 'If you don\'t speak within 3 seconds, the microphone closes and the whole item scores 0.',
    fix: ['Start with a filler opening you know by heart ("The image shows…", "The speaker discussed…").', 'Test your mic before the exam (Personal Introduction).', 'If you missed the audio, still say something relevant — partial content beats zero.'],
    rule: 'Speak within 1 second of the tone — always, even if unsure.', drill: ['Repeat Sentence ×10', '#/go/RS/10'] },
  SPK_LATE: { title: 'Starting too late after the tone', skill: ['S'], cost: 2, tasks: ['RA', 'RS', 'DI', 'RL', 'SGD', 'RTS'],
    why: 'A slow start counts as hesitation and lowers oral fluency; over 3 s the mic closes.',
    fix: ['Prepare your first sentence during prep time and say it the moment the beep ends.', 'For RS, start copying the rhythm immediately — don\'t wait to "remember" the whole sentence.'],
    rule: 'Beep → speak. First words ready before the beep.', drill: ['Read Aloud ×5', '#/go/RA/5'] },
  SPK_SLOW: { title: 'Speaking too slowly', skill: ['S'], cost: 2, tasks: ['RA', 'RS', 'DI', 'RL', 'SGD', 'RTS'],
    why: 'Oral fluency is scored on smooth, natural pace. Under ~110 words/min sounds hesitant.',
    fix: ['Shadow a news reader for 10 minutes a day: copy their speed exactly.', 'Read in chunks of 3–5 words, pausing only at commas and full stops.', 'Record → check the wpm in your result → repeat until 120–160 wpm.'],
    rule: 'News-reader pace: 120–160 words/min, chunks of 3–5 words.', drill: ['Read Aloud ×5', '#/go/RA/5'] },
  SPK_FAST: { title: 'Rushing / speaking too fast', skill: ['S'], cost: 1, tasks: ['RA', 'RS', 'DI', 'RL'],
    why: 'Rushing swallows word endings and hurts pronunciation.',
    fix: ['Pause briefly at every comma and full stop.', 'Stress the key content words.'], rule: 'Fast is not fluent. Smooth and steady wins.', drill: ['Read Aloud ×3', '#/go/RA/3'] },
  SPK_PAUSE: { title: 'Long pauses mid-answer', skill: ['S'], cost: 3, tasks: ['RA', 'RS', 'DI', 'RL', 'SGD', 'RTS'],
    why: 'Each long pause drops oral fluency — the most important speaking trait for 88+.',
    fix: ['If you lose a word, skip it and continue. Never restart or self-correct.', 'Use your template so you always know the next phrase.', 'For DI/RL keep linking phrases ready: "In addition…", "Furthermore…", "Overall…".'],
    rule: 'Never stop, never repeat, never correct. Keep the flow.', drill: ['Describe Image ×5', '#/go/DI/5'] },
  SPK_FILLER: { title: 'Fillers (um, uh, er)', skill: ['S'], cost: 2, tasks: ['DI', 'RL', 'SGD', 'RTS', 'RA'],
    why: 'Fillers are scored as hesitation.', fix: ['Replace "um" with a silent half-second pause.', 'Use template phrases as "thinking time" instead.'], rule: 'Silence is better than "um" — but keep it under half a second.', drill: ['Re-tell Lecture ×3', '#/go/RL/3'] },
  SPK_PRON: { title: 'Unclear pronunciation', skill: ['S'], cost: 2, tasks: ['RA', 'RS', 'DI', 'RL', 'SGD', 'RTS'],
    why: 'The scoring engine must recognise every word. Unclear endings and word stress lower pronunciation.',
    fix: ['Finish word endings: -ed, -s, -t, -th.', 'Practise your red words from Read Aloud results 3× each.', 'Keep the mic 2 fingers from your mouth, slightly to the side.'], rule: 'Clear endings, stress key syllables, steady volume.', drill: ['Read Aloud ×5', '#/go/RA/5'] },
  SPK_SHORT: { title: 'Answer too short', skill: ['S'], cost: 2, tasks: ['DI', 'RL', 'SGD', 'RTS'],
    why: 'Short answers miss content points and give the scorer too little to judge fluency.',
    fix: ['Use the full template — it naturally fills 35 seconds.', 'Add an "Overall / In conclusion" sentence at the end.'], rule: 'DI/RL/RTS: speak 35+ seconds. SGD: 90+ seconds.', drill: ['Describe Image ×3', '#/go/DI/3'] },
  SPK_KEYWORDS: { title: 'Missing key points / keywords', skill: ['S'], cost: 2, tasks: ['DI', 'RL', 'SGD'],
    why: 'Content is scored on how many key ideas you mention.',
    fix: ['Note 8–12 keywords (nouns, numbers, names) while listening.', 'DI: title + highest + lowest + trend + conclusion = 5 must-say items.', 'SGD: one point per speaker + the final agreement.'], rule: 'Say every keyword you wrote down — the template is just the frame.', drill: ['Re-tell Lecture ×3', '#/go/RL/3'] },
  RTS_POINTS: { title: 'Situation not fully addressed', skill: ['S'], cost: 2, tasks: ['RTS'],
    why: 'Respond to a Situation is scored on appropriacy — every part of the situation must be handled politely.',
    fix: ['Use: greet → explain problem → apologise/thank → propose solution → offer alternative → polite close.'], rule: 'Cover every detail of the situation + offer a solution.', drill: ['Respond to a Situation ×3', '#/go/RTS/3'] },
  RA_SKIPPED: { title: 'Skipping / misreading words in Read Aloud', skill: ['S', 'R'], cost: 2, tasks: ['RA'],
    why: 'Content in Read Aloud counts every word read correctly.',
    fix: ['Use the 35 s prep to read silently and practise difficult words.', 'Look 2–3 words ahead while speaking.'], rule: 'Prep = read it fully once + rehearse hard words.', drill: ['Read Aloud ×5', '#/go/RA/5'] },
  RS_MEMORY: { title: 'Losing words in Repeat Sentence', skill: ['S', 'L'], cost: 2, tasks: ['RS'],
    why: 'Repeat Sentence is 10–12 items feeding Speaking AND Listening.',
    fix: ['Listen for meaning in 2–3 chunks, not word by word.', 'Copy the speaker\'s intonation — rhythm helps memory.', 'If you lose the end, keep talking fluently with what you remember.'], rule: 'Chunk it, copy the rhythm, never stop.', drill: ['Repeat Sentence ×10', '#/go/RS/10'] },
  ASQ_WRONG: { title: 'Wrong short answer', skill: ['S', 'L'], cost: 1, tasks: ['ASQ'],
    why: 'Low-value task, but quick points.', fix: ['Answer with one word or a short phrase.', 'Learn common categories (jobs, body, science, time).'], rule: 'One word, immediately.', drill: ['Answer Short Question ×5', '#/go/ASQ/5'] },

  // ---------- writing form/content ----------
  SWT_FORM: { title: 'SWT form broken (not one sentence / wrong length)', skill: ['W', 'R'], cost: 3, tasks: ['SWT'],
    why: 'If form is wrong, the WHOLE Summarize Written Text item scores 0.',
    fix: ['Exactly one full stop — at the end.', 'Join ideas with ", which", ", while", "; and", "although".', 'Keep 30–50 words (allowed 5–75).'], rule: 'SWT = one sentence, one full stop, 30–50 words.', drill: ['Summarize Written Text ×3', '#/go/SWT/3'] },
  SWT_LONG: { title: 'SWT too long', skill: ['W'], cost: 1, tasks: ['SWT'], why: 'Longer sentences create grammar errors.', fix: ['Cut examples and details — main idea + 2–3 key points only.'], rule: 'Under 50 words.', drill: ['Summarize Written Text ×3', '#/go/SWT/3'] },
  SUM_CONTENT: { title: 'Summary misses main ideas', skill: ['W', 'R', 'L'], cost: 2, tasks: ['SWT', 'SST'],
    why: 'Content points come from the key ideas of the passage or lecture.',
    fix: ['Underline / note the topic sentence and the repeated keywords.', 'Use the original key nouns — don\'t over-paraphrase.'], rule: 'Topic + 3 key points, using the source\'s key nouns.', drill: ['Summarize Spoken Text ×2', '#/go/SST/2'] },
  SST_LENGTH: { title: 'SST outside 50–70 words', skill: ['W', 'L'], cost: 3, tasks: ['SST'],
    why: 'Form below 40 or above 100 words makes the item score 0; outside 50–70 loses form points.',
    fix: ['Use the template: it lands at ~55–65 words.', 'Watch the word counter before the timer ends.'], rule: 'SST = 50–70 words, check the counter.', drill: ['Summarize Spoken Text ×2', '#/go/SST/2'] },
  WE_LENGTH: { title: 'Essay length outside 200–300 words', skill: ['W'], cost: 3, tasks: ['WE'],
    why: 'Form is scored on length; under 120 or over 380 words scores 0.', fix: ['Aim for 240–270 words.', 'Template intro + 2 body paragraphs (~80 words each) + conclusion.'], rule: 'Essay = 240–270 words, every time.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  WE_OFFTOPIC: { title: 'Essay doesn\'t address all prompt keywords', skill: ['W'], cost: 3, tasks: ['WE'],
    why: 'Content is judged on addressing the exact prompt; off-topic essays can score 0.',
    fix: ['Copy the prompt\'s key nouns into your intro.', 'Mention the prompt\'s keywords again in each body paragraph and the conclusion.', 'If the prompt asks "advantages AND disadvantages" — discuss both.'], rule: 'Prompt keywords in every paragraph.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  WE_PARAS: { title: 'Weak essay structure', skill: ['W'], cost: 2, tasks: ['WE'],
    why: 'Development, structure & coherence is worth 6 points.', fix: ['4 paragraphs separated by a blank line.', 'Intro with your position → Body 1 → Body 2 → "In conclusion,".'], rule: '4 paragraphs + blank lines + "In conclusion,".', drill: ['Template memoriser', '#/trainers/template'] },
  WE_LINKERS: { title: 'Too few linking words', skill: ['W'], cost: 2, tasks: ['WE'],
    why: 'Linkers show coherence and are an easy source of points.', fix: ['Firstly, Furthermore, For instance, However, Consequently, In conclusion — minimum 6.'], rule: 'Minimum 6 linkers in every essay.', drill: ['Template memoriser', '#/trainers/template'] },
  WE_COMPLEX: { title: 'Too few complex sentences', skill: ['W'], cost: 2, tasks: ['WE'],
    why: 'General linguistic range (6 points) rewards varied sentence structures.', fix: ['Write 4–5 sentences with which / although / whereas / not only…but also / given that.'], rule: '5 complex sentences per essay.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  WE_VOCAB: { title: 'Limited academic vocabulary', skill: ['W'], cost: 1, tasks: ['WE'],
    why: 'Vocabulary range is worth 2 points.', fix: ['Keep a list of 20 safe academic words: significant, crucial, substantial, consequently, mitigate, foster, inevitable, detrimental…'], rule: 'Use 10+ academic words — spelled correctly.', drill: ['Write Essay ×1', '#/go/WE/1'] },

  // ---------- grammar & spelling ----------
  GR_CAPITAL: { title: 'Missing capital letters', skill: ['W'], cost: 1, tasks: ['SWT', 'WE', 'SST'], why: 'Counts as a grammar/mechanics error.', fix: ['Check the first letter of every sentence and every proper noun.'], rule: 'Proofread: first letter of each sentence.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_I: { title: 'Lowercase "i"', skill: ['W'], cost: 1, tasks: ['WE'], why: 'A basic error the scorer always catches.', fix: ['Always "I".'], rule: '"I" is always capital.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_REPEAT: { title: 'Repeated words ("the the")', skill: ['W'], cost: 1, tasks: ['SWT', 'WE', 'SST'], why: 'Typing slips count as errors.', fix: ['Proofread once slowly, word by word.'], rule: 'Final 2-minute proofread.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_FULLSTOP: { title: 'Missing full stop', skill: ['W'], cost: 1, tasks: ['SWT', 'WE', 'SST'], why: 'Mechanics error; in SWT it can break form.', fix: ['End every response with a full stop.'], rule: 'Last character = "."', drill: ['Summarize Written Text ×3', '#/go/SWT/3'] },
  GR_PUNCT: { title: 'Punctuation spacing', skill: ['W'], cost: 1, tasks: ['SWT', 'WE', 'SST'], why: 'Mechanics errors.', fix: ['No space before , . ; — one space after.'], rule: 'word, word. Word', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_SVA: { title: 'Subject–verb agreement', skill: ['W'], cost: 2, tasks: ['SWT', 'WE', 'SST'], why: 'One of the most penalised grammar errors.',
    fix: ['Find the subject of each sentence: plural → are/were/have; singular → is/was/has.', '"There are many…", "People are…", "The government has…".'], rule: 'Check every verb against its subject.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_COMPARATIVE: { title: 'Double comparatives', skill: ['W'], cost: 1, tasks: ['WE'], why: 'Grammar error.', fix: ['"better", "more important" — never "more better".'], rule: 'One comparative only.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_MODAL: { title: 'Wrong verb form after can/will/should/did not', skill: ['W'], cost: 2, tasks: ['SWT', 'WE', 'SST'], why: 'Grammar error.', fix: ['Modal + base verb: "can help", "should reduce", "did not want".'], rule: 'Modal + base verb.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_ARTICLE: { title: 'a / an mistakes', skill: ['W'], cost: 1, tasks: ['SWT', 'WE', 'SST'], why: 'Grammar error.', fix: ['"an" before vowel SOUNDS (an idea, an hour); "a" before consonant sounds (a university).'], rule: 'Say it aloud in your head: vowel sound → an.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_UNCOUNTABLE: { title: 'Plural uncountable nouns', skill: ['W'], cost: 1, tasks: ['SWT', 'WE', 'SST'], why: 'Grammar error.', fix: ['information, advice, research, knowledge, evidence, equipment — never with -s.'], rule: 'No -s on information/advice/research/knowledge.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_THEIR: { title: 'their / there confusion', skill: ['W'], cost: 1, tasks: ['WE', 'SST'], why: 'Spelling/grammar error.', fix: ['there is/are; their = belongs to them; they\'re = they are.'], rule: '"There are", "their house".', drill: ['Write Essay ×1', '#/go/WE/1'] },
  GR_RUNON: { title: 'Run-on sentences', skill: ['W'], cost: 1, tasks: ['WE', 'SST'], why: 'Long sentences hide grammar errors.', fix: ['Max ~30 words per sentence in essays.'], rule: 'Split sentences over 30 words.', drill: ['Write Essay ×1', '#/go/WE/1'] },
  SPELLING: { title: 'Spelling errors in writing', skill: ['W'], cost: 2, tasks: ['SWT', 'WE', 'SST'], why: 'Spelling is scored directly in essays and summaries (spell-check is OFF).', fix: ['Learn your personal misspelled words (below) in the Spelling trainer.', 'Use only words you can spell with confidence.'], rule: 'If unsure how to spell it, use a simpler word.', drill: ['Spelling trainer', '#/trainers/spelling'] },

  // ---------- reading/listening objective ----------
  FIB_EMPTY: { title: 'Leaving blanks empty', skill: ['R', 'W'], cost: 2, tasks: ['RWFIB', 'RFIB'], why: 'No negative marking — an empty blank is a guaranteed 0.', fix: ['Always fill every blank, even with a guess.'], rule: 'Never leave a blank empty.', drill: ['R&W Fill in the Blanks ×5', '#/go/RWFIB/5'] },
  FIB_WORDFORM: { title: 'Right word, wrong form (noun/verb/adjective/tense)', skill: ['R', 'W'], cost: 2, tasks: ['RWFIB', 'RFIB'],
    why: 'Fill-in-the-blank options often share a root (absorb / absorption / absorbing). Grammar decides.',
    fix: ['After a/the/adjective → NOUN.', 'After to / modal → base VERB.', 'Before a noun → ADJECTIVE; before a verb/adjective → ADVERB.', 'Check tense and singular/plural with the subject.'], rule: 'Before choosing, ask: what part of speech does this gap need?', drill: ['R&W Fill in the Blanks ×10', '#/go/RWFIB/10'] },
  FIB_MEANING: { title: 'Wrong meaning / collocation in blanks', skill: ['R', 'W'], cost: 2, tasks: ['RWFIB', 'RFIB'],
    why: 'Many blanks are fixed collocations (play a role, pose a threat, keep pace with).',
    fix: ['Read the whole sentence, then the words after the gap.', 'Train collocations daily.', 'Review your personal FIB mistakes list below.'], rule: 'Read the full sentence + the words after the gap.', drill: ['Collocation trainer', '#/trainers/collocations'] },
  LFIB_SPELLING: { title: 'Spelling in Listening FIB', skill: ['L', 'W'], cost: 2, tasks: ['LFIB'], why: 'One wrong letter = 0 for that blank.', fix: ['Type the first letters while listening, complete after.', 'Check plural -s and double letters.'], rule: 'Exact spelling or no point.', drill: ['Spelling trainer', '#/trainers/spelling'] },
  LFIB_MISSED: { title: 'Missing words in Listening FIB', skill: ['L', 'W'], cost: 2, tasks: ['LFIB'], why: 'Missed blanks score 0.', fix: ['Read ahead during the 7-second preview.', 'Follow the transcript with your eyes so you know which gap is next.'], rule: 'Eyes on the next gap, fingers ready.', drill: ['Listening FIB ×3', '#/go/LFIB/3'] },
  WFD_SPELLING: { title: 'Spelling mistakes in dictation', skill: ['L', 'W'], cost: 3, tasks: ['WFD'], why: 'WFD is the biggest Writing+Listening task: a misspelled word scores 0.', fix: ['Learn your personal misspelled words list (below).', 'Proofread each sentence once before Next.'], rule: 'Re-read your dictation once before clicking Next.', drill: ['Spelling trainer', '#/trainers/spelling'] },
  WFD_PLURAL: { title: 'Dropping plural -s', skill: ['L', 'W'], cost: 2, tasks: ['WFD', 'LFIB'], why: 'Plural -s is easy to miss in fast speech and costs the whole word.', fix: ['Listen for the noun\'s ending; check "the results / many students" logic.', 'If the verb is plural ("are", "were"), the noun is plural.'], rule: 'Check every noun: one or many?', drill: ['Write From Dictation ×10', '#/go/WFD/10'] },
  WFD_TENSE: { title: 'Dropping -ed (tense)', skill: ['L', 'W'], cost: 2, tasks: ['WFD'], why: 'Past tense endings are short sounds that are easy to miss.', fix: ['After "has/have/was/were/been" the verb usually ends -ed.'], rule: 'Check verbs after has/have/was/were.', drill: ['Write From Dictation ×10', '#/go/WFD/10'] },
  WFD_SMALL: { title: 'Missing small words (a/the/of/to)', skill: ['L', 'W'], cost: 2, tasks: ['WFD'], why: 'Every word is a point — small words are free points.', fix: ['After typing, read the sentence: does it sound grammatical?', 'Add missing articles and prepositions.'], rule: 'Read it back: is it grammatical? Add a/the/of/to.', drill: ['Write From Dictation ×10', '#/go/WFD/10'] },
  WFD_MISSED: { title: 'Forgetting parts of the sentence', skill: ['L', 'W'], cost: 3, tasks: ['WFD'], why: 'Each missing word = 1 point lost.', fix: ['Start typing immediately — first letters of each word as you hear them.', 'Repeat the sentence silently once in your head.'], rule: 'Type while listening, not after.', drill: ['Write From Dictation ×10', '#/go/WFD/10'] },
  MCM_OVERSELECT: { title: 'Over-selecting in multiple-answer MCQ', skill: ['R', 'L'], cost: 1, tasks: ['RMCMA', 'LMCMA'], why: 'Wrong options cost −1 each.', fix: ['Choose only options you are sure of — usually 1–2.'], rule: 'When in doubt, leave it out.', drill: ['Reading MCMA ×3', '#/go/RMCMA/3'] },
  MC_WRONG: { title: 'Wrong multiple-choice answers', skill: ['R', 'L'], cost: 1, tasks: ['RMCSA', 'LMCSA', 'SMW', 'RMCMA', 'LMCMA'], why: 'Low-value tasks — don\'t waste time here.', fix: ['Read the question first, then scan for its paraphrase.', 'Avoid extreme options (always/never/only).'], rule: 'Max 2 minutes per MCQ.', drill: ['Reading MCSA ×3', '#/go/RMCSA/3'] },
  HCS_DETAIL: { title: 'Choosing a summary with one detail', skill: ['L', 'R'], cost: 1, tasks: ['HCS'], why: 'The right summary covers the WHOLE recording.', fix: ['Eliminate options with wrong details or extreme claims.'], rule: 'Pick the option that covers everything.', drill: ['Highlight Correct Summary ×3', '#/go/HCS/3'] },
  RO_FIRST: { title: 'Wrong first sentence in Re-order', skill: ['R'], cost: 1, tasks: ['RO'], why: 'A wrong opener breaks the chain.', fix: ['The opener introduces the topic: no pronoun, no "however/therefore", often a general statement.'], rule: 'First sentence = independent, general.', drill: ['Re-order Paragraphs ×3', '#/go/RO/3'] },
  RO_PAIRS: { title: 'Broken sentence pairs', skill: ['R'], cost: 2, tasks: ['RO'], why: 'Each correct adjacent pair = 1 point.', fix: ['Link "a study" → "the study", names → pronouns, dates in order, "However" after the contrasting idea.'], rule: 'Build pairs, not the whole order at once.', drill: ['Re-order Paragraphs ×3', '#/go/RO/3'] },
  HIW_FALSE: { title: 'Clicking correct words in HIW', skill: ['L', 'R'], cost: 2, tasks: ['HIW'], why: 'Each wrong click is −1.', fix: ['Click only when the sound is clearly different.'], rule: 'Not sure? Don\'t click.', drill: ['Highlight Incorrect Words ×3', '#/go/HIW/3'] },
  HIW_MISSED: { title: 'Missing incorrect words in HIW', skill: ['L', 'R'], cost: 2, tasks: ['HIW'], why: 'Each found word = +1.', fix: ['Move the mouse pointer word-by-word with the audio.'], rule: 'Pointer follows the voice.', drill: ['Highlight Incorrect Words ×3', '#/go/HIW/3'] },
  EMPTY: { title: 'No response given', skill: ['W', 'L', 'R'], cost: 3, tasks: [], why: 'An empty answer is always 0.', fix: ['Always write something — partial answers score.'], rule: 'Never submit an empty answer.', drill: ['Weak-Spot Drill', '#/drill'] },
  OTHER: { title: 'Other issues', skill: [], cost: 1, tasks: [], why: '', fix: [], rule: '', drill: ['Practice', '#/practice'] },
};

const SKILL_WEIGHT = { W: 1.6, S: 1.3, R: 1, L: 1 }; // Writing & Speaking are the gap skills

// attempts: newest first. Returns patterns sorted by severity (active first).
export function analyse(attempts, windowSize = 20) {
  const recent = attempts.slice(0, windowSize);
  const map = {};
  recent.forEach((a, idx) => {
    const inThis = new Set();
    for (const r of a.results || []) for (const iss of r.issues || []) {
      const code = issueCode(iss);
      if (code === 'OTHER') continue;
      map[code] ??= { code, count: 0, attemptIdx: new Set(), types: new Set(), examples: [], data: [], lastIdx: idx, recentCount: 0 };
      const m = map[code];
      m.count++; m.attemptIdx.add(idx); m.types.add(r.type);
      const ex = iss.msg || String(iss); if (m.examples.length < 4 && !m.examples.includes(ex)) m.examples.push(ex);
      if (iss.data) m.data.push(iss.data);
      if (idx < 3) m.recentCount++;
      inThis.add(code);
    }
  });
  return Object.values(map).map(m => {
    const p = PATTERNS[m.code] || PATTERNS.OTHER;
    const types = new Set([...(p.tasks || []), ...m.types]);
    const withTask = recent.map((a, i) => (a.results || []).some(r => types.has(r.type)) ? i : -1).filter(i => i >= 0).slice(0, 2);
    const fixed = withTask.length === 2 && withTask.every(i => !m.attemptIdx.has(i));
    const attemptsN = m.attemptIdx.size;
    const sw = Math.max(1, ...(p.skill || []).map(k => SKILL_WEIGHT[k] || 1));
    const severity = (fixed ? 0.2 : 1) * (p.cost || 1) * sw * (attemptsN + m.count * 0.3);
    return { ...p, code: m.code, count: m.count, attempts: attemptsN, recurring: attemptsN >= 2, fixed, recentCount: m.recentCount,
      types: [...m.types], examples: m.examples, data: m.data, severity, lastIdx: m.lastIdx };
  }).sort((a, b) => (a.fixed - b.fixed) || b.severity - a.severity);
}

// Personal spelling list from dictation, LFIB and writing mistakes.
export function personalSpelling(attempts) {
  const map = {};
  for (const a of attempts.slice(0, 40)) for (const r of a.results || []) for (const i of r.issues || []) {
    if (!['WFD_SPELLING', 'WFD_PLURAL', 'WFD_TENSE', 'LFIB_SPELLING', 'SPELLING'].includes(i.code) || !i.data?.right) continue;
    const k = i.data.right.toLowerCase();
    map[k] ??= { right: k, wrongs: new Set(), count: 0 };
    map[k].count++; if (i.data.wrong) map[k].wrongs.add(i.data.wrong);
  }
  return Object.values(map).map(x => ({ ...x, wrongs: [...x.wrongs] })).sort((a, b) => b.count - a.count);
}

// Personal fill-in-the-blank mistakes (word form / collocation) for review.
export function personalFIB(attempts) {
  const seen = new Set(); const out = [];
  for (const a of attempts.slice(0, 40)) for (const r of a.results || []) for (const i of r.issues || []) {
    if (!['FIB_WORDFORM', 'FIB_MEANING', 'FIB_EMPTY'].includes(i.code) || !i.data?.ctx) continue;
    if (seen.has(i.data.ctx)) continue; seen.add(i.data.ctx);
    out.push({ code: i.code, ...i.data });
  }
  return out;
}

// Active patterns relevant to a task type — shown as "watch out" reminders before practice items.
export function remindersFor(type, attempts) {
  return analyse(attempts).filter(p => !p.fixed && (p.tasks?.includes(type) || p.types.includes(type)) && p.code !== 'EMPTY').slice(0, 2);
}
