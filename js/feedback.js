// Strategy library ("tricks & cheat codes") per task type + the Summarise engine.
import { TASKS, TARGETS, SKILLS } from './tasks.js';
import { issueText } from './scoring.js';

export const TIPS = {
  PI: { strategy: 'Unscored, but it calms your nerves and tests the mic. Speak naturally for ~25 seconds.', tricks: ['Use it as a microphone check: speak at normal volume, mic 2 fingers from your mouth, slightly to the side.'], template: 'Hello, my name is ___. I am from ___ and I currently live in Sydney. I work as ___. In my free time I enjoy ___. I am taking PTE Academic because I am applying for permanent residency in Australia. Thank you.', learn: [] },
  RA: { strategy: 'Biggest speaking task (6–7 items). Fluency and pronunciation matter more than perfection.',
    tricks: ['Use the 35s prep: read silently once, mark pauses at commas/full stops, practise tricky words in your head.', 'Start speaking within 1 second of the tone. Silence > 3s closes the mic.', 'Never go back to correct a word — a re-start costs more fluency than the mistake.', 'Pause only at punctuation (short at commas, a little longer at full stops). Group words into "chunks" of 3–5.', 'Keep a steady 130–150 words/min "news-reader" pace. Not too fast!', 'Finish word endings clearly: -ed, -s, -t, -th.'],
    template: null, learn: ['Shadow BBC/ABC news for 10 min daily: play a sentence, pause, copy the rhythm.', 'Record yourself here, then compare the transcript with the text — every red word is a pronunciation target.'] },
  RS: { strategy: 'Very high value: 10–12 items feeding Speaking AND Listening.',
    tricks: ['Listen for the MEANING and rhythm, not single words — "chunk" it into 2–3 parts in your head.', 'Start speaking immediately after the beep, copying the speaker\'s intonation.', 'If you forget the end, say what you remember fluently — 50% in order still scores; silence scores 0.', 'Don\'t write notes for RS; it slows your recall.'],
    template: null, learn: ['Daily: 20 sentences in the Repeat Sentence practice. Target 100% word match on at least 15.'] },
  DI: { strategy: 'Use a fixed structure. Fluency + content keywords (title, highest, lowest, trend, conclusion).',
    tricks: ['25s prep: find TITLE, 2 biggest/highest values, lowest value, trend, and one conclusion.', 'Speak 35–38 seconds, don\'t stop. Numbers can be rounded ("around 1,400").', 'Never say "I don\'t know" — describe colours/labels if the image is unclear.'],
    template: 'The [bar chart] illustrates information about [TITLE]. Overall, [X] has the highest value, at about [number], whereas [Y] has the lowest, at roughly [number]. In addition, [Z] is also significant, at around [number]. There is a clear [upward/downward] trend from [start] to [end]. In conclusion, the [chart] provides important information about [TITLE].',
    learn: ['Do 5 images a day with the template until you can speak 35s without stopping.'] },
  RL: { strategy: 'Take notes of nouns/keywords. Content comes from key points; fluency from not stopping.',
    tricks: ['Write only keywords (nouns, numbers, names) — about 10–15 words.', 'Use a template so your mouth knows the frame while your brain inserts keywords.', 'Speak 35–38 seconds. Mention 4–5 keywords from the lecture.'],
    template: 'The speaker was talking about [TOPIC]. He/She first mentioned [keyword 1] and [keyword 2]. Then, the speaker discussed [keyword 3], explaining that [keyword 4]. Furthermore, [keyword 5] was also highlighted. In conclusion, the lecture provided important information about [TOPIC].',
    learn: ['Listen to 2-minute TED-Ed clips, note 10 keywords, retell in 40 seconds.'] },
  ASQ: { strategy: 'One word or short phrase is enough. Quick and clear.', tricks: ['Answer immediately — don\'t repeat the question.', 'If unsure, guess something — a wrong answer costs nothing extra.'], template: null, learn: ['Learn common categories: professions, body parts, science instruments, shapes, time.'] },
  SGD: { strategy: 'New task (2024). Summarise WHO said WHAT and the CONCLUSION. ~90–110s of speech.',
    tricks: ['Note-taking grid: Topic | A says | B says | C says | Agreement/conclusion.', 'Mention every speaker\'s main point plus the final agreement.', 'Use reporting verbs: argued, pointed out, raised a concern, suggested, agreed.'],
    template: 'The group discussed [TOPIC]. The first speaker argued that [point A]. However, the second speaker raised a concern that [point B]. The third speaker suggested [point C]. Eventually, they agreed that [conclusion]. Overall, the discussion highlighted both the benefits and the challenges of [TOPIC].',
    learn: ['Practise with podcasts that have 2–3 hosts; pause after 2 minutes and summarise each person.'] },
  RTS: { strategy: 'New task (2024). Respond appropriately AND politely, covering every point in the situation.',
    tricks: ['Structure: greet → state the problem → apologise/thank → propose a solution → close politely.', 'Speak to the person directly ("Hi Sam, …"), not about them.', 'Use polite modals: "Would it be possible…", "Could we…", "I\'d really appreciate…".'],
    template: 'Hi [name], I hope you\'re well. I wanted to talk to you about [situation]. I\'m really sorry / Thank you for [X]. Would it be possible to [solution]? Alternatively, I could [option 2]. Please let me know what works best for you. Thanks so much.',
    learn: ['Make a list of 10 everyday problems (work, uni, neighbours) and answer each in 40s.'] },
  SWT: { strategy: 'ONE sentence, 5–75 words (aim 30–50). Main idea + key supporting points.',
    tricks: ['Cheat structure: [Main idea] + , which/while/although + [supporting idea] + ; and + [conclusion].', 'Copy key nouns from the text; change little — grammar errors cost more than paraphrasing gains.', 'Exactly ONE full stop at the end. No bullet points, no "and also" chains of 5 clauses.', 'Check: capital first letter, one full stop, commas before "which/while", no spelling mistakes.'],
    template: '[Topic sentence idea], which [key point 2], while [key point 3], and [conclusion/key point 4].',
    learn: ['Do 2 SWT per day for 14 days; compare with the model answer.'] },
  WE: { strategy: 'Writing +14 needed — the essay is the biggest single writing item. Score = form, content, structure, grammar, range, vocabulary, spelling.',
    tricks: ['Write 240–270 words in 4 paragraphs with a blank line between them.', 'Repeat the prompt\'s keywords in intro, each body paragraph and conclusion.', 'Use the memorised template: it gives you structure + linking words for free (Development & coherence).', 'One example per body paragraph ("For instance, in Australia…").', 'Use 4–5 complex sentences (which / although / whereas / not only… but also).', 'Leave 3 minutes to proofread: spelling, articles (a/an/the), plurals, subject-verb agreement.', 'Turn off "creative" — simple correct sentences beat ambitious broken ones.'],
    template: 'In today\'s world, [topic keyword] has become a highly debated issue. While some people believe that [view 1], others argue that [view 2]. This essay will discuss both perspectives before explaining why I believe [your opinion].\n\nOn the one hand, there are several reasons why [view 1]. Firstly, [reason]. Furthermore, [reason/explanation]. For instance, [example]. Consequently, [result].\n\nOn the other hand, it can be argued that [view 2]. This is mainly because [reason]. Moreover, [reason]. For example, [example], which clearly demonstrates that [point].\n\nIn conclusion, although [view 2] has some merit, I firmly believe that [view 1/your opinion] because [main reason]. Therefore, [recommendation for governments/individuals].',
    learn: ['Memorise the template this week (write it from memory 5 times).', 'Write one timed essay per day; fix every red issue before writing the next one.', 'Build a 30-word academic vocabulary list (significant, crucial, consequently, substantial, mitigate, foster…).'] },
  RWFIB: { strategy: 'Contributes to Reading AND Writing. Grammar + collocation decide most answers.',
    tricks: ['Check the word class: after "the/a" → noun; after "to" → verb; before a noun → adjective.', 'Check singular/plural and tense with the subject.', 'Collocations: "play a role", "pose a threat", "strike a balance", "keep pace with".', 'Read the whole sentence, not just the gap.'],
    template: null, learn: ['Learn 10 collocations a day in the Collocations trainer.'] },
  RMCMA: { strategy: 'Negative marking (−1 per wrong option). Low value — don\'t over-invest time.', tricks: ['Tick only options you are SURE about — usually 1 or 2 is safe.', 'Spend max 2 minutes; save time for RWFIB/RFIB.'], template: null, learn: [] },
  RO: { strategy: 'Scored by correct adjacent pairs.', tricks: ['First sentence: introduces a topic, no pronouns (this/they/it), no connectors (however/therefore).', 'Find pairs: "a study" → "the study"; names → pronouns; timeline years; "however" follows the idea it contrasts.', 'Even if unsure of the first sentence, get the pairs right — pairs carry the points.'], template: null, learn: [] },
  RFIB: { strategy: 'Pure Reading. Drag words into blanks — collocation and grammar again.', tricks: ['Fill the easiest blanks first to shrink the options.', 'There are extra (distractor) words — not every word is used.'], template: null, learn: [] },
  RMCSA: { strategy: 'Low value; answer within 1.5 minutes.', tricks: ['Read the question first, then scan for the paraphrase in the text.', 'Avoid options with extreme words (always, never, all) unless the text says so.'], template: null, learn: [] },
  SST: { strategy: 'Listening + Writing. 50–70 words, main idea + 3–4 key points.',
    tricks: ['Take keyword notes (nouns, numbers).', 'Template: "The speaker discussed X. First, … Furthermore, … Finally, … In conclusion, …"', 'Count words (the app shows a counter in the real test too). Proofread spelling!'],
    template: 'The speaker discussed [TOPIC]. Firstly, he/she explained that [key point 1]. Furthermore, [key point 2], and [key point 3]. Finally, the speaker highlighted that [key point 4]. In conclusion, [main message].',
    learn: ['Practise 1 SST daily with a 10-minute timer.'] },
  LMCMA: { strategy: 'Negative marking. Low value.', tricks: ['Choose only what you clearly heard; read options during the 7-second preview.'], template: null, learn: [] },
  LFIB: { strategy: 'Listening + Writing. Spelling must be EXACT.', tricks: ['Type the first 2–3 letters of each missing word while listening, complete after.', 'Check plural -s and spelling before moving on.'], template: null, learn: ['Spelling trainer: 15 words a day.'] },
  HCS: { strategy: 'Pick the option covering the WHOLE recording, not one detail.', tricks: ['Eliminate options with wrong details or extreme claims.', 'Note the topic + 3 main points while listening.'], template: null, learn: [] },
  LMCSA: { strategy: 'Low value; trust the main idea.', tricks: ['Read the question in the preview time.'], template: null, learn: [] },
  SMW: { strategy: 'Predict the logical ending from the topic and last sentence.', tricks: ['Focus on the last 15 seconds — the answer completes that idea.'], template: null, learn: [] },
  HIW: { strategy: 'Listening + Reading, high value per item. −1 for wrong clicks.',
    tricks: ['Move your mouse pointer along each word as you hear it.', 'Click the moment a word differs; don\'t go back to "check".', 'If unsure, don\'t click.'], template: null, learn: [] },
  WFD: { strategy: 'THE most important task for Listening AND Writing (3–4 items). Every correct word = 1 point.',
    tricks: ['Type immediately as you hear — even first letters, then fix.', 'Write every word, including a/the/of/to.', 'Check plural -s, past tense -ed, and spelling — a misspelled word scores 0.', 'Capital letter + full stop are not scored, but they don\'t hurt.', 'Memory hack: repeat the sentence silently in your head once after the audio.'],
    template: null, learn: ['Do 20 WFD a day. Target: 100% on 16/20.', 'Practise spelling of academic words in the Spelling trainer.'] },
};

// How each skill is improved fastest (used by Summarise).
export const SKILL_ADVICE = {
  W: 'Writing is driven by WFD, Essay, SWT, SST, RWFIB and LFIB. The fastest gains: perfect WFD (spelling!), essay template with 4 paragraphs and zero grammar errors, SWT one-sentence formula.',
  S: 'Speaking is driven by Read Aloud, Repeat Sentence, Describe Image and Re-tell Lecture. The fastest gains: start within 1s, never stop or self-correct, steady pace, use templates for DI/RL/SGD/RTS.',
  R: 'Reading is driven by RWFIB, RFIB, Re-order and HIW. Learn collocations and grammar word-class rules.',
  L: 'Listening is driven by WFD, Repeat Sentence, HIW, SST and LFIB. Train dictation daily.',
};

export function summarise(results, skills) {
  const byType = {};
  for (const r of results) {
    if (TASKS[r.type]?.unscored) continue;
    byType[r.type] ??= { type: r.type, n: 0, sum: 0, issues: {} };
    const b = byType[r.type]; b.n++; b.sum += r.ratio;
    for (const iss of r.issues || []) { const i = issueText(iss); const k = (iss.code || '') + i.replace(/"[^"]*"/g, '…').replace(/\d+/g, '#').slice(0, 60); b.issues[k] ??= { text: i, count: 0 }; b.issues[k].count++; }
  }
  const types = Object.values(byType).map(b => ({ ...b, avg: b.sum / b.n, top: Object.values(b.issues).sort((a, z) => z.count - a.count).slice(0, 4) }))
    .map(b => ({ ...b, priority: (1 - b.avg) * Object.values(TASKS[b.type].skills).reduce((a, c) => a + c, 0) * b.n }))
    .sort((a, b) => b.priority - a.priority);
  const sup = TARGETS.superior;
  const gaps = Object.keys(skills).map(k => ({ k, name: SKILLS[k], score: skills[k], target: sup[k], gap: sup[k] - skills[k] })).sort((a, b) => b.gap - a.gap);
  return { types, gaps };
}
