# PTE Preparation Site — Design

## Intent
A practice website for one candidate (the owner's brother, Sydney) who needs **Superior English (20 points)** for Australian PR.
Targets for PTE Academic tests taken on/after 7 Aug 2025 (Home Affairs, LIN 25/016):
**Listening 69 · Reading 70 · Writing 85 · Speaking 88**, all in one sitting.
Best result so far: L79 R73 S85 W71 → gaps: **Writing +14, Speaking +3**.

## Goals
- Simulate the real PTE Academic (22 question types, real order, real timings, one-play audio in mocks).
- Practice any single task type or a whole skill (e.g. "Writing only") as many times as he likes.
- Unlimited mocks: Mock #N is a seeded random draw from the question bank.
- Submit → **Evaluate** (scores per item / skill / overall / points band) → **Summarise** (what went wrong, how to fix it, tricks, templates, how to learn it).
- Home page **Superior meter**: per-skill gauges vs targets, updated after every attempt.
- 2-week plan, weak-spot drill, templates & tricks, spelling/collocation trainers, score→points calculator, history.
- Interactive 3D, colourful home; plain PTE-like exam screen.

## Non-goals / anti-goals
- Not Pearson's real algorithm. Scores are **estimates**; objective tasks are exact, speaking/writing use rubric heuristics.
- No backend, no accounts, no paid APIs. Must run as static files on GitHub Pages.
- No copied test content: all questions are original.

## Approaches considered
1. **Static site (HTML/CSS/ES modules + Three.js CDN)** — chosen: zero build, free hosting on Pages, easy to edit.
2. React/Vite SPA — nicer DX but needs a build/deploy action; no benefit for one user.
3. Site + AI grading API — best writing/speaking feedback, but needs a key and server; rejected for now.

## Key decisions (Claude's calls)
- Listening audio via browser text-to-speech; speaking captured with Web Speech recognition (Chrome) + MediaRecorder playback; typed-transcript fallback.
- Progress in localStorage (per device).
- Skill score = 10 + 80 × weighted item ratio, using an approximate integrated-skills matrix.
