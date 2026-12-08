# PTE Preparation Implementation Plan

**Goal:** Static PTE Academic simulator with evaluation, summaries and a Superior meter.
**Architecture:** ES modules, hash router, pure scoring module (node-tested), question bank as JS data, runner renders each task type.
**Tech Stack:** HTML, CSS, vanilla JS modules, Three.js (jsDelivr), Web Speech API.
**Spec:** docs/superpowers/specs/2026-12-09-pte-preparation-design.md

## Global Constraints
- Targets: L69 R70 W85 S88 (Superior, 20 pts); Proficient L58 R59 W69 S76; Competent L47 R48 W51 S54.
- Runs from `index.html` on GitHub Pages; no build step.

## Review Focus
- Browser without speech recognition (Safari/Firefox) → typed fallback, never a dead end.
- Empty/blank submission → scores 0 with a clear "no response" issue, no crash.
- Essay outside 200–300 words / SWT not one sentence → form = 0 as in PTE.
- localStorage empty or corrupted → app starts fresh.
- Leaving mid-exam → partial attempt can still be submitted.

### Task 1: Scoring engine (`js/scoring.js`, `tests/scoring.test.mjs`)
Produces: `score(type, item, response) -> {ratio, raw, max, traits, issues, answer}`, `skillScores(results)`, `band(skills)`.
### Task 2: Question bank (`js/bank/*.js`) + generator (`js/generate.js`)
Produces: `buildItems(type, rng, n)`, `buildMock(n, length)`, `buildSkillTest(skill, rng)`.
### Task 3: Runner + views + 3D (`js/runner.js`, `js/views.js`, `js/bg3d.js`, `js/speech.js`, `js/store.js`, `css/style.css`, `index.html`)
### Task 4: Verify in headless Chrome, push, enable Pages.
