/* Application start-up, navigation, application state and wiring. */
(function (root) {
  'use strict';
  var MT = root.MT;
  var ui = MT.ui, $ = ui.$, $$ = ui.$$, storage = MT.storage, audio = MT.audio, A = MT.analytics, B = MT.bank;

  var app = {
    settings: null,
    engine: null,          // the one and only live match
    config: null,          // last match configuration (for Play Again)
    session: null,         // last finished match
    countdown: null,       // pending countdown / transition timeout
    startedAt: null,
    settingsReturn: 'menu',
    unlocked: false,       // teacher PIN passed this visit
    dash: { tab: 'history', page: 0 }
  };
  MT.app = app;

  /* ================= settings ================= */
  function motionOK() { return app.settings.animation && !app.settings.reducedMotion; }

  function applySettings() {
    var s = app.settings;
    document.body.classList.toggle('no-anim', !s.animation);
    document.body.classList.toggle('reduced', s.reducedMotion);
    $$('[data-setting]').forEach(function (i) { i.checked = !!s[i.getAttribute('data-setting')]; });
    audio.apply(s);
  }
  function saveSettings() {
    if (!storage.saveSettings(app.settings)) ui.toast('Settings could not be saved on this browser.', 'bad');
    applySettings();
  }

  /* ================= navigation ================= */
  function navigate(name) {
    if (app.engine) return;                    // a running match can only be left through End Match
    clearTimeout(app.countdown);
    if (name === 'settings' && ui.current !== 'settings') app.settingsReturn = ui.current;
    if (name === 'dashboard') return openDashboard();
    if (name === 'howto') ui.howto();
    if (name !== 'results') ui.confetti(false);
    ui.show(name);
  }

  /* ================= match setup ================= */
  function readSetup() {
    var f = $('#setup-form');
    var val = function (n) { var el = f.querySelector('[name="' + n + '"]:checked'); return el ? el.value : null; };
    var members = function (n) {
      return f.elements[n].value.split(/[,;\n]/).map(function (x) { return x.trim().slice(0, 24); }).filter(Boolean);
    };
    return {
      mode: val('mode'), stage: val('stage'), difficultyMode: val('difficultyMode'), level: val('level'),
      minutes: Number(val('minutes')), format: val('format'),
      ids: { green: f.elements.idGreen.value.trim(), yellow: f.elements.idYellow.value.trim() },
      members: { green: members('membersGreen'), yellow: members('membersYellow') }
    };
  }

  function validate(c) {
    if (!c.mode) return 'Choose a game mode.';
    if (!B.STAGES[c.stage]) return 'Choose a lesson phase.';
    if (c.difficultyMode === 'fixed' && !c.level) return 'Choose a difficulty level.';
    if (c.minutes !== 5 && c.minutes !== 10) return 'Choose a match time.';
    if (!c.ids.green || !c.ids.yellow) return 'Enter an ID for both Team Green and Team Yellow.';
    if (c.ids.green.toLowerCase() === c.ids.yellow.toLowerCase()) return 'The two IDs must be different.';
    if (c.mode === 'team') {
      var g = c.members.green.map(function (x) { return x.toLowerCase(); });
      if (c.members.yellow.some(function (x) { return g.indexOf(x.toLowerCase()) !== -1; })) return 'The same representative ID is on both teams.';
    }
    var available = B.QUESTIONS.filter(function (q) { return q.stage === c.stage; }).length;
    if (!available) return 'There are no questions for this lesson phase.';
    return '';
  }

  function syncSetup() {
    var c = readSetup(), team = c.mode === 'team';
    $('#level-row').hidden = c.difficultyMode !== 'fixed';
    $('#difficulty-hint').textContent = c.difficultyMode === 'fixed'
      ? 'The match stays at ' + c.level + ' level.'
      : 'Questions go Easy → Average → Difficult as the match goes on.';
    $('#setup-time b').textContent = c.minutes + ':00';
    $('#member-row').hidden = !team;
    $('#label-green').textContent = team ? 'Green team ID' : 'Green player ID';
    $('#label-yellow').textContent = team ? 'Yellow team ID' : 'Yellow player ID';
    $('#setup-error').textContent = '';
  }

  /* ================= match lifecycle ================= */
  function startMatch(config) {
    abandonMatch();
    clearTimeout(app.countdown);
    ui.confetti(false);
    app.config = config;
    var clock = MT.timer.createClock();
    var engine = MT.engine.create(config, { clock: clock, questions: B.QUESTIONS, emit: function (type, data) { onGame(engine, type, data); } });
    app.engine = engine;

    ui.buildArena(config.mode);
    $('#screen-game').classList.remove('paused');
    $('#id-green').textContent = config.ids.green;
    $('#id-yellow').textContent = config.ids.yellow;
    SIDES(function (s) { $('#panel-' + s).innerHTML = '<header class="panel-tab">Team ' + (s === 'green' ? 'Green' : 'Yellow') + '</header><p class="ready">Get ready!</p>'; });
    $$('#screen-game .overlay').forEach(function (o) { o.hidden = true; });
    $('#toast').className = 'toast';
    ui.hud(engine.state, config);
    ui.clock(config.minutes * 60000);
    ui.status('Get ready…');
    ui.show('game');
    setControls(false);

    var n = 3, overlay = $('#overlay-countdown');
    overlay.hidden = false;
    (function count() {
      if (app.engine !== engine) return;
      if (document.hidden) { app.countdown = setTimeout(count, 500); return; }
      $('#count').textContent = n > 0 ? n : 'PULL!';
      $('#count').className = 'count';
      void $('#count').offsetWidth;
      $('#count').className = 'count pop';
      audio.play(n > 0 ? 'tick' : 'go');
      if (n-- >= 0) { app.countdown = setTimeout(count, n >= 0 ? 800 : 600); return; }
      overlay.hidden = true;
      app.startedAt = new Date();
      setControls(true);
      clock.onTick(function () {
        ui.clock(engine.matchRemaining(), engine.state.suddenDeath);
        ui.timers(engine);
      });
      clock.attach(100);
      engine.start();
    })();
  }

  function SIDES(fn) { ['green', 'yellow'].forEach(fn); }

  function setControls(on) {
    ['#btn-pause', '#btn-skip'].forEach(function (s) { $(s).disabled = !on; });
  }

  function abandonMatch() {
    if (app.engine) { app.engine.destroy(); app.engine = null; }
  }

  function onGame(engine, type, data) {
    if (app.engine !== engine) return;
    var s = engine.state, config = engine.config, c = s.current;
    var name = function (side) { return A.SIDE_NAMES[side]; };
    switch (type) {
      case 'question':
        $('#overlay-sudden').hidden = true;
        $('#overlay-decision').hidden = true;
        ui.questionPanels(s, config);
        ui.hud(s, config);
        $('#btn-skip').disabled = s.suddenDeath;
        ui.status(config.mode === 'team' ? name(c.turn) + '’s turn' : (s.suddenDeath ? 'Tie-breaker! First correct answer wins' : 'Question ' + s.questionNo + ' — first correct answer pulls!'),
          config.mode === 'team' ? c.turn : '');
        ui.timers(engine);
        break;
      case 'correct':
        audio.play(data.bonus ? 'power' : 'correct');
        ui.reveal(c);
        ui.feedback(data.side, 'good', 'Correct! Pull +' + (data.power + data.bonus));
        ui.feedback(data.side === 'green' ? 'yellow' : 'green', '', name(data.side) + ' got it. Answer: ' + c.q.answerText);
        MT.rope.render($('#arena'), data.rope, motionOK() ? data.side : null);
        ui.status(MT.rope.describe(data.rope), engine.rope.leader());
        ui.hud(s, config);
        if (data.bonus) ui.powerPull(data.side, motionOK());
        break;
      case 'wrong':
        audio.play('wrong');
        if (data.attempt.timedOut) ui.feedback(data.side, 'bad', 'Time is up!');
        else ui.feedback(data.side, 'bad', config.mode === 'duel'
          ? (s.suddenDeath ? 'Not correct.' : 'Not correct. Locked for 3 seconds.') : 'Not correct.');
        ui.hud(s, config);
        ui.turns(s, config);
        ui.timers(engine);
        break;
      case 'unlock':
        ui.turns(s, config);
        ui.feedback(data.side, '', 'Try again!');
        break;
      case 'steal':
        ui.turns(s, config);
        ui.status('STEAL! ' + name(data.side) + ' can answer', data.side);
        ui.toast('STEAL chance for ' + name(data.side) + '!', 'power');
        ui.timers(engine);
        break;
      case 'unsolved':
        ui.reveal(c);
        ui.status(data.message + ' Answer: ' + c.q.answerText);
        SIDES(function (side) { ui.feedback(side, '', 'Answer: ' + c.q.answerText); });
        ui.hud(s, config);
        break;
      case 'sudden':
        $('#overlay-sudden').hidden = false;
        ui.status('Sudden Death!');
        audio.play('power');
        $('#btn-skip').disabled = true;
        break;
      case 'decision':
        ui.reveal(c);
        $('#decision-message').textContent = data.message;
        $('#decision-answer').textContent = 'Correct answer: ' + c.q.answerText;
        $('#overlay-decision').hidden = false;
        break;
      case 'pause':
        $('#screen-game').classList.add('paused');
        $('#overlay-pause').hidden = false;
        break;
      case 'resume':
        $('#screen-game').classList.remove('paused');
        $('#overlay-pause').hidden = true;
        break;
      case 'end':
        finishMatch(engine, data);
        break;
    }
  }

  function finishMatch(engine, result) {
    var session = A.buildSession(engine.config, result, app.startedAt);
    app.session = session;
    app.engine = null;
    var saved = storage.saveSession(session);
    setControls(false);
    ui.closeDialog();
    $$('#screen-game .overlay').forEach(function (o) { o.hidden = true; });
    MT.rope.render($('#arena'), result.rope, null);
    SIDES(function (s) { $('#score-' + s).textContent = result.scores[s]; });
    $$('#screen-game .panel button').forEach(function (b) { b.disabled = true; });
    var winner = result.winner === 'draw' ? 'It’s a draw!' : A.SIDE_NAMES[result.winner] + ' wins!';
    ui.status(winner, result.winner);

    // A short pause so the class sees the final pull.
    app.countdown = setTimeout(function () {
      ui.results(session);
      ui.show('results');
      audio.play('win');
      ui.confetti(motionOK() && session.winner !== 'draw');
      if (!saved || !storage.isPersistent()) {
        ui.alert('Record not saved to this computer', '<p>This browser blocked or filled its local storage. Open <b>Teacher / Research Logs</b> and use <b>Export CSV</b> before closing the page.</p>');
      }
    }, result.reason === 'manual' ? 200 : 1600);
  }

  function requestEnd() {
    var engine = app.engine;
    if (!engine || engine.state.phase === 'ready') return;
    var wasPaused = engine.state.paused;
    if (!wasPaused) engine.pause();
    $('#overlay-pause').hidden = true;
    ui.confirm('End the match now?', '<p>The team ahead on the rope wins. If the flag is at the centre it is recorded as a draw. The results will be saved.</p>', 'End Match', 'btn-red')
      .then(function (yes) {
        if (app.engine !== engine) return;
        if (yes) engine.endManual();
        else if (wasPaused) $('#overlay-pause').hidden = false;
        else engine.resume();
      });
  }

  /* ================= answering ================= */
  function answer(side, value) {
    var engine = app.engine;
    if (!engine) return;
    var r = engine.submit(side, value);
    if (r.status === 'invalid') ui.feedback(side, '', 'Type a number first.');
  }

  function press(side, key) {
    var input = $('#panel-' + side + ' .num-input');
    var button = $('#panel-' + side + ' [data-submit]');
    if (!input || !button || button.disabled || !app.engine || app.engine.state.paused) return;
    if (key === 'enter') return answer(side, input.value);
    if (key === 'del') input.value = input.value.slice(0, -1);
    else if (input.value.length < 10 && !(key === '.' && input.value.indexOf('.') !== -1)) input.value += key;
  }

  function panelAction(target) {
    var btn = target.closest('button');
    var panel = target.closest('.panel');
    if (!btn || !panel || btn.disabled || !app.engine) return;
    var side = panel.getAttribute('data-side');
    if (btn.hasAttribute('data-choice')) answer(side, app.engine.state.current.choices[Number(btn.getAttribute('data-choice'))]);
    else if (btn.hasAttribute('data-key')) press(side, btn.getAttribute('data-key'));
    else if (btn.hasAttribute('data-submit')) press(side, 'enter');
  }

  function gameKey(e) {
    var engine = app.engine;
    if (!engine || ui.dialogOpen()) return;
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (engine.state.paused) engine.resume(); else if (engine.state.phase !== 'ready') engine.pause();
      return;
    }
    var c = engine.state.current;
    if (!c || engine.state.paused || engine.state.phase !== 'question') return;
    if (e.repeat) return;
    var top = /^Digit(\d)$/.exec(e.code), pad = /^Numpad(\d)$/.exec(e.code);
    var team = engine.config.mode === 'team';
    var side = null, key = null;
    if (c.type === 'mc') {
      var d = top ? Number(top[1]) : pad ? Number(pad[1]) : -1;
      var index = -1;
      if (d >= 1 && d <= 4) { side = team ? c.turn : 'green'; index = d - 1; }
      else if (!team && (d === 7 || d === 8 || d === 9 || d === 0) && d >= 0) { side = 'yellow'; index = d === 0 ? 3 : d - 7; }
      if (side) { e.preventDefault(); answer(side, c.choices[index]); }
      return;
    }
    if (top) { side = team ? c.turn : 'green'; key = top[1]; }
    else if (pad) { side = team ? c.turn : 'yellow'; key = pad[1]; }
    else if (e.code === 'Period') { side = team ? c.turn : 'green'; key = '.'; }
    else if (e.code === 'NumpadDecimal') { side = team ? c.turn : 'yellow'; key = '.'; }
    else if (e.code === 'Backspace') { side = team ? c.turn : 'green'; key = 'del'; }
    else if (e.code === 'NumpadSubtract') { side = team ? c.turn : 'yellow'; key = 'del'; }
    else if (e.code === 'Space') { side = team ? c.turn : 'green'; key = 'enter'; }
    else if (e.code === 'NumpadEnter') { side = team ? c.turn : 'yellow'; key = 'enter'; }
    else if (e.code === 'Enter' && team) { side = c.turn; key = 'enter'; }
    if (side) { e.preventDefault(); press(side, key); }
  }

  /* ================= dashboard ================= */
  function filters() {
    return {
      search: $('#f-search').value, from: $('#f-from').value, to: $('#f-to').value,
      stage: $('#f-stage').value, competency: $('#f-competency').value
    };
  }
  function isFiltered() { var f = filters(); return Object.keys(f).some(function (k) { return f[k]; }); }
  function records() { return A.filterRecords(storage.getSessions(), filters()); }

  function drawDashboard() {
    var list = records();
    ui.dashboard(list, app.dash.tab, app.dash.page, isFiltered());
    var rows = list.reduce(function (n, r) { return n + r.attempts.length; }, 0);
    $('#btn-export').textContent = 'Export CSV (' + rows + ' row' + (rows === 1 ? '' : 's') + (isFiltered() ? ', filtered' : '') + ')';
    $('#btn-export').disabled = !rows;
    var total = storage.getSessions().length;
    $('#btn-clear').disabled = !total;
    $('#storage-note').textContent = storage.isPersistent()
      ? total + ' saved match' + (total === 1 ? '' : 'es') + ' · about ' + storage.usedKilobytes() + ' KB on this browser. Export regularly as a backup.'
      : 'Warning: this browser is not saving data. Export before closing.';
    $('#btn-pin').textContent = app.settings.pinHash ? 'Change / remove PIN' : 'Set access PIN';
    $$('.tabs button').forEach(function (b) {
      var on = b.getAttribute('data-tab') === app.dash.tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on);
    });
  }

  function openDashboard() {
    var open = function () { app.dash.page = 0; drawDashboard(); ui.show('dashboard'); };
    if (!app.settings.pinHash || app.unlocked) return open();
    ui.dialog({
      title: 'Teacher access',
      html: '<label class="field"><span>Enter PIN</span><input type="password" id="pin-in" inputmode="numeric" autocomplete="off"></label>' +
        '<p class="hint">Forgot it? “Reset game settings” in Settings removes the PIN. This is a simple gate, not strong security.</p>',
      buttons: [{ label: 'Cancel', value: false }, { label: 'Open', value: true, cls: 'btn-yellow' }]
    }).then(function (r) {
      if (!r || !r.value) return;
      if (storage.hashPin($('#pin-in', r.box).value) === app.settings.pinHash) { app.unlocked = true; open(); }
      else ui.alert('Wrong PIN', '<p>That PIN is not correct.</p>');
    });
  }

  function editPin() {
    var has = !!app.settings.pinHash;
    var buttons = [{ label: 'Cancel', value: 'cancel' }];
    if (has) buttons.push({ label: 'Remove PIN', value: 'remove', cls: 'btn-red' });
    buttons.push({ label: 'Save PIN', value: 'save', cls: 'btn-yellow' });
    ui.dialog({
      title: 'Teacher access PIN',
      html: '<label class="field"><span>New PIN (at least 4 characters)</span><input type="password" id="pin-new" autocomplete="new-password"></label>' +
        '<p class="hint">This only discourages casual access. It does <b>not</b> secure the data: anyone with this computer can get around it.</p>',
      buttons: buttons
    }).then(function (r) {
      if (!r || r.value === 'cancel') return;
      if (r.value === 'remove') app.settings.pinHash = '';
      else {
        var v = $('#pin-new', r.box).value;
        if (v.length < 4) { ui.alert('PIN not changed', '<p>The PIN needs at least 4 characters.</p>'); return; }
        app.settings.pinHash = storage.hashPin(v);
        app.unlocked = true;
      }
      saveSettings();
      drawDashboard();
    });
  }

  function download(name, text) {
    var blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function today() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function exportCSV(list) { download('mathtug-records-' + today() + '.csv', A.toCSV(list)); }

  function clearRecords() {
    var total = storage.getSessions().length;
    ui.dialog({
      title: 'Delete ALL research records?',
      html: '<p>This permanently deletes <b>' + total + '</b> saved match' + (total === 1 ? '' : 'es') + ' from this browser (filters are ignored). It cannot be undone.</p>' +
        '<label class="field"><span>Type DELETE to confirm</span><input type="text" id="del-in" autocomplete="off"></label>',
      buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Export backup first', value: 'export', cls: 'btn-green' }, { label: 'Delete records', value: 'delete', cls: 'btn-red' }]
    }).then(function (r) {
      if (!r || r.value === 'cancel') return;
      if (r.value === 'export') { exportCSV(A.filterRecords(storage.getSessions(), {})); clearRecords(); return; }
      if ($('#del-in', r.box).value.trim().toUpperCase() !== 'DELETE') { ui.alert('Nothing was deleted', '<p>You did not type DELETE.</p>'); return; }
      storage.clearSessions();
      drawDashboard();
    });
  }

  /* ================= fullscreen ================= */
  function toggleFullscreen() {
    var d = document, el = d.documentElement;
    var active = d.fullscreenElement || d.webkitFullscreenElement;
    var fn = active ? (d.exitFullscreen || d.webkitExitFullscreen) : (el.requestFullscreen || el.webkitRequestFullscreen);
    var fail = function () { ui.alert('Fullscreen unavailable', '<p>Press <b>F11</b> on your keyboard instead.</p>'); };
    if (!fn) return fail();
    var p = fn.call(active ? d : el);
    if (p && p.catch) p.catch(fail);
  }

  /* ================= wiring ================= */
  function bind() {
    document.addEventListener('pointerdown', audio.unlock);
    document.addEventListener('keydown', audio.unlock);

    document.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-nav]');
      if (e.target.closest('.btn, .icon-btn, .tabs button')) audio.play('click');
      if (nav) {
        var to = nav.getAttribute('data-nav');
        if (to === 'results') ui.show('results'); else navigate(to);
        return;
      }
      if (e.target.closest('#btn-review')) { ui.confetti(false); ui.review(app.session); ui.show('review'); }
      if (e.target.closest('#btn-again')) startMatch(app.config);
    });

    // Setup
    $('#stage-list').innerHTML = Object.keys(B.STAGES).map(function (k, i) {
      var s = B.STAGES[k];
      return '<label class="stage"><input type="radio" name="stage" value="' + k + '"' + (i ? '' : ' checked') + '><span><b>' + s.name + '</b><small>' + s.phase + ' · ' + s.time + ' · ' + s.goal + '</small></span></label>';
    }).join('');
    $('#setup-form').addEventListener('change', syncSetup);
    // A plain button, not a form submission: some file previews block form
    // submission, which would leave Start Game doing nothing.
    function submitSetup() {
      var config = readSetup(), error = validate(config);
      $('#setup-error').textContent = error;
      if (!error) startMatch(config);
    }
    $('#btn-start').addEventListener('click', submitSetup);
    $('#setup-form').addEventListener('submit', function (e) { e.preventDefault(); });
    $('#setup-form').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.type === 'text') { e.preventDefault(); submitSetup(); }
    });

    // Gameplay: pointerdown so two players can touch at the same time.
    var panels = $('.panels');
    panels.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      panelAction(e.target);
    });
    panels.addEventListener('click', function (e) { if (e.detail === 0) panelAction(e.target); });  // keyboard "Enter" on a button
    document.addEventListener('keydown', function (e) { if (ui.current === 'game') gameKey(e); });
    $('#btn-pause').addEventListener('click', function () { if (app.engine) app.engine.pause(); this.blur(); });
    $('#btn-resume').addEventListener('click', function () { if (app.engine) app.engine.resume(); });
    $('#btn-skip').addEventListener('click', function () { if (app.engine) app.engine.skip(); this.blur(); });
    $('#btn-end').addEventListener('click', function () { this.blur(); requestEnd(); });
    $('#btn-end-paused').addEventListener('click', requestEnd);
    $$('[data-decide]').forEach(function (b) {
      b.addEventListener('click', function () { if (app.engine) app.engine.decide(b.getAttribute('data-decide')); });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && app.engine && app.engine.state.phase !== 'ready') app.engine.pause();
      audio.music();
    });
    root.addEventListener('beforeunload', function (e) {
      if (app.engine) { e.preventDefault(); e.returnValue = ''; }
    });

    // Dashboard
    $('#f-stage').insertAdjacentHTML('beforeend', Object.keys(B.STAGES).map(function (k) { return '<option value="' + k + '">' + B.STAGES[k].name + '</option>'; }).join(''));
    $('#f-competency').insertAdjacentHTML('beforeend', [1, 2, 3].map(function (c) { return '<option value="' + c + '">' + B.COMPETENCIES[c] + '</option>'; }).join(''));
    var refilter = function () { app.dash.page = 0; drawDashboard(); };
    $$('.filters input, .filters select').forEach(function (el) { el.addEventListener('input', refilter); el.addEventListener('change', refilter); });
    $('#f-reset').addEventListener('click', function () { $$('.filters input, .filters select').forEach(function (el) { el.value = ''; }); refilter(); });
    $$('.tabs button').forEach(function (b) { b.addEventListener('click', function () { app.dash.tab = b.getAttribute('data-tab'); refilter(); }); });
    $('#dash-table').addEventListener('click', function (e) {
      var page = e.target.closest('[data-page]'), view = e.target.closest('[data-view]');
      if (page) { app.dash.page = Number(page.getAttribute('data-page')); drawDashboard(); }
      if (view) {
        var s = storage.getSessions().filter(function (x) { return x.id === view.getAttribute('data-view'); })[0];
        if (s) ui.dialog({ title: 'Match record', wide: true, html: ui.sessionDetail(s), buttons: [{ label: 'Close', value: true, cls: 'btn-yellow' }] });
      }
    });
    $('#btn-export').addEventListener('click', function () { exportCSV(records()); });
    $('#btn-clear').addEventListener('click', clearRecords);
    $('#btn-pin').addEventListener('click', editPin);

    // Settings
    $$('[data-setting]').forEach(function (i) {
      i.addEventListener('change', function () { app.settings[i.getAttribute('data-setting')] = i.checked; saveSettings(); });
    });
    $('#btn-fullscreen').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', function () {
      $('#btn-fullscreen').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
    });
    $('#btn-reset-settings').addEventListener('click', function () {
      ui.confirm('Reset game settings?', '<p>Sound, animation and the teacher PIN go back to their defaults. Research records are kept.</p>', 'Reset').then(function (yes) {
        if (!yes) return;
        storage.resetSettings();
        app.settings = storage.getSettings();
        app.unlocked = false;
        applySettings();
        ui.toast('Settings reset.');
      });
    });
    $('#btn-settings-back').addEventListener('click', function () { navigate(app.settingsReturn); });

    // Another tab saved records: refresh the dashboard.
    root.addEventListener('storage', function () { if (ui.current === 'dashboard') drawDashboard(); });
  }

  /* ================= start-up ================= */
  function boot() {
    $('#load-help').hidden = true;     // scripts are running
    var steps = [
      function () {
        storage.init();
        app.settings = storage.getSettings();
      },
      function () { storage.getSessions(); },
      function () { audio.load(); },
      function () { return Promise.all(['assets/images/scene.svg', 'assets/images/field.svg'].map(loadImage)); },
      function () { return document.fonts ? Promise.all(['1em "MT Display"', '1em "MT Body"'].map(function (f) { return document.fonts.load(f); })) : null; },
      function () { ui.decorate(document); bind(); applySettings(); syncSetup(); }
    ];
    var done = 0;
    function progress() {
      var p = Math.round((done / steps.length) * 100);
      $('#load-bar').style.width = p + '%';
      $('#load-pct').textContent = p + '%';
      $('.progress').setAttribute('aria-valuenow', p);
    }
    document.body.insertAdjacentHTML('afterbegin', MT.art.defs);
    ui.decorate($('#screen-loading'));
    steps.reduce(function (chain, step) {
      return chain.then(step).catch(function (err) { console.warn('Start-up step failed', err); }).then(function () {
        done++;
        progress();
        return new Promise(function (r) { setTimeout(r, 60); });   // lets the bar repaint
      });
    }, Promise.resolve()).then(function () {
      setTimeout(function () { if (ui.current === 'loading') ui.show('menu'); }, 200);
    });
  }
  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = img.onerror = resolve;
      img.src = src;
    });
  }

  boot();
})(window);
