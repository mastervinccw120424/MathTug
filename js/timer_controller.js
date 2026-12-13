/* One pausable clock that owns every match timer (global countdown, turn
 * countdown, penalty lockouts, feedback delays). Pausing the clock freezes all
 * of them together; clear() removes them all when a match ends. */
(function (root) {
  'use strict';

  function createClock(nowFn) {
    var now = nowFn || function () {
      return (typeof performance !== 'undefined' ? performance.now() : Date.now());
    };
    var elapsed = 0;        // active (un-paused) milliseconds
    var last = null;
    var running = false;
    var timers = {};
    var interval = null;
    var listeners = [];

    function time() {
      return running ? elapsed + (now() - last) : elapsed;
    }

    var clock = {
      time: time,
      isRunning: function () { return running; },
      start: function () {
        if (running) return;
        last = now();
        running = true;
      },
      pause: function () {
        if (!running) return;
        elapsed = time();
        running = false;
      },
      after: function (id, ms, fn) { timers[id] = { due: time() + ms, fn: fn }; },
      cancel: function (id) { delete timers[id]; },
      has: function (id) { return !!timers[id]; },
      remaining: function (id) {
        return timers[id] ? Math.max(0, timers[id].due - time()) : 0;
      },
      onTick: function (fn) { listeners.push(fn); },
      /* Runs everything that is due, earliest first. */
      tick: function () {
        if (!running) return;
        var guard = 0;
        while (running && guard++ < 50) {
          var t = time(), nextId = null;
          for (var id in timers) {
            if (timers[id].due <= t && (nextId === null || timers[id].due < timers[nextId].due)) nextId = id;
          }
          if (nextId === null) break;
          var fn = timers[nextId].fn;
          delete timers[nextId];
          fn();
        }
        listeners.forEach(function (l) { l(); });
      },
      attach: function (everyMs) {
        if (interval === null) interval = setInterval(clock.tick, everyMs || 100);
      },
      destroy: function () {
        clock.pause();
        timers = {};
        listeners = [];
        if (interval !== null) { clearInterval(interval); interval = null; }
      },
      count: function () { return Object.keys(timers).length; }
    };
    return clock;
  }

  function formatTime(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  var api = { createClock: createClock, formatTime: formatTime };
  root.MT = root.MT || {};
  root.MT.timer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
