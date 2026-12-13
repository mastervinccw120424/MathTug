/* Local sound files only. The game works normally if audio cannot play. */
(function (root) {
  'use strict';
  var NAMES = ['click', 'correct', 'wrong', 'power', 'tick', 'go', 'win', 'music'];
  var sounds = {}, settings = { sound: true, music: false }, unlocked = false;

  function safePlay(a) {
    try { var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* silent */ }
  }
  var Audio_ = {
    load: function () {
      if (typeof Audio === 'undefined') return;
      NAMES.forEach(function (n) {
        var a = new Audio((root.MT.soundData && root.MT.soundData[n]) || 'assets/sounds/' + n + '.wav');
        a.preload = 'auto';
        sounds[n] = a;
      });
      if (sounds.music) { sounds.music.loop = true; sounds.music.volume = 0.35; }
    },
    apply: function (s) { settings = s; Audio_.music(); },
    /* Browsers only allow sound after the first click or key press. */
    unlock: function () { if (!unlocked) { unlocked = true; Audio_.music(); } },
    play: function (name) {
      if (!settings.sound || !unlocked || !sounds[name]) return;
      try { sounds[name].currentTime = 0; } catch (e) { /* not ready yet */ }
      safePlay(sounds[name]);
    },
    music: function () {
      var m = sounds.music;
      if (!m) return;
      if (settings.music && unlocked && !document.hidden) safePlay(m); else m.pause();
    }
  };
  root.MT = root.MT || {};
  root.MT.audio = Audio_;
})(typeof window !== 'undefined' ? window : globalThis);
