// PTE Academic task-type catalogue: order, timings and approximate skill contributions.
// Times are seconds. Skill weights approximate PTE's integrated scoring (not Pearson's exact matrix).

export const TARGETS = {
  superior:   { L: 69, R: 70, W: 85, S: 88, points: 20, name: 'Superior' },
  proficient: { L: 58, R: 59, W: 69, S: 76, points: 10, name: 'Proficient' },
  competent:  { L: 47, R: 48, W: 51, S: 54, points: 0,  name: 'Competent' },
};

export const SKILLS = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' };

export const TASKS = {
  PI:    { name: 'Personal Introduction', section: 'SW', kind: 'speak', prep: 25, time: 30, skills: {}, unscored: true },
  RA:    { name: 'Read Aloud', section: 'SW', kind: 'speak', prep: 35, time: 40, skills: { S: 1, R: 0.5 } },
  RS:    { name: 'Repeat Sentence', section: 'SW', kind: 'speak', prep: 0, time: 15, skills: { S: 1, L: 0.6 } },
  DI:    { name: 'Describe Image', section: 'SW', kind: 'speak', prep: 25, time: 40, skills: { S: 1 } },
  RL:    { name: 'Re-tell Lecture', section: 'SW', kind: 'speak', prep: 10, time: 40, skills: { S: 1, L: 0.5 } },
  ASQ:   { name: 'Answer Short Question', section: 'SW', kind: 'speak', prep: 0, time: 10, skills: { S: 0.3, L: 0.3 } },
  SGD:   { name: 'Summarize Group Discussion', section: 'SW', kind: 'speak', prep: 10, time: 120, skills: { S: 1, L: 0.5 } },
  RTS:   { name: 'Respond to a Situation', section: 'SW', kind: 'speak', prep: 20, time: 40, skills: { S: 1, L: 0.4 } },
  SWT:   { name: 'Summarize Written Text', section: 'SW', kind: 'write', time: 600, skills: { W: 1, R: 0.5 } },
  WE:    { name: 'Write Essay', section: 'SW', kind: 'write', time: 1200, skills: { W: 1.5 } },
  RWFIB: { name: 'Reading & Writing: Fill in the Blanks', section: 'R', kind: 'dropdown', skills: { R: 1, W: 0.6 } },
  RMCMA: { name: 'Reading: Multiple Choice, Multiple Answers', section: 'R', kind: 'mcm', skills: { R: 0.5 } },
  RO:    { name: 'Re-order Paragraphs', section: 'R', kind: 'order', skills: { R: 0.7 } },
  RFIB:  { name: 'Reading: Fill in the Blanks', section: 'R', kind: 'drag', skills: { R: 1 } },
  RMCSA: { name: 'Reading: Multiple Choice, Single Answer', section: 'R', kind: 'mcs', skills: { R: 0.3 } },
  SST:   { name: 'Summarize Spoken Text', section: 'L', kind: 'write', time: 600, skills: { L: 0.8, W: 0.8 } },
  LMCMA: { name: 'Listening: Multiple Choice, Multiple Answers', section: 'L', kind: 'mcm', skills: { L: 0.5 } },
  LFIB:  { name: 'Listening: Fill in the Blanks', section: 'L', kind: 'typeblanks', skills: { L: 0.8, W: 0.5 } },
  HCS:   { name: 'Highlight Correct Summary', section: 'L', kind: 'mcs', skills: { L: 0.3, R: 0.3 } },
  LMCSA: { name: 'Listening: Multiple Choice, Single Answer', section: 'L', kind: 'mcs', skills: { L: 0.3 } },
  SMW:   { name: 'Select Missing Word', section: 'L', kind: 'mcs', skills: { L: 0.3 } },
  HIW:   { name: 'Highlight Incorrect Words', section: 'L', kind: 'hiw', skills: { L: 0.8, R: 0.6 } },
  WFD:   { name: 'Write From Dictation', section: 'L', kind: 'type', skills: { L: 1.2, W: 1.2 } },
};

export const ORDER = ['RA','RS','DI','RL','ASQ','SGD','RTS','SWT','WE','RWFIB','RMCMA','RO','RFIB','RMCSA','SST','LMCMA','LFIB','HCS','LMCSA','SMW','HIW','WFD'];

// Items per type for a full-length and a quick mock.
export const MOCK_COUNTS = {
  full:  { RA:6, RS:10, DI:5, RL:2, ASQ:5, SGD:2, RTS:2, SWT:2, WE:1, RWFIB:5, RMCMA:1, RO:2, RFIB:4, RMCSA:1, SST:1, LMCMA:1, LFIB:2, HCS:1, LMCSA:1, SMW:1, HIW:2, WFD:3 },
  quick: { RA:2, RS:3, DI:2, RL:1, ASQ:2, SGD:1, RTS:1, SWT:1, WE:1, RWFIB:2, RMCMA:1, RO:1, RFIB:2, RMCSA:1, SST:1, LMCMA:1, LFIB:1, HCS:1, LMCSA:1, SMW:1, HIW:1, WFD:2 },
};

export const SECTION_TIME = { R: 30 * 60, L: 25 * 60 }; // section clocks in mocks (SST has its own 10 min)
export const SECTION_NAMES = { SW: 'Part 1: Speaking & Writing', R: 'Part 2: Reading', L: 'Part 3: Listening' };

// One-skill tests: only that skill's own tasks, one continuous section, ends with Submit.
export const SKILL_TESTS = {
  W: { SWT: 2, WE: 1, SST: 1, WFD: 5 },
  S: { RA: 3, RS: 5, DI: 2, RL: 1, ASQ: 3, SGD: 1, RTS: 1 },
  R: { RWFIB: 4, RMCMA: 1, RO: 2, RFIB: 3, RMCSA: 1 },
  L: { SST: 1, LMCMA: 1, LFIB: 2, HCS: 1, LMCSA: 1, SMW: 1, HIW: 2, WFD: 3 },
};
export const SKILL_TEST_NAMES = { W: 'Writing test', S: 'Speaking test', R: 'Reading test', L: 'Listening test' };
