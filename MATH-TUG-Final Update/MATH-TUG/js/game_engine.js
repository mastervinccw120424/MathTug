/* Match logic: question selection, answer validation, scoring, difficulty
 * progression, combo streaks, steals, victory and Sudden Death.
 * No DOM code here: the UI listens to events, so the rules can be tested alone. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var ropeApi = isNode ? require('./rope_controller.js') : root.MT.rope;

  var TIMES = {
    turn: 20000,        // Team vs. Team: each turn (and each steal)
    discuss: 15000,     // of which the first 15 s are for team discussion
    lock: 3000,         // 1 vs. 1 wrong-answer penalty
    question: 60000,    // 1 vs. 1: a question nobody solves expires
    sudden: 45000,      // 1 vs. 1 tie-breaker
    feedback: 3200,     // answer shown before the next question
    suddenIntro: 3500
  };
  var LEVEL_NAMES = ['Easy', 'Average', 'Difficult'];
  var COMBO_AT = 3;

  function other(side) { return side === 'green' ? 'yellow' : 'green'; }

  function shuffle(arr, random) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function parseNumber(value) {
    var s = String(value).replace(/[,\s₱]/g, '');
    if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
    return Number(s);
  }

  function createPicker(questions, stage, random) {
    var used = {};
    var nextComp = Math.floor(random() * 3);
    function pool(level, comp, sameStage) {
      return questions.filter(function (q) {
        return q.difficulty === level && (!comp || q.competency === comp) && (!sameStage || q.stage === stage);
      });
    }
    function fresh(list) { return list.filter(function (q) { return !used[q.id]; }); }
    return function pick(level) {
      var comp = (nextComp++ % 3) + 1;
      var tries = [fresh(pool(level, comp, true)), fresh(pool(level, 0, true)),
                   fresh(pool(level, comp, false)), fresh(pool(level, 0, false))];
      var list = null;
      for (var i = 0; i < tries.length && !list; i++) if (tries[i].length) list = tries[i];
      if (!list) {   // everything at this level was used: reuse the least-used ones
        list = pool(level, 0, true);
        if (!list.length) list = pool(level, 0, false);
        var min = Math.min.apply(null, list.map(function (q) { return used[q.id] || 0; }));
        list = list.filter(function (q) { return (used[q.id] || 0) === min; });
      }
      var q = list[Math.floor(random() * list.length)];
      used[q.id] = (used[q.id] || 0) + 1;
      return q;
    };
  }

  function create(config, deps) {
    var clock = deps.clock;
    var random = deps.random || Math.random;
    var emit = deps.emit || function () {};
    var pick = createPicker(deps.questions, config.stage, random);
    var rope = ropeApi.create();
    var duration = config.minutes * 60000;

    var state = {
      phase: 'ready',   // ready | question | feedback | sudden_intro | decision | ended
      paused: false,
      suddenDeath: false,
      current: null,
      questionNo: 0,
      scores: { green: 0, yellow: 0 },
      streak: { green: 0, yellow: 0 },
      attempts: [],
      turnsTaken: { green: 0, yellow: 0 },
      result: null
    };

    function playerFor(side) {
      var members = (config.members && config.members[side]) || [];
      if (config.mode === 'team' && members.length) {
        return members[Math.max(0, state.turnsTaken[side] - 1) % members.length];
      }
      return config.ids[side];
    }

    function difficultyFor(n) {
      if (state.suddenDeath) return config.difficultyMode === 'fixed' ? config.level : 'Average';
      if (config.difficultyMode === 'fixed') return config.level;
      // Progressive: rises with the question count and with time used.
      var byCount = n <= 3 ? 0 : n <= 6 ? 1 : 2;
      var byTime = Math.min(2, Math.floor((clock.time() / duration) * 3));
      return LEVEL_NAMES[Math.max(byCount, byTime)];
    }

    function clearQuestionTimers() {
      ['turn', 'question', 'lock-green', 'lock-yellow', 'next'].forEach(clock.cancel);
    }

    function nextQuestion() {
      if (state.phase === 'ended') return;
      clearQuestionTimers();
      state.questionNo += 1;
      var q = pick(difficultyFor(state.questionNo));
      var type = config.format === 'mc' ? 'mc' : q.type;
      var turn = null;
      if (config.mode === 'team') {
        turn = state.suddenDeath ? (random() < 0.5 ? 'green' : 'yellow')
                                 : (state.questionNo % 2 === 1 ? 'green' : 'yellow');
      }
      state.current = {
        q: q, type: type,
        choices: type === 'mc' ? shuffle(q.choices, random) : null,
        turn: turn, steal: false,
        locked: { green: false, yellow: false },
        out: { green: false, yellow: false },
        wrong: { green: [], yellow: [] },
        tries: { green: 0, yellow: 0 },
        winner: null,
        startedAt: clock.time()
      };
      state.phase = 'question';
      if (config.mode === 'team') startTurn(turn);
      else clock.after('question', state.suddenDeath ? TIMES.sudden : TIMES.question, questionExpired);
      emit('question', state.current);
    }

    function startTurn(side) {
      state.current.turn = side;
      state.current.startedAt = clock.time();
      state.turnsTaken[side] += 1;
      state.current.player = playerFor(side);
      clock.after('turn', TIMES.turn, function () { turnExpired(side); });
    }

    function record(side, submitted, correct, extra) {
      var c = state.current;
      var ms = Math.max(0, Math.round(clock.time() - c.startedAt));
      c.tries[side] += 1;
      var attempt = {
        seq: state.attempts.length + 1,
        at: new Date().toISOString(),
        questionNo: state.questionNo,
        questionId: c.q.id,
        questionText: c.q.text,
        questionStage: c.q.stage,
        competency: c.q.competency,
        difficulty: c.q.difficulty,
        side: side,
        teamId: config.ids[side],
        playerId: config.mode === 'team' ? c.player : config.ids[side],
        submitted: submitted,
        correctAnswer: c.q.answerText,
        correct: correct,
        timedOut: !!(extra && extra.timedOut),
        steal: c.steal,
        suddenDeath: state.suddenDeath,
        attemptNo: c.tries[side],
        responseMs: ms,
        pull: 0,
        bonus: 0
      };
      state.attempts.push(attempt);
      return attempt;
    }

    function awardCorrect(side, attempt) {
      var c = state.current;
      state.phase = 'feedback';       // locks the question before anything else happens
      c.winner = side;
      clearQuestionTimers();
      state.streak[side] += 1;
      var power = state.suddenDeath ? 1 : ropeApi.POWER[c.q.difficulty];
      var bonus = 0;
      if (!state.suddenDeath && state.streak[side] >= COMBO_AT) {
        bonus = 1;
        state.streak[side] = 0;
      }
      attempt.pull = power;
      attempt.bonus = bonus;
      state.scores[side] += power + bonus;
      rope.pull(side, power + bonus);
      emit('correct', { side: side, power: power, bonus: bonus, rope: rope.get(), attempt: attempt });

      if (state.suddenDeath) return finish(side, 'sudden-death');
      var atLimit = rope.winnerAtLimit();
      if (atLimit) return finish(atLimit, 'fifth-notch');
      clock.after('next', TIMES.feedback, nextQuestion);
    }

    function handleMiss(side, attempt, choice) {
      var c = state.current;
      state.streak[side] = 0;
      if (choice !== null) c.wrong[side].push(choice);

      if (config.mode === 'team') {
        clock.cancel('turn');
        emit('wrong', { side: side, attempt: attempt });
        if (!c.steal) {
          c.steal = true;
          startTurn(other(side));
          emit('steal', { side: c.turn });
        } else {
          unsolved('Neither team got it.');
        }
        return;
      }

      if (state.suddenDeath) {
        c.out[side] = true;           // one attempt each in the tie-breaker
        emit('wrong', { side: side, attempt: attempt });
        if (c.out.green && c.out.yellow) unsolved('Neither player got it.');
        return;
      }
      c.locked[side] = true;
      clock.after('lock-' + side, TIMES.lock, function () {
        c.locked[side] = false;
        emit('unlock', { side: side });
      });
      emit('wrong', { side: side, attempt: attempt });
    }

    function unsolved(message) {
      clearQuestionTimers();
      if (state.suddenDeath) {
        state.phase = 'decision';
        emit('decision', { message: message });
        return;
      }
      state.phase = 'feedback';
      emit('unsolved', { message: message });
      clock.after('next', TIMES.feedback, nextQuestion);
    }

    function turnExpired(side) {
      if (state.phase !== 'question' || state.current.turn !== side) return;
      var attempt = record(side, '(no answer)', false, { timedOut: true });
      emit('timeout', { side: side });
      handleMiss(side, attempt, null);
    }

    function questionExpired() {
      if (state.phase !== 'question') return;
      unsolved('Time is up for this question.');
    }

    function timeUp() {
      if (state.phase === 'ended') return;
      clearQuestionTimers();
      var leader = rope.leader();
      if (leader) return finish(leader, 'time');
      state.suddenDeath = true;
      state.phase = 'sudden_intro';
      state.current = null;
      emit('sudden', {});
      clock.after('next', TIMES.suddenIntro, nextQuestion);
    }

    function finish(winner, reason) {
      if (state.phase === 'ended') return;
      var duration_ = clock.time();
      state.phase = 'ended';
      state.paused = false;
      clock.destroy();                 // no timer survives the end of a match
      state.result = {
        winner: winner,                // 'green' | 'yellow' | 'draw'
        reason: reason,
        rope: rope.get(),
        scores: { green: state.scores.green, yellow: state.scores.yellow },
        questionsAsked: state.questionNo,
        durationMs: Math.round(duration_),
        suddenDeath: state.suddenDeath,
        attempts: state.attempts.slice()
      };
      emit('end', state.result);
    }

    return {
      state: state,
      rope: rope,
      config: config,

      start: function () {
        if (state.phase !== 'ready') return;
        clock.start();
        clock.after('match', duration, timeUp);
        nextQuestion();
      },

      matchRemaining: function () { return state.suddenDeath ? 0 : clock.remaining('match'); },
      turnRemaining: function () { return clock.remaining('turn'); },
      questionRemaining: function () { return clock.remaining('question'); },
      lockRemaining: function (side) { return clock.remaining('lock-' + side); },

      /* The single entry point for answers. JavaScript runs input events one at a
       * time in the order they happened, and a correct answer closes the question
       * before returning, so two "simultaneous" taps can never both score. */
      submit: function (side, value) {
        clock.tick();                  // apply any expiry that is already due
        if (state.paused || state.phase !== 'question') return { status: 'ignored' };
        var c = state.current;
        if (config.mode === 'team' && side !== c.turn) return { status: 'ignored' };
        if (c.locked[side] || c.out[side]) return { status: 'ignored' };

        var correct, shown;
        if (c.type === 'mc') {
          if (c.choices.indexOf(value) === -1 || c.wrong[side].indexOf(value) !== -1) return { status: 'ignored' };
          correct = value === c.q.answerText;
          shown = value;
        } else {
          var n = parseNumber(value);
          if (n === null) return { status: 'invalid' };
          correct = Math.abs(n - c.q.answer) <= 0.005 + 1e-9;
          shown = String(value).trim() + (c.q.unit && c.q.unit !== '₱' ? ' ' + c.q.unit : '');
          if (c.q.unit === '₱') shown = '₱' + String(value).replace('₱', '').trim();
        }
        var attempt = record(side, shown, correct);
        if (correct) awardCorrect(side, attempt);
        else handleMiss(side, attempt, c.type === 'mc' ? value : null);
        return { status: correct ? 'correct' : 'wrong' };
      },

      pause: function () {
        if (state.phase === 'ended' || state.paused) return false;
        clock.pause();
        state.paused = true;
        emit('pause', {});
        return true;
      },
      resume: function () {
        if (state.phase === 'ended' || !state.paused) return false;
        state.paused = false;
        clock.start();
        emit('resume', {});
        return true;
      },

      skip: function () {
        if (state.paused || state.phase !== 'question') return;
        if (state.suddenDeath) return unsolved('The teacher skipped the tie-breaker.');
        nextQuestion();
      },

      decide: function (choice) {
        if (state.phase !== 'decision') return;
        if (choice === 'again') return nextQuestion();
        finish(choice, 'teacher-decision');
      },

      endManual: function () {
        if (state.phase === 'ended') return;
        finish(rope.leader() || 'draw', 'manual');
      },

      /* Abandon without a result (used only when leaving the page). */
      destroy: function () { state.phase = 'ended'; clock.destroy(); }
    };
  }

  var api = { create: create, TIMES: TIMES, COMBO_AT: COMBO_AT, parseNumber: parseNumber, createPicker: createPicker };
  root.MT = root.MT || {};
  root.MT.engine = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
