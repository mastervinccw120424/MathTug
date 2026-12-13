/* Interface updates: screens, dialogs, arena panels, results, review and dashboard.
 * This file only draws; it never decides game rules. */
(function (root) {
  'use strict';
  var MT = root.MT;
  var A = MT.analytics, B = MT.bank, art = MT.art, rope = MT.rope;
  var SIDES = ['green', 'yellow'];

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct(v) { return v === null ? '—' : v + '%'; }
  function secs(ms) { return ms === null ? '—' : (ms / 1000).toFixed(1) + 's'; }
  function question(id) { return B.QUESTIONS.filter(function (q) { return q.id === id; })[0]; }

  var UI = { $: $, $$: $$, esc: esc, current: 'loading' };

  UI.show = function (name) {
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === 'screen-' + name); });
    UI.current = name;
    window.scrollTo(0, 0);
    var body = $('#screen-' + name + ' .card-body');
    if (body) body.scrollTop = 0;
  };

  UI.decorate = function (el) {
    $$('[data-icon]', el).forEach(function (n) { n.innerHTML = art.icon(n.getAttribute('data-icon')); });
    $$('[data-logo]', el).forEach(function (n) { n.innerHTML = art.logo(n.getAttribute('data-logo') === 'tagline'); });
  };

  /* ---------- dialogs ---------- */
  var modalClose = null;
  /* opts: { title, html, buttons: [{label, cls, value, keepOpen}], onOpen(box) }
   * Resolves with { value, box } for the pressed button, or null if cancelled. */
  UI.dialog = function (opts) {
    if (modalClose) modalClose(null);
    var modal = $('#modal'), box = $('#modal-box');
    var previous = document.activeElement;
    box.className = 'dialog' + (opts.wide ? ' wide' : '');
    box.innerHTML = '<h2 id="modal-title">' + esc(opts.title) + '</h2><div class="dialog-body">' + (opts.html || '') + '</div>' +
      '<div class="dialog-actions">' + opts.buttons.map(function (b, i) {
        return '<button type="button" class="btn ' + (b.cls || 'btn-cream') + '" data-i="' + i + '">' + esc(b.label) + '</button>';
      }).join('') + '</div>';
    modal.hidden = false;
    return new Promise(function (resolve) {
      function done(result) {
        modalClose = null;
        modal.hidden = true;
        box.onclick = box.onkeydown = null;
        if (previous && previous.focus) previous.focus();
        resolve(result);
      }
      modalClose = done;
      box.onclick = function (e) {
        var btn = e.target.closest('button[data-i]');
        if (!btn) return;
        done({ value: opts.buttons[Number(btn.getAttribute('data-i'))].value, box: box });
      };
      box.onkeydown = function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); done(null); }
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
          var buttons = $$('button[data-i]', box);
          buttons[buttons.length - 1].click();
        }
      };
      if (opts.onOpen) opts.onOpen(box);
      var first = $('input', box) || $('button[data-i]', box);
      if (first) first.focus();
    });
  };
  UI.confirm = function (title, html, okLabel, okClass) {
    return UI.dialog({ title: title, html: html, buttons: [
      { label: 'Cancel', value: false }, { label: okLabel, value: true, cls: okClass || 'btn-yellow' }
    ] }).then(function (r) { return !!(r && r.value); });
  };
  UI.alert = function (title, html) {
    return UI.dialog({ title: title, html: html, buttons: [{ label: 'OK', value: true, cls: 'btn-yellow' }] });
  };
  UI.dialogOpen = function () { return !!modalClose; };
  UI.closeDialog = function () { if (modalClose) modalClose(null); };

  var toastTimer = null;
  UI.toast = function (message, kind) {
    var t = $('#toast');
    t.textContent = message;
    t.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 2200);
  };

  /* ---------- gameplay ---------- */
  UI.buildArena = function (mode) { $('#arena').innerHTML = art.arena(mode === 'team' ? 3 : 1); };

  UI.status = function (text, side) {
    var s = $('#status');
    s.textContent = text;
    s.className = 'status ' + (side || '');
  };

  UI.hud = function (state, config) {
    SIDES.forEach(function (side) {
      $('#score-' + side).textContent = state.scores[side];
      var n = state.streak[side];
      $('#streak-' + side).innerHTML = n ? art.icon('bolt') + ' Streak ' + n + ' / 3' : '';
    });
    var q = state.current && state.current.q;
    $('#chip-stage').textContent = B.STAGES[config.stage].name;
    $('#chip-difficulty').textContent = state.suddenDeath ? 'Sudden Death' :
      (config.difficultyMode === 'fixed' ? 'Fixed · ' + config.level
        : 'Progressive · ' + (q ? q.difficulty : 'Easy'));
  };

  UI.clock = function (ms, sudden) {
    var el = $('#match-clock');
    $('#match-time').textContent = sudden ? 'SUDDEN' : MT.timer.formatTime(ms);
    el.classList.toggle('low', !sudden && ms <= 30000);
  };

  var KEY_HINT = {
    duel: { green: 'Keys: 1 2 3 4', yellow: 'Keys: 7 8 9 0', greenNum: 'Type: number keys · Space = submit', yellowNum: 'Type: numpad · Numpad Enter = submit' },
    team: { green: 'Keys: 1 2 3 4', yellow: 'Keys: 1 2 3 4', greenNum: 'Type the number · Enter = submit', yellowNum: 'Type the number · Enter = submit' }
  };

  UI.questionPanels = function (state, config) {
    var c = state.current, q = c.q, diagram = MT.diagrams.render(q.diagram);
    SIDES.forEach(function (side) {
      var panel = $('#panel-' + side);
      var answers;
      if (c.type === 'mc') {
        answers = '<div class="choices">' + c.choices.map(function (choice, i) {
          return '<button type="button" class="choice" data-choice="' + i + '"><b>' + 'ABCD'[i] + '.</b> <span>' + esc(choice) + '</span></button>';
        }).join('') + '</div>';
      } else {
        var keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', 'del'];
        answers = '<div class="numeric"><div class="entry">' + (q.unit === '₱' ? '<span>₱</span>' : '') +
          '<input type="text" inputmode="none" readonly aria-label="Your answer" class="num-input">' +
          (q.unit && q.unit !== '₱' ? '<span>' + esc(q.unit) + '</span>' : '') + '</div>' +
          '<div class="keypad">' + keys.map(function (k) {
            return '<button type="button" data-key="' + k + '" aria-label="' + (k === 'del' ? 'Delete' : k) + '">' + (k === 'del' ? '⌫' : k) + '</button>';
          }).join('') + '</div><button type="button" class="btn submit" data-submit>Submit Answer</button></div>';
      }
      var hint = KEY_HINT[config.mode][side + (c.type === 'mc' ? '' : 'Num')];
      panel.innerHTML =
        '<header class="panel-tab">Team ' + (side === 'green' ? 'Green' : 'Yellow') + '</header>' +
        '<div class="panel-meta"><span class="who"></span><span class="turn-timer"></span></div>' +
        '<div class="panel-body' + (diagram ? '' : ' no-diagram') + '">' +
          (diagram ? '<figure>' + diagram + '</figure>' : '') +
          '<div class="qa"><p class="qtext">' + esc(q.text) + '</p>' +
          '<p class="qinfo"><span>' + q.difficulty + ' · ' + (state.suddenDeath ? 'tie-breaker' : rope.POWER[q.difficulty] + (rope.POWER[q.difficulty] > 1 ? ' steps' : ' step')) + '</span><span>π ≈ 3.14</span></p>' +
          answers + '</div></div>' +
        '<footer class="panel-foot"><p class="feedback" role="status" aria-live="polite"></p><small class="keyhint">' + hint + '</small></footer>' +
        '<div class="cover" hidden></div>';
      panel.classList.remove('is-correct', 'is-wrong');
    });
    UI.turns(state, config);
  };

  /* Enables the right panel and labels whose turn it is. */
  UI.turns = function (state, config) {
    var c = state.current;
    if (!c) return;
    SIDES.forEach(function (side) {
      var panel = $('#panel-' + side);
      var open = state.phase === 'question' && !c.locked[side] && !c.out[side] && (config.mode !== 'team' || c.turn === side);
      panel.classList.toggle('disabled', !open);
      panel.classList.toggle('active-turn', config.mode === 'team' && c.turn === side && state.phase === 'question');
      $$('.choice', panel).forEach(function (b) {
        var text = c.choices[Number(b.getAttribute('data-choice'))];
        var tried = c.wrong[side].indexOf(text) !== -1;
        b.classList.toggle('tried', tried);
        b.disabled = !open || tried;
      });
      $$('.keypad button, .submit', panel).forEach(function (b) { b.disabled = !open; });
      var who = $('.who', panel);
      if (config.mode === 'team') {
        if (c.turn === side) who.textContent = (c.steal ? 'STEAL! ' : 'YOUR TURN · ') + (c.player && c.player !== config.ids[side] ? c.player + ' answers' : config.ids[side]);
        else who.textContent = c.steal ? 'Missed — Team ' + (c.turn === 'green' ? 'Green' : 'Yellow') + ' can steal' : 'Wait — steal if they miss';
      } else who.textContent = config.ids[side];
    });
  };

  UI.timers = function (engine) {
    var s = engine.state, c = s.current, config = engine.config;
    if (!c || s.phase !== 'question') { $$('.turn-timer').forEach(function (t) { t.textContent = ''; }); return; }
    SIDES.forEach(function (side) {
      var panel = $('#panel-' + side), t = $('.turn-timer', panel), cover = $('.cover', panel);
      if (!t) return;
      if (config.mode === 'team') {
        if (c.turn !== side) { t.textContent = ''; }
        else {
          var left = engine.turnRemaining(), n = Math.ceil(left / 1000);
          var discuss = Math.ceil((left - (MT.engine.TIMES.turn - MT.engine.TIMES.discuss)) / 1000);
          t.textContent = (discuss > 0 ? 'Discuss ' + discuss + 's · ' : 'Submit now! ') + n + 's left';
          t.classList.toggle('low', n <= 5);
        }
        cover.hidden = true;
      } else {
        var q = Math.ceil(engine.questionRemaining() / 1000);
        t.textContent = q + 's';
        t.classList.toggle('low', q <= 10);
        cover.hidden = !c.locked[side];
        if (c.locked[side]) cover.innerHTML = '<b>Locked</b><span>' + Math.max(1, Math.ceil(engine.lockRemaining(side) / 1000)) + '</span>';
      }
    });
  };

  UI.feedback = function (side, kind, message) {
    var panel = $('#panel-' + side), f = $('.feedback', panel);
    if (!f) return;
    f.textContent = (kind === 'good' ? '✔ ' : kind === 'bad' ? '✘ ' : '') + message;
    f.className = 'feedback ' + kind;
    panel.classList.remove('is-correct', 'is-wrong');
    if (kind === 'good') panel.classList.add('is-correct');
    if (kind === 'bad') panel.classList.add('is-wrong');
  };

  /* Highlights the right choice once a question is closed. */
  UI.reveal = function (c) {
    $$('.cover').forEach(function (x) { x.hidden = true; });
    SIDES.forEach(function (side) {
      var panel = $('#panel-' + side);
      $$('.choice', panel).forEach(function (b) {
        b.disabled = true;
        if (c.choices[Number(b.getAttribute('data-choice'))] === c.q.answerText) b.classList.add('right');
      });
      $$('.keypad button, .submit', panel).forEach(function (b) { b.disabled = true; });
      $('.turn-timer', panel).textContent = '';
      panel.classList.remove('active-turn');
    });
  };

  UI.powerPull = function (side, animate) {
    UI.toast('⚡ POWER PULL! Team ' + (side === 'green' ? 'Green' : 'Yellow') + ' gets +1 step', 'power');
    if (!animate) return;
    var l = $('#lightning');
    var bolt = '<svg viewBox="0 0 60 140"><path d="M36 0L4 78h20L14 140l42-86H34L52 0z" fill="#FFEB3B" stroke="#F57F17" stroke-width="4" stroke-linejoin="round"/></svg>';
    l.innerHTML = bolt + bolt + bolt;
    l.className = 'lightning';
    void l.offsetWidth;
    l.className = 'lightning strike ' + side;
  };

  /* ---------- results ---------- */
  function ropeBar(pos) {
    var cells = '';
    for (var k = -5; k <= 5; k++) {
      cells += '<i class="' + (k < 0 ? 'g' : k > 0 ? 'y' : 'c') + (k === pos ? ' here' : '') + '">' + (k === pos ? '⚑' : Math.abs(k)) + '</i>';
    }
    return '<div class="ropebar" aria-label="Final rope position ' + pos + '">' + cells + '</div>';
  }
  function bar(value, cls) {
    return '<div class="meter ' + (cls || '') + '"><span style="width:' + (value || 0) + '%"></span><b>' + pct(value) + '</b></div>';
  }

  UI.results = function (session) {
    var w = session.winner;
    var title = w === 'draw' ? 'It’s a Draw!' : A.SIDE_NAMES[w] + ' Wins!';
    var left = w === 'yellow' ? 'girl' : 'boy', right = w === 'green' ? 'boy' : 'girl';
    var all = A.stats(session.attempts);
    var per = {};
    SIDES.forEach(function (s) { per[s] = A.stats(session.attempts.filter(function (a) { return a.side === s; })); });
    var row = function (label, f) { return '<tr><th scope="row">' + label + '</th><td>' + f(per.green) + '</td><td>' + f(per.yellow) + '</td><td>' + f(all) + '</td></tr>'; };
    var comp = A.byCompetency(session.attempts);
    var compG = A.byCompetency(session.attempts.filter(function (a) { return a.side === 'green'; }));
    var compY = A.byCompetency(session.attempts.filter(function (a) { return a.side === 'yellow'; }));
    var mistakes = all.incorrect;

    $('#results').innerHTML =
      '<div class="victory">' +
        '<div class="hero">' + art.cheerer(left) + '</div>' +
        '<div class="crown"><div class="trophy">' + art.trophy() + '</div><h2 class="ribbon ' + w + '">' + title + '</h2>' +
        '<p class="reason">' + A.REASONS[session.reason] + (session.suddenDeath ? ' · after Sudden Death' : '') + '</p></div>' +
        '<div class="hero">' + art.cheerer(right) + '</div>' +
      '</div>' +
      '<div class="stat-cards">' +
        '<div class="stat green"><span>Team Green score</span><b>' + session.scores.green + '</b></div>' +
        '<div class="stat"><span>Accuracy</span><b>' + pct(all.accuracy) + '</b></div>' +
        '<div class="stat yellow"><span>Team Yellow score</span><b>' + session.scores.yellow + '</b></div>' +
      '</div>' +
      '<div class="rope-final"><span>Final rope position: <b>' + rope.describe(session.rope) + '</b></span>' + ropeBar(session.rope) + '</div>' +
      '<div class="result-grid">' +
        '<section class="box"><h3>Match Statistics</h3><table class="mini"><thead><tr><th></th><th>Green</th><th>Yellow</th><th>Total</th></tr></thead><tbody>' +
          row('Answers submitted', function (s) { return s.attempted; }) +
          row('Correct', function (s) { return s.correct; }) +
          row('Incorrect', function (s) { return s.incorrect; }) +
          row('Accuracy', function (s) { return pct(s.accuracy); }) +
          row('Average response time', function (s) { return secs(s.avgMs); }) +
        '</tbody></table><p class="hint">Questions shown: ' + session.questionsAsked + '. A turn that times out counts as incorrect.</p></section>' +
        '<section class="box"><h3>Competency Breakdown</h3>' + comp.map(function (c, i) {
          return '<div class="comp"><div class="comp-head"><span>' + c.name + '</span><b>' + (c.attempted ? c.correct + '/' + c.attempted : 'not asked') + '</b></div>' +
            bar(c.accuracy) + '<small>Green ' + pct(compG[i].accuracy) + ' · Yellow ' + pct(compY[i].accuracy) + '</small></div>';
        }).join('') + '</section>' +
      '</div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-yellow" id="btn-review">Review Mistakes' + (mistakes ? ' (' + mistakes + ')' : '') + '</button>' +
        '<button type="button" class="btn btn-green" id="btn-again">Play Again</button>' +
        '<button type="button" class="btn btn-cream" data-nav="menu">Back to Main Menu</button>' +
      '</div>';
  };

  UI.review = function (session) {
    var wrong = session.attempts.filter(function (a) { return !a.correct; });
    var groups = [], seen = {};
    wrong.forEach(function (a) {
      var key = a.questionNo;
      if (!seen[key]) { seen[key] = { q: question(a.questionId), no: a.questionNo, list: [] }; groups.push(seen[key]); }
      seen[key].list.push(a);
    });
    $('#review-list').innerHTML = groups.length ? groups.map(function (g) {
      var q = g.q;
      return '<article class="mistake"><figure>' + MT.diagrams.render(q.diagram) + '</figure><div>' +
        '<p class="tagline">Question ' + g.no + ' · ' + B.COMPETENCIES[q.competency] + ' · ' + q.difficulty + '</p>' +
        '<h3>' + esc(q.text) + '</h3>' +
        '<ul class="submitted">' + g.list.map(function (a) {
          return '<li class="' + a.side + '"><b>' + A.SIDE_NAMES[a.side] + '</b> (' + esc(a.playerId) + ') answered: <span class="bad">✘ ' + esc(a.submitted) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="correct-line">Correct answer: <b>✔ ' + esc(q.answerText) + '</b></p>' +
        '<p class="formula">' + esc(q.formula) + '</p>' +
        '<ol class="steps">' + q.explanation.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '</div></article>';
    }).join('') : '<p class="empty">No mistakes in this match. Excellent work!</p>';
  };

  /* ---------- teacher dashboard ---------- */
  function when(iso) {
    return new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function table(head, rows, empty) {
    if (!rows.length) return '<p class="empty">' + empty + '</p>';
    return '<table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }

  UI.dashboard = function (records, tab, page, filtered) {
    var o = A.overall(records);
    var acc = o.accuracy === null ? 0 : o.accuracy;
    var comp = A.byCompetency(records.reduce(function (all, r) { return all.concat(r.attempts); }, []));
    $('#kpis').innerHTML =
      '<div class="kpi"><span>Total Matches</span><b>' + o.matches + '</b></div>' +
      '<div class="kpi"><span>Questions Answered</span><b>' + o.attempted + '</b><small>' + o.correct + ' correct</small></div>' +
      '<div class="kpi"><span>Overall Accuracy</span><div class="donut" style="--p:' + acc + '"><b>' + pct(o.accuracy) + '</b></div></div>' +
      '<div class="kpi"><span>Average Response Time</span><b>' + secs(o.avgMs) + '</b></div>' +
      '<div class="kpi"><span>Win / Loss Record</span><b><em class="g">' + o.record.green + '</em> – <em class="y">' + o.record.yellow + '</em></b><small>Green – Yellow wins · ' + o.record.draw + ' draw' + (o.record.draw === 1 ? '' : 's') + '</small></div>' +
      '<div class="kpi comps"><span>By Competency</span>' + comp.map(function (c) { return '<div><small>' + c.name + '</small>' + bar(c.accuracy) + '</div>'; }).join('') + '</div>';

    var none = filtered ? 'No records match these filters.' : 'No records yet. Finished matches are saved here automatically.';
    var html = '', PER = 50;
    if (tab === 'history') {
      html = table(['Date and time', 'Game mode', 'Lesson stage', 'Difficulty', 'Winner', 'Score (G–Y)', 'Duration', 'Accuracy', ''],
        records.map(function (r) {
          var s = r.session;
          return [when(s.startedAt), A.MODE_NAMES[s.mode], B.STAGES[s.stage].name, A.difficultyLabel(s),
            '<span class="tag ' + s.winner + '">' + A.SIDE_NAMES[s.winner] + '</span>', s.scores.green + ' – ' + s.scores.yellow,
            MT.timer.formatTime(s.durationSec * 1000), pct(A.stats(r.attempts).accuracy),
            '<button type="button" class="btn btn-small btn-cream" data-view="' + esc(s.id) + '">View</button>'];
        }), none);
    } else if (tab === 'students') {
      html = table(['Student / Team ID', 'Lesson stage', 'Competency', 'Attempted', 'Correct', 'Incorrect', 'Accuracy', 'Avg response'],
        A.studentRows(records).map(function (r) {
          return [esc(r.id), B.STAGES[r.stage].name, B.COMPETENCIES[r.competency], r.attempted, r.correct, r.incorrect, pct(r.accuracy), secs(r.avgMs)];
        }), none);
      var ids = A.idRecords(records);
      if (ids.length) html += '<h3>Win / Loss by ID</h3>' + table(['Student / Team ID', 'Wins', 'Losses', 'Draws'],
        ids.map(function (r) { return [esc(r.id), r.wins, r.losses, r.draws]; }), '');
    } else {
      var rows = [];
      records.forEach(function (r) { r.attempts.forEach(function (a) { rows.push([r.session, a]); }); });
      var pages = Math.max(1, Math.ceil(rows.length / PER));
      page = Math.min(page, pages - 1);
      html = table(['Date and time', 'ID', 'Stage', 'Question', 'Difficulty', 'Submitted', 'Correct answer', 'Result', 'Time'],
        rows.slice(page * PER, page * PER + PER).map(function (p) {
          var s = p[0], a = p[1];
          return [when(a.at), esc(a.playerId), B.STAGES[s.stage].name,
            '<span title="' + esc(a.questionText) + '">' + a.questionId + '</span>', a.difficulty, esc(a.submitted), esc(a.correctAnswer),
            a.correct ? '<span class="good">✔ Correct</span>' : '<span class="bad">✘ Incorrect</span>', secs(a.responseMs)];
        }), none);
      if (pages > 1) html += '<div class="pager"><button type="button" class="btn btn-small btn-cream" data-page="' + (page - 1) + '"' + (page ? '' : ' disabled') + '>‹ Previous</button><span>Page ' + (page + 1) + ' of ' + pages + '</span>' +
        '<button type="button" class="btn btn-small btn-cream" data-page="' + (page + 1) + '"' + (page < pages - 1 ? '' : ' disabled') + '>Next ›</button></div>';
    }
    $('#dash-table').innerHTML = html;
  };

  UI.sessionDetail = function (s) {
    return '<p><b>' + esc(s.id) + '</b><br>' + when(s.startedAt) + ' · ' + A.MODE_NAMES[s.mode] + ' · ' + B.STAGES[s.stage].name + ' · ' + A.difficultyLabel(s) + '<br>' +
      'Winner: <b>' + A.SIDE_NAMES[s.winner] + '</b> (' + A.REASONS[s.reason] + ') · Score ' + s.scores.green + ' – ' + s.scores.yellow + ' · Rope ' + s.rope + '</p>' +
      '<div class="table-wrap">' + table(['Q', 'Team', 'ID', 'Question', 'Submitted', 'Correct answer', '', 'Time'], s.attempts.map(function (a) {
        return [a.questionNo, a.side === 'green' ? 'Green' : 'Yellow', esc(a.playerId), esc(a.questionText), esc(a.submitted), esc(a.correctAnswer),
          a.correct ? '<span class="good">✔</span>' : '<span class="bad">✘</span>', secs(a.responseMs)];
      }), 'No answers were submitted in this match.') + '</div>';
  };

  /* ---------- how to play ---------- */
  UI.howto = function () {
    var diag = MT.diagrams.render({ t: 'circle', r: 5, u: 'cm' });
    var cards = [
      ['What is MATH-TUG?', 'A maths tug-of-war! Team Green and Team Yellow answer questions about circles, composite figures, circumference and area. Right answers pull the rope your way.', diag],
      ['Choose a game mode', '<b>1 vs 1:</b> two players answer the same question at the same time.<br><b>Team vs Team:</b> teams take turns. Discuss, then your representative answers.', '<div class="pic">' + art.icon('one') + art.icon('team') + '</div>'],
      ['Answer questions', 'Tap a choice, or type a number and press <b>Submit</b>. Use π ≈ 3.14.<br><b>1 vs 1:</b> the first correct answer wins the pull; a wrong one locks you for 3 seconds.<br><b>Teams:</b> 20 seconds per turn. Miss or run out of time and the other team can <b>steal</b>.<br><small>Keyboard: Green 1–4, Yellow 7–0. Typing: Green uses number keys + Space; Yellow uses the numpad.</small>', '<div class="pic keys"><kbd>A</kbd><kbd>B</kbd><kbd>C</kbd><kbd>D</kbd></div>'],
      ['How the rope moves', 'There are 5 notches on each side. The flag moves toward the team that answers correctly.', '<div class="pic">' + ropeBar(-2) + '</div>'],
      ['Difficulty levels', '<b>Easy</b> = 1 step · <b>Average</b> = 2 steps · <b>Difficult</b> = 3 steps.<br>Progressive mode gets harder as you play; Fixed mode stays at one level.', '<div class="pic steps-pic"><span>1</span><span>2</span><span>3</span></div>'],
      ['Combo streaks', 'Answer 3 questions correctly in a row for a <b>Power Pull</b>: +1 bonus step! A wrong answer resets your streak.', '<div class="pic bolt">' + art.icon('bolt') + '</div>'],
      ['How a team wins', 'Pull the flag to your 5th notch, or be ahead when time runs out. The teacher may also end the match. Your <b>score</b> is the total number of steps you pulled.', '<div class="pic">' + art.trophy() + '</div>'],
      ['Sudden Death', 'Tied at the centre when time runs out? One tie-breaker question decides it. The first correct answer wins. If nobody gets it, the teacher decides or asks another.', '<div class="pic bolt red">' + art.icon('flag') + '</div>']
    ];
    $('#how-grid').innerHTML = cards.map(function (c, i) {
      return '<article class="how"><div class="how-art">' + c[2] + '</div><h3><i>' + (i + 1) + '</i>' + c[0] + '</h3><p>' + c[1] + '</p></article>';
    }).join('');
  };

  /* ---------- confetti ---------- */
  var confettiFrame = null;
  UI.confetti = function (on) {
    var cv = $('#confetti'), ctx = cv.getContext('2d');
    cancelAnimationFrame(confettiFrame);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!on) return;
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    var colours = ['#FBC02D', '#F57F17', '#2E7D32', '#8BC34A', '#E53935', '#29B6F6', '#fff'];
    var bits = [];
    for (var i = 0; i < 160; i++) {
      bits.push({ x: Math.random() * cv.width, y: -Math.random() * cv.height, v: 1.5 + Math.random() * 3, a: Math.random() * 6, s: 5 + Math.random() * 7, c: colours[i % colours.length] });
    }
    var frames = 0;
    (function step() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits.forEach(function (b) {
        b.y += b.v; b.a += 0.08; b.x += Math.sin(b.a);
        if (b.y > cv.height && frames < 300) b.y = -10;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = b.c;
        ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); ctx.restore();
      });
      if (++frames < 600 && UI.current === 'results') confettiFrame = requestAnimationFrame(step);
      else ctx.clearRect(0, 0, cv.width, cv.height);
    })();
  };

  MT.ui = UI;
})(window);
