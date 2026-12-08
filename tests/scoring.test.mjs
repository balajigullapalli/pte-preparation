import test from 'node:test';
import assert from 'node:assert/strict';
import { score, skillScores, band, grammarIssues, wordCount } from '../js/scoring.js';

test('WFD counts matched words and flags misspellings', () => {
  const item = { text: 'Students must submit their assignments before the deadline.' };
  const r = score('WFD', item, { text: 'students must submit their assignmets before deadline' });
  assert.equal(r.max, 8);
  assert.equal(r.raw, 6);
  assert.ok(r.issues.some(i => /assignments/.test(i)));
});

test('MCMA gives +1/-1 with floor 0', () => {
  const item = { options: ['a','b','c','d'], answers: [0, 2] };
  assert.equal(score('RMCMA', item, { selected: [0, 1] }).raw, 0);
  assert.equal(score('RMCMA', item, { selected: [0, 2] }).raw, 2);
  assert.equal(score('RMCMA', item, { selected: [1, 3] }).raw, 0);
});

test('Reorder scores adjacent pairs', () => {
  const item = { sentences: ['a','b','c','d'] };
  assert.equal(score('RO', item, { order: [0,1,2,3] }).raw, 3);
  assert.equal(score('RO', item, { order: [0,1,3,2] }).raw, 1);
});

test('Essay outside 200-300 words gets form 0 and warning', () => {
  const item = { prompt: 'Technology in education', keywords: ['technology','education'] };
  const r = score('WE', item, { text: 'Technology helps education. '.repeat(20) });
  assert.equal(r.traits.Form, 0);
  assert.ok(r.issues.some(i => /200/.test(i)));
});

test('SWT must be one sentence', () => {
  const item = { text: 'x', keywords: ['climate','farmers'] };
  const r = score('SWT', item, { text: 'Climate change hurts farmers. It is bad.' });
  assert.equal(r.raw, 0);
});

test('empty response never crashes and scores 0', () => {
  for (const t of ['RA','DI','SWT','WE','SST','WFD','RWFIB','HIW','RO','LMCSA']) {
    const r = score(t, { text: 'a b', keywords: ['a'], sentences: ['a','b'], blanks: [{ answer: 'x' }], words: ['a'], wrongIdx: [0], options: ['a'], answer: 0 }, {});
    assert.equal(r.raw, 0, t);
  }
});

test('grammar heuristics catch common errors', () => {
  const issues = grammarIssues('people is happy and i think there informations are usefull.');
  assert.ok(issues.length >= 3);
});

test('skillScores and band', () => {
  const results = [
    { type: 'WFD', ratio: 1 }, { type: 'RS', ratio: 1 }, { type: 'RA', ratio: 1 }, { type: 'RWFIB', ratio: 1 },
  ];
  const s = skillScores(results);
  assert.equal(s.L, 90); assert.equal(s.W, 90);
  assert.equal(band({ L: 70, R: 71, W: 86, S: 89 }).points, 20);
  assert.equal(band({ L: 79, R: 73, W: 71, S: 85 }).points, 10);
  assert.equal(band({ L: 82, R: 73, W: 63, S: 79 }).points, 0);
  assert.equal(wordCount('  one two  three '), 3);
});
