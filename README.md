# 🎯 PTE Superior Prep

A free PTE Academic simulator built for one goal: **Superior English (20 points) for Australian PR**.

**Targets for tests taken on or after 7 Aug 2025:** Listening **69** · Reading **70** · Writing **85** · Speaking **88**. All four scores must come from one sitting.

Live site (after GitHub Pages is on): **https://balajigullapalli.github.io/pte-preparation/**

## What's inside
| Page | What it does |
|---|---|
| **Home** | Interactive 3D page and the **Superior Meter**. It has 4 gauges with target markers, a % progress bar to Superior, and your predicted points band. The meter updates after every attempt. |
| **Mock Tests** | Unlimited mocks: Mock #N is always the same seeded test. **Full** mocks take about 2 hours and follow the real order and timings. **Quick** mocks take about 45 minutes. Audio plays once and each part has its own section clock. |
| **One-skill tests** | Pick ONE task (e.g. just the essay) and submit it on its own, or take the full set for that skill. Submit is available on every question; Next disappears on the last one. |
| **Practice** | Any of the 22 question types, ×1/3/5/10. Practice mode lets you replay audio and skip prep time. |
| **Evaluate** | Score for each question, each skill and overall, plus the points band. Shows your answer next to the correct or model answer, trait scores, and what went wrong. |
| **Summarise** | What went wrong, how to improve, tricks and cheat codes, templates and how to learn. Ranked by impact on your gap skills. |
| **My mistakes (coach)** | Spots **repeating mistake patterns** across all tests (50+ patterns: WFD plurals, small words, SWT form, essay structure, word-form errors in blanks, slow speech, pauses…). For each one: why it costs points, step-by-step fix, a **never-again rule**, and a one-click drill. Also builds a personal spelling list and fill-in-the-blank review list, and marks a mistake **fixed** once it stops appearing. |
| **In-practice reminders** | In practice mode, each question shows your own mistake patterns and their rules before you answer. |
| **Roadmap** | 6 steps from diagnosis to booking the real test, with the next action always on the home page. |
| **2-Week Plan** | 14 days with checkboxes and one-click links to each exercise. |
| **Tricks & Templates** | Strategy for every task, copy-ready templates and an exam-day checklist. |
| **Trainers** | Spelling (for WFD/LFIB), collocations (for RWFIB) and a template memoriser. |
| **Progress** | Score chart against targets, English-points calculator, real-score baseline. |
| **Light / dark** | Calm light theme by default; 🌙 toggle in the top bar. |

## How scoring works (please read)
- **Exact marking:** all objective tasks are marked exactly as PTE does. This covers FIBs, MCQs, re-order pairs, HIW (−1 for wrong clicks), and WFD (one point per word).
- **Estimated marking:** writing and speaking use PTE-style rubrics. Essay traits: content, form, development, grammar, range, vocabulary and spelling. Speaking traits: content, fluency and pronunciation. These are **estimates**, not Pearson's algorithm.
- **Speaking needs Chrome or Edge.** It uses the browser's speech recognition. Other browsers ask you to type what you said.
- **Listening audio** uses the browser's text-to-speech voices. Pick an English (Australian or British) voice in your OS for the most realistic accent.
- **Where data is saved:** progress is stored in the browser's localStorage on that device.

## Run locally
```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # scoring unit tests (Node 18+)
```

## Add questions
Edit `js/bank/*.js`. In passages, `[[answer|distractor|distractor|distractor]]` creates a blank. Lectures feed 8 listening and speaking task types automatically.

*All questions are original practice material and are not affiliated with Pearson. Confirm visa rules with Home Affairs or a registered migration agent.*
