/* Rope position (integer -5..+5), pull power and the on-screen rope movement.
 * Negative = Team Green's advantage, positive = Team Yellow's, 0 = tie. */
(function (root) {
  'use strict';
  var LIMIT = 5;
  var STEP_PX = 36;          // SVG units per notch (see art.js arena)
  var POWER = { Easy: 1, Average: 2, Difficult: 3 };

  function create() {
    var pos = 0;
    return {
      get: function () { return pos; },
      reset: function () { pos = 0; return pos; },
      /* side: 'green' | 'yellow'. Returns the new clamped position. */
      pull: function (side, steps) {
        pos += (side === 'green' ? -1 : 1) * Math.max(0, Math.round(steps));
        pos = Math.max(-LIMIT, Math.min(LIMIT, pos));
        return pos;
      },
      winnerAtLimit: function () {
        return pos <= -LIMIT ? 'green' : pos >= LIMIT ? 'yellow' : null;
      },
      leader: function () { return pos < 0 ? 'green' : pos > 0 ? 'yellow' : null; }
    };
  }

  /* Moves rope, flag and both teams together: they share one SVG group. */
  function render(container, pos, pulledBy) {
    var group = container.querySelector('#rope-assembly');
    if (!group) return;
    group.style.transform = 'translateX(' + (pos * STEP_PX) + 'px)';
    group.setAttribute('data-position', pos);

    var notches = container.querySelectorAll('.notch');
    Array.prototype.forEach.call(notches, function (n) {
      var k = Number(n.getAttribute('data-k'));
      n.classList.toggle('lit', (pos < 0 && k < 0 && k >= pos) || (pos > 0 && k > 0 && k <= pos));
    });

    if (pulledBy) {                  // a big three-count heave for the team that scored
      var svg = group.ownerSVGElement;
      clearTimeout(heaveTimer);
      svg.classList.remove('heave-green', 'heave-yellow');
      void svg.getBoundingClientRect();
      svg.classList.add('heave-' + pulledBy);
      heaveTimer = setTimeout(function () { svg.classList.remove('heave-' + pulledBy); }, 1400);
    }
  }
  var heaveTimer = null;

  function describe(pos) {
    if (pos === 0) return 'Tied at the centre';
    var n = Math.abs(pos);
    return (pos < 0 ? 'Team Green' : 'Team Yellow') + ' leads by ' + n + (n === 1 ? ' notch' : ' notches');
  }

  var api = { LIMIT: LIMIT, STEP_PX: STEP_PX, POWER: POWER, create: create, render: render, describe: describe };
  root.MT = root.MT || {};
  root.MT.rope = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
