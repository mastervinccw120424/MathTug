/* Rule and data tests. Optional, for developers: node tests/run-tests.js */
'use strict';
const assert = require('assert');
const bank = require('../js/questions_db.js');
const timer = require('../js/timer_controller.js');
const engineApi = require('../js/game_engine.js');
const A = require('../js/analytics_logger.js');
const rope = require('../js/rope_controller.js');
const diagrams = require('../js/diagrams.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.message); }
}

function setup(over) {
  let now = 0;
  const events = [];
  const clock = timer.createClock(() => now);
  const config = Object.assign({ mode: 'duel', stage: 'concept', difficultyMode: 'fixed', level: 'Easy', minutes: 5, format: 'mc',
    ids: { green: 'G1', yellow: 'Y1' }, members: { green: [], yellow: [] } }, over);
  let seed = 7;
  const engine = engineApi.create(config, { clock, questions: bank.QUESTIONS,
    random: () => (seed = (seed * 16807) % 2147483647) / 2147483647, emit: (t, d) => events.push([t, d]) });
  const wait = ms => { while (ms > 0) { const s = Math.min(100, ms); now += s; ms -= s; clock.tick(); } };
  const s = engine.state;
  const right = side => engine.submit(side, s.current.type === 'mc' ? s.current.q.answerText : String(s.current.q.answer));
  const wrong = side => engine.submit(side, s.current.type === 'mc'
    ? s.current.choices.find(c => c !== s.current.q.answerText && !s.current.wrong[side].includes(c)) : '999999');
  const next = () => wait(engineApi.TIMES.feedback + 100);
  engine.start();
  return { engine, s, config, events, clock, wait, right, wrong, next, count: t => events.filter(e => e[0] === t).length };
}

console.log('Question bank');
test('135 questions, unique IDs, every stage x level x competency has 3', () => {
  assert.strictEqual(bank.QUESTIONS.length, 135);
  assert.strictEqual(new Set(bank.QUESTIONS.map(q => q.id)).size, 135);
  for (const st of Object.keys(bank.STAGES)) for (const lv of ['Easy', 'Average', 'Difficult']) for (const c of [1, 2, 3])
    assert.strictEqual(bank.QUESTIONS.filter(q => q.stage === st && q.difficulty === lv && q.competency === c).length, 3, st + lv + c);
});
test('every question has 4 distinct choices incl. the key, steps, formula, drawable diagram', () => {
  for (const q of bank.QUESTIONS) {
    assert.strictEqual(new Set(q.choices).size, 4, q.id + ' choices ' + q.choices);
    assert(q.choices.includes(q.answerText), q.id);
    assert(q.explanation.length && q.formula, q.id);
    if (q.type === 'num') assert(Number.isFinite(q.answer), q.id);
    if (q.diagram) assert(/^<svg/.test(diagrams.render(q.diagram)) && !/NaN|undefined/.test(diagrams.render(q.diagram)), q.id + ' diagram');
  }
});
test('no question text repeats', () => {
  const seen = {};
  for (const q of bank.QUESTIONS) { const k = q.text + JSON.stringify(q.diagram); assert(!seen[k], q.id + ' repeats ' + seen[k]); seen[k] = q.id; }
});
test('numeric answers appear in their worked solution', () => {
  for (const q of bank.QUESTIONS.filter(q => q.unit !== '' && q.type)) {
    const text = q.explanation.join(' ').replace(/,/g, '');
    const forms = [String(q.answer), q.answer.toFixed(2)];
    assert(forms.some(f => text.includes(f)), q.id + ' ' + q.answer + ' not in: ' + text);
  }
});

console.log('Rules');
test('rope is clamped to -5..+5', () => {
  const r = rope.create(); r.pull('green', 9); assert.strictEqual(r.get(), -5); r.pull('yellow', 30); assert.strictEqual(r.get(), 5);
});
test('pull power: Easy 1, Average 2, Difficult 3', () => {
  for (const [level, n] of [['Easy', 1], ['Average', 2], ['Difficult', 3]]) {
    const g = setup({ level }); g.right('yellow'); assert.strictEqual(g.engine.rope.get(), n); assert.strictEqual(g.s.scores.yellow, n);
  }
});
test('only the first correct answer scores', () => {
  const g = setup(); assert.strictEqual(g.right('green').status, 'correct');
  assert.strictEqual(g.right('yellow').status, 'ignored'); assert.strictEqual(g.right('green').status, 'ignored');
  assert.deepStrictEqual(g.s.scores, { green: 1, yellow: 0 }); assert.strictEqual(g.s.attempts.length, 1);
});
test('wrong answer locks only that player for 3 seconds', () => {
  const g = setup(); g.wrong('green');
  assert.strictEqual(g.right('green').status, 'ignored'); g.wait(2900); assert.strictEqual(g.right('green').status, 'ignored');
  g.wait(200); assert.strictEqual(g.right('green').status, 'correct');
});
test('opponent can answer while a player is locked', () => {
  const g = setup(); g.wrong('green'); assert.strictEqual(g.right('yellow').status, 'correct');
});
test('unsolved 1v1 question expires and the next one loads', () => {
  const g = setup(); g.wait(engineApi.TIMES.question + 100); g.next(); assert.strictEqual(g.s.questionNo, 2); assert.strictEqual(g.s.phase, 'question');
});
test('third correct in a row gives +1 Power Pull, then the streak restarts', () => {
  const g = setup(); g.right('green'); g.next(); g.right('green'); g.next(); g.right('green');
  assert.strictEqual(g.s.scores.green, 4); assert.strictEqual(g.engine.rope.get(), -4); assert.strictEqual(g.s.streak.green, 0);
});
test('a wrong answer resets the streak', () => {
  const g = setup(); g.right('green'); g.next(); g.right('green'); g.next(); g.wrong('green'); assert.strictEqual(g.s.streak.green, 0);
});
test('fifth notch ends the match and clears every timer', () => {
  const g = setup({ level: 'Difficult' }); g.right('green'); g.next(); g.right('green');
  assert.strictEqual(g.s.phase, 'ended'); assert.strictEqual(g.s.result.winner, 'green'); assert.strictEqual(g.s.result.rope, -5);
  assert.strictEqual(g.clock.count(), 0); g.wait(600000); assert.strictEqual(g.count('end'), 1);
  assert.strictEqual(g.right('yellow').status, 'ignored');
});
test('team mode: only the team on turn may answer; Green starts, then Yellow', () => {
  const g = setup({ mode: 'team' }); assert.strictEqual(g.s.current.turn, 'green');
  assert.strictEqual(g.right('yellow').status, 'ignored'); g.right('green'); g.next(); assert.strictEqual(g.s.current.turn, 'yellow');
});
test('team mode: 20 s timeout passes a steal to the other team', () => {
  const g = setup({ mode: 'team' }); g.wait(19900); assert.strictEqual(g.s.current.turn, 'green'); g.wait(200);
  assert.strictEqual(g.s.current.turn, 'yellow'); assert(g.s.current.steal); assert(g.s.attempts[0].timedOut);
  g.right('yellow'); assert.strictEqual(g.engine.rope.get(), 1); assert(g.s.attempts[1].steal);
});
test('team mode: wrong then failed steal moves nothing and goes to the next question', () => {
  const g = setup({ mode: 'team' }); g.wrong('green'); g.wrong('yellow'); assert.strictEqual(g.s.phase, 'feedback');
  assert.strictEqual(g.engine.rope.get(), 0); g.next(); assert.strictEqual(g.s.questionNo, 2);
});
test('team representatives rotate and are recorded', () => {
  const g = setup({ mode: 'team', members: { green: ['g1', 'g2'], yellow: ['y1'] } });
  g.right('green'); g.next(); g.right('yellow'); g.next(); g.right('green');
  assert.deepStrictEqual(g.s.attempts.map(a => a.playerId), ['g1', 'y1', 'g2']);
});
test('pause freezes match, turn and lock timers; resume continues', () => {
  const g = setup({ mode: 'team' }); g.wait(5000); g.engine.pause(); g.wait(900000);
  assert.strictEqual(g.engine.matchRemaining(), 295000); assert.strictEqual(g.engine.turnRemaining(), 15000);
  assert.strictEqual(g.right('green').status, 'ignored'); g.engine.resume(); g.wait(14900); assert.strictEqual(g.s.current.turn, 'green');
  const d = setup(); d.wrong('green'); d.wait(1000); d.engine.pause(); d.wait(60000); assert.strictEqual(d.engine.lockRemaining('green'), 2000);
});
test('time up with a leader ends the match for the leader', () => {
  const g = setup(); g.right('yellow'); g.wait(300000);
  assert.strictEqual(g.s.result.winner, 'yellow'); assert.strictEqual(g.s.result.reason, 'time');
});
function toSudden(over) { const g = setup(over); g.wait(300000 + engineApi.TIMES.suddenIntro + 200); assert(g.s.suddenDeath); assert.strictEqual(g.s.phase, 'question'); return g; }
test('time up at the centre starts Sudden Death; first correct answer wins', () => {
  const g = toSudden(); g.right('yellow');
  assert.strictEqual(g.s.result.winner, 'yellow'); assert.strictEqual(g.s.result.reason, 'sudden-death'); assert.strictEqual(g.s.result.rope, 1);
});
test('Sudden Death with no winner goes to the teacher, who can ask again or decide', () => {
  const g = toSudden(); g.wrong('green'); assert.strictEqual(g.right('green').status, 'ignored'); g.wrong('yellow');
  assert.strictEqual(g.s.phase, 'decision'); g.engine.decide('again'); assert.strictEqual(g.s.phase, 'question');
  g.wait(engineApi.TIMES.sudden + 100); assert.strictEqual(g.s.phase, 'decision'); g.engine.decide('draw');
  assert.strictEqual(g.s.result.winner, 'draw'); assert.strictEqual(g.clock.count(), 0);
});
test('team Sudden Death: failed turn and failed steal go to the teacher', () => {
  const g = toSudden({ mode: 'team' }); g.wait(20100); g.wait(20100); assert.strictEqual(g.s.phase, 'decision');
});
test('manual end: leader wins, centre is a draw', () => {
  const a = setup(); a.right('green'); a.engine.endManual(); assert.strictEqual(a.s.result.winner, 'green');
  const b = setup(); b.engine.endManual(); assert.strictEqual(b.s.result.winner, 'draw');
});
test('progressive mode rises Easy -> Average -> Difficult', () => {
  const g = setup({ difficultyMode: 'progressive', mode: 'team' }); const seen = [];
  for (let i = 0; i < 8 && g.s.phase !== 'ended'; i++) { seen.push(g.s.current.q.difficulty); g.engine.skip(); }
  assert.deepStrictEqual(seen, ['Easy', 'Easy', 'Easy', 'Average', 'Average', 'Average', 'Difficult', 'Difficult']);
});
test('fixed level stays fixed and does not repeat before the pool is used', () => {
  const g = setup({ level: 'Average' }); const ids = [];
  for (let i = 0; i < 30; i++) { assert.strictEqual(g.s.current.q.difficulty, 'Average'); ids.push(g.s.current.q.id); g.engine.skip(); }
  assert.strictEqual(new Set(ids).size, 30);
});
test('typed answers: tolerance, commas, and invalid input without penalty', () => {
  const g = setup({ format: 'mixed' });
  while (g.s.current.type !== 'num') g.engine.skip();
  for (const bad of ['', '.', 'abc', '1.2.3']) assert.strictEqual(g.engine.submit('green', bad).status, 'invalid');
  assert.strictEqual(g.s.attempts.length, 0);
  assert.strictEqual(g.engine.submit('green', g.s.current.q.answer.toFixed(2)).status, 'correct');
  assert.strictEqual(engineApi.parseNumber('1,256'), 1256);
});

console.log('Analytics and CSV');
test('statistics, filters and CSV escaping', () => {
  const g = setup({ ids: { green: '=SUM(A1)', yellow: 'Y,"1"' } }); g.wait(2000); g.wrong('yellow'); g.wait(1000); g.right('green'); g.engine.endManual();
  const session = A.buildSession(g.config, g.s.result, new Date(2026, 11, 10, 9, 5, 0));
  const recs = A.filterRecords([session], {});
  const o = A.overall(recs);
  assert.deepStrictEqual([o.matches, o.attempted, o.correct, o.accuracy, o.avgMs], [1, 2, 1, 50, 2500]);
  const csv = A.toCSV(recs);
  assert.strictEqual(csv.trim().split('\r\n').length, 3);
  assert(csv.includes('"Y,""1"""')); assert(csv.includes("'=SUM(A1)"));
  assert.strictEqual(A.filterRecords([session], { from: '2026-12-11' }).length, 0);
  assert.strictEqual(A.filterRecords([session], { to: '2026-12-10', stage: 'concept' }).length, 1);
  assert.strictEqual(A.filterRecords([session], { stage: 'final' }).length, 0);
  assert.strictEqual(A.filterRecords([session], { search: 'zzz' }).length, 0);
  const comp = session.attempts[0].competency;
  assert.strictEqual(A.filterRecords([session], { competency: String(comp) })[0].attempts.length, 2);
  assert.deepStrictEqual(A.idRecords(recs).map(r => [r.wins, r.losses]).sort(), [[0, 1], [1, 0]]);
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
