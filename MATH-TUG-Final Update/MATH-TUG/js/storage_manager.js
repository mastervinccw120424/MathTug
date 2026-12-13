/* LocalStorage persistence: match records and settings. */
(function (root) {
  'use strict';
  var KEY_SESSIONS = 'mathtug.sessions.v1';
  var KEY_SETTINGS = 'mathtug.settings.v2';
  var KEY_SETTINGS_OLD = 'mathtug.settings.v1';
  var memory = {};
  var persistent = true;
  var store = null;

  var DEFAULT_SETTINGS = { sound: true, music: false, animation: true, reducedMotion: false, pinHash: '' };

  function read(key) {
    try { if (store) return store.getItem(key); } catch (e) { persistent = false; }
    return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
  }
  function write(key, value) {
    memory[key] = value;
    try {
      if (store) { store.setItem(key, value); return true; }
    } catch (e) { persistent = false; }
    return false;
  }
  function parse(key, fallback) {
    var raw = read(key);
    if (raw === null || raw === undefined) return fallback;
    try { return JSON.parse(raw); }
    catch (e) {
      // Never overwrite unreadable research data: keep a copy first.
      write(key + '.corrupt.' + Date.now(), raw);
      return fallback;
    }
  }

  var Storage = {
    init: function () {
      try {
        store = root.localStorage;
        store.setItem('mathtug.probe', '1');
        store.removeItem('mathtug.probe');
        persistent = true;
      } catch (e) { store = null; persistent = false; }
      return persistent;
    },
    isPersistent: function () { return persistent; },

    getSessions: function () {
      var data = parse(KEY_SESSIONS, []);
      return Array.isArray(data) ? data : [];
    },
    /* Adds or replaces one session (matched by id). Returns true if it reached disk. */
    saveSession: function (session) {
      var all = Storage.getSessions().filter(function (s) { return s.id !== session.id; });
      all.push(session);
      return write(KEY_SESSIONS, JSON.stringify(all));
    },
    clearSessions: function () { return write(KEY_SESSIONS, '[]'); },
    usedKilobytes: function () { return Math.round((read(KEY_SESSIONS) || '').length * 2 / 1024); },

    getSettings: function () {
      var saved = parse(KEY_SETTINGS, null);
      if (!saved) {   // first run of this version: keep sound and PIN, turn animation back on
        var old = parse(KEY_SETTINGS_OLD, null) || {};
        saved = { sound: old.sound, music: old.music, pinHash: old.pinHash };
      }
      var out = {};
      Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
        out[k] = saved && saved[k] !== undefined ? saved[k] : DEFAULT_SETTINGS[k];
      });
      return out;
    },
    saveSettings: function (settings) { return write(KEY_SETTINGS, JSON.stringify(settings)); },
    resetSettings: function () { return Storage.saveSettings(DEFAULT_SETTINGS); },

    /* A light obfuscation only. This is NOT security: anyone with the browser can bypass it. */
    hashPin: function (pin) {
      var h = 5381;
      for (var i = 0; i < pin.length; i++) h = ((h << 5) + h + pin.charCodeAt(i)) >>> 0;
      return 'p' + h.toString(36);
    }
  };

  root.MT = root.MT || {};
  root.MT.storage = Storage;
  if (typeof module !== 'undefined' && module.exports) module.exports = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
