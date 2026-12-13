/* Performance logging, match summaries, filtering and CSV export.
 * Every figure shown on screen is computed here from the recorded attempts. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var bank = isNode ? require('./questions_db.js') : root.MT.bank;

  var MODE_NAMES = { duel: '1 vs. 1', team: 'Team vs. Team' };
  var SIDE_NAMES = { green: 'Team Green', yellow: 'Team Yellow', draw: 'Draw' };
  var REASONS = {
    'fifth-notch': 'Reached the fifth notch', 'time': 'Time ran out', 'manual': 'Ended by teacher',
    'sudden-death': 'Won in Sudden Death', 'teacher-decision': 'Teacher decision'
  };

  function buildSession(config, result, startedAt) {
    var d = startedAt || new Date();
    var pad = function (n) { return ('0' + n).slice(-2); };
    var id = 'MT-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
      pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + '-' +
      Math.random().toString(36).slice(2, 5).toUpperCase();
    return {
      id: id,
      startedAt: d.toISOString(),
      mode: config.mode,
      stage: config.stage,
      difficultyMode: config.difficultyMode,
      level: config.difficultyMode === 'fixed' ? config.level : '',
      minutes: config.minutes,
      format: config.format,
      ids: { green: config.ids.green, yellow: config.ids.yellow },
      winner: result.winner,
      reason: result.reason,
      rope: result.rope,
      scores: result.scores,
      questionsAsked: result.questionsAsked,
      durationSec: Math.round(result.durationMs / 1000),
      suddenDeath: result.suddenDeath,
      attempts: result.attempts
    };
  }

  function stats(attempts) {
    var correct = 0, timed = 0, sum = 0;
    attempts.forEach(function (a) {
      if (a.correct) correct++;
      if (!a.timedOut) { timed++; sum += a.responseMs; }
    });
    return {
      attempted: attempts.length,
      correct: correct,
      incorrect: attempts.length - correct,
      accuracy: attempts.length ? Math.round((correct / attempts.length) * 100) : null,
      avgMs: timed ? sum / timed : null
    };
  }

  function byCompetency(attempts) {
    return [1, 2, 3].map(function (c) {
      var s = stats(attempts.filter(function (a) { return a.competency === c; }));
      s.competency = c;
      s.name = bank.COMPETENCIES[c];
      return s;
    });
  }

  function localDay(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function difficultyLabel(s) { return s.difficultyMode === 'fixed' ? 'Fixed: ' + s.level : 'Progressive'; }

  /* filters: { search, from, to, stage, competency }
   * Returns [{ session, attempts }] where attempts are only the matching ones. */
  function filterRecords(sessions, filters) {
    var f = filters || {};
    var q = (f.search || '').trim().toLowerCase();
    var comp = f.competency ? Number(f.competency) : 0;
    var out = [];
    sessions.forEach(function (s) {
      var day = localDay(s.startedAt);
      if (f.from && day < f.from) return;
      if (f.to && day > f.to) return;
      if (f.stage && s.stage !== f.stage) return;
      var attempts = comp ? s.attempts.filter(function (a) { return a.competency === comp; }) : s.attempts;
      if (q) {
        var head = [s.id, MODE_NAMES[s.mode], bank.STAGES[s.stage].name, SIDE_NAMES[s.winner], s.ids.green, s.ids.yellow].join(' ').toLowerCase();
        if (head.indexOf(q) === -1) {
          attempts = attempts.filter(function (a) {
            return [a.playerId, a.teamId, a.questionId, a.questionText].join(' ').toLowerCase().indexOf(q) !== -1;
          });
          if (!attempts.length) return;
        }
      }
      if (comp && !attempts.length) return;
      out.push({ session: s, attempts: attempts });
    });
    out.sort(function (a, b) { return b.session.startedAt < a.session.startedAt ? -1 : 1; });
    return out;
  }

  function overall(records) {
    var all = [], record = { green: 0, yellow: 0, draw: 0 };
    records.forEach(function (r) {
      all = all.concat(r.attempts);
      record[r.session.winner] += 1;
    });
    var s = stats(all);
    s.matches = records.length;
    s.record = record;
    return s;
  }

  /* One row per identifier x lesson stage x competency. */
  function studentRows(records) {
    var groups = {};
    records.forEach(function (r) {
      r.attempts.forEach(function (a) {
        var key = [a.playerId, r.session.stage, a.competency].join('\u0001');
        if (!groups[key]) groups[key] = { id: a.playerId, stage: r.session.stage, competency: a.competency, list: [] };
        groups[key].list.push(a);
      });
    });
    return Object.keys(groups).sort().map(function (k) {
      var g = groups[k], s = stats(g.list);
      s.id = g.id; s.stage = g.stage; s.competency = g.competency;
      return s;
    });
  }

  /* Win / loss / draw for every team or student identifier that played. */
  function idRecords(records) {
    var table = {};
    records.forEach(function (r) {
      var seen = {};
      r.session.attempts.forEach(function (a) { seen[a.playerId] = a.side; });
      ['green', 'yellow'].forEach(function (side) { seen[r.session.ids[side]] = side; });
      var wanted = {};
      r.attempts.forEach(function (a) { wanted[a.playerId] = true; wanted[a.teamId] = true; });
      Object.keys(seen).forEach(function (id) {
        if (r.attempts.length && !wanted[id]) return;
        if (!table[id]) table[id] = { id: id, wins: 0, losses: 0, draws: 0 };
        if (r.session.winner === 'draw') table[id].draws++;
        else if (r.session.winner === seen[id]) table[id].wins++;
        else table[id].losses++;
      });
    });
    return Object.keys(table).sort().map(function (k) { return table[k]; });
  }

  function csvCell(v) {
    var s = v === null || v === undefined ? '' : String(v);
    // Stop spreadsheet programs from running typed IDs or answers as formulas.
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function localStamp(iso) {
    var d = new Date(iso), p = function (n) { return ('0' + n).slice(-2); };
    return localDay(iso) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  var COLUMNS = ['Session ID', 'Date and Time', 'Player or Team ID', 'Team ID', 'Team Side', 'Game Mode', 'Lesson Stage',
    'Competency', 'Difficulty', 'Difficulty Mode', 'Answer Format', 'Question No', 'Question ID', 'Question Text',
    'Submitted Answer', 'Correct Answer', 'Accuracy (1=correct 0=incorrect)', 'Response Time (s)', 'Timed Out',
    'Steal Attempt', 'Sudden Death', 'Attempt No', 'Pull Steps', 'Combo Bonus', 'Match Result', 'Winning Team',
    'Green Score', 'Yellow Score', 'Final Rope Position', 'Match Duration (s)', 'End Reason'];

  function toCSV(records) {
    var rows = [COLUMNS];
    records.forEach(function (r) {
      var s = r.session;
      r.attempts.forEach(function (a) {
        var outcome = s.winner === 'draw' ? 'Draw' : (s.winner === a.side ? 'Win' : 'Loss');
        rows.push([s.id, localStamp(s.startedAt), a.playerId, a.teamId, SIDE_NAMES[a.side], MODE_NAMES[s.mode],
          bank.STAGES[s.stage].name, bank.COMPETENCIES[a.competency], a.difficulty, difficultyLabel(s),
          s.format === 'mc' ? 'Multiple choice only' : 'Mixed', a.questionNo, a.questionId, a.questionText,
          a.submitted, a.correctAnswer, a.correct ? 1 : 0, Number((a.responseMs / 1000).toFixed(2)),
          a.timedOut ? 'Yes' : 'No', a.steal ? 'Yes' : 'No', a.suddenDeath ? 'Yes' : 'No', a.attemptNo,
          a.pull, a.bonus, outcome, SIDE_NAMES[s.winner], s.scores.green, s.scores.yellow, s.rope,
          s.durationSec, REASONS[s.reason]]);
      });
    });
    return rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  var api = {
    MODE_NAMES: MODE_NAMES, SIDE_NAMES: SIDE_NAMES, REASONS: REASONS, COLUMNS: COLUMNS,
    buildSession: buildSession, stats: stats, byCompetency: byCompetency, filterRecords: filterRecords,
    overall: overall, studentRows: studentRows, idRecords: idRecords, toCSV: toCSV, csvCell: csvCell,
    difficultyLabel: difficultyLabel, localStamp: localStamp
  };
  root.MT = root.MT || {};
  root.MT.analytics = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
