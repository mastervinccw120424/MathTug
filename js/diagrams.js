/* Labeled, responsive SVG diagrams built from each question's `diagram` data. */
(function (root) {
  'use strict';
  var FILL = '#DCEDC8', LINE = '#1B5E20', HOLE = '#FFFDF2';

  function text(x, y, s, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" class="dg-label">' + s + '</text>';
  }
  function path(d, fill) { return '<path d="' + d + '" fill="' + (fill || FILL) + '" stroke="' + LINE + '" stroke-width="2.5" stroke-linejoin="round"/>'; }
  function dash(x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#263238" stroke-width="1.8" stroke-dasharray="5 4"/>'; }
  function dot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="#263238"/>'; }
  function circle(cx, cy, r, fill) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (fill || FILL) + '" stroke="' + LINE + '" stroke-width="2.5"/>'; }
  function wrap(w, h, body, title) {
    return '<svg class="diagram" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + title + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
  }
  function len(v, u) { return typeof v === 'number' ? v + (u ? ' ' + u : '') : v; }

  /* Fit a w x h figure into maxW x maxH, keeping proportions readable. */
  function fit(w, h, maxW, maxH) {
    var ratio = Math.max(0.55, Math.min(2.1, w / h));
    var W = Math.min(maxW, maxH * ratio);
    return { W: W, H: W / ratio };
  }

  var SHAPES = {
    circle: function (s) {
      var b = circle(100, 90, 76, HOLE);
      if (s.d !== undefined) {
        b += dash(24, 90, 176, 90) + dot(100, 90) + text(100, 114, 'd = ' + len(s.d, s.u));
        if (s.d === 'd') b = circle(100, 90, 76, HOLE) + dash(24, 90, 176, 90) + dot(100, 90) + text(100, 114, 'd');
      } else {
        b += dash(100, 90, 154, 36) + dot(100, 90) + text(104, 116, s.r === 'r' ? 'r' : 'r = ' + len(s.r, s.u));
      }
      if (s.note) return wrap(200, 202, b + text(100, 194, s.note), 'Circle with ' + s.note);
      return wrap(200, 180, b, 'Circle');
    },
    quarter: function (s) {
      var b = path('M40 145 V25 A120 120 0 0 1 160 145 Z') + '<path d="M40 133h12v12" fill="none" stroke="#263238" stroke-width="1.5"/>' +
        text(100, 168, len(s.r, s.u)) + text(32, 90, len(s.r, s.u), 'end');
      return wrap(185, 178, b, 'Quarter circle');
    },
    semicircle: function (s) {
      var b = path('M22 115 A78 78 0 0 1 178 115 Z') + dot(100, 115) + text(100, 142, 'd = ' + len(s.d, s.u));
      return wrap(200, 160, b, 'Semicircle');
    },
    rect: function (s) {
      var f = fit(s.w, s.h, 150, 110), x = 20, y = 15;
      var b = path('M' + x + ' ' + y + 'h' + f.W + 'v' + f.H + 'h' + -f.W + 'Z') +
        text(x + f.W / 2, y + f.H + 22, len(s.w, s.u)) + text(x + f.W + 8, y + f.H / 2 + 5, len(s.h, s.u), 'start');
      return wrap(f.W + 85, f.H + 50, b, 'Rectangle');
    },
    square: function (s) {
      var b = path('M35 15h110v110h-110Z') + text(90, 147, len(s.s, s.u)) + text(153, 75, len(s.s, s.u), 'start');
      return wrap(215, 160, b, 'Square');
    },
    triangle: function (s) {
      var f = fit(s.b, s.h, 160, 110), x = 20, y = 15, ax = x + f.W * 0.42;
      var b = path('M' + x + ' ' + (y + f.H) + 'L' + ax + ' ' + y + 'L' + (x + f.W) + ' ' + (y + f.H) + 'Z') +
        dash(ax, y, ax, y + f.H) + '<path d="M' + ax + ' ' + (y + f.H - 9) + 'h9v9" fill="none" stroke="#263238" stroke-width="1.5"/>' +
        text(ax + 6, y + f.H * 0.68, len(s.h, s.u), 'start') + text(x + f.W / 2, y + f.H + 22, len(s.b, s.u));
      return wrap(f.W + 50, f.H + 50, b, 'Triangle');
    },
    rect_semi: function (s) {                       // semicircle on the right side
      var H = 100, W = Math.max(80, Math.min(150, H * s.w / s.h)), r = H / 2, x = 62, y = 14;
      var b = path('M' + x + ' ' + y + 'h' + W + 'a' + r + ' ' + r + ' 0 0 1 0 ' + H + 'h' + -W + 'Z') +
        dash(x + W, y, x + W, y + H) + text(x + W / 2, y + H + 22, len(s.w, s.u)) + text(x - 7, y + r + 5, len(s.h, s.u), 'end');
      return wrap(x + W + r + 12, H + 48, b, 'Rectangle with a semicircle on one side');
    },
    rect_semi_top: function (s) {
      var W = s.w >= s.h ? 120 : 100, H = Math.max(60, Math.min(120, W * s.h / s.w)), r = W / 2, x = 20, y = r + 10;
      var b = path('M' + x + ' ' + y + 'a' + r + ' ' + r + ' 0 0 1 ' + W + ' 0v' + H + 'h' + -W + 'Z') +
        dash(x, y, x + W, y) + text(x + r, y + H + 22, len(s.w, s.u)) + text(x + W + 8, y + H / 2 + 5, len(s.h, s.u), 'start');
      return wrap(x + W + 70, y + H + 34, b, 'Rectangle with a semicircle on top');
    },
    stadium: function (s) {
      var H = 90, W = Math.max(90, Math.min(160, H * s.w / s.h)), r = H / 2, x = r + 12, y = 14;
      var b = path('M' + x + ' ' + y + 'h' + W + 'a' + r + ' ' + r + ' 0 0 1 0 ' + H + 'h' + -W + 'a' + r + ' ' + r + ' 0 0 1 0 ' + -H + 'Z') +
        dash(x, y, x, y + H) + dash(x + W, y, x + W, y + H) +
        text(x + W / 2, y + H + 22, len(s.w, s.u)) + text(x + 7, y + r + 5, len(s.h, s.u), 'start');
      return wrap(W + H + 24, H + 48, b, 'Rectangle with a semicircle on each end');
    },
    square_tri: function (s) {
      var side = 90, th = Math.max(36, Math.min(75, side * s.th / s.s)), x = 55, y = th + 12, mid = x + side / 2;
      var b = path('M' + x + ' ' + y + 'L' + mid + ' ' + (y - th) + 'L' + (x + side) + ' ' + y + 'v' + side + 'h' + -side + 'Z') +
        dash(x, y, x + side, y) + dash(mid, y - th, mid, y) + text(mid + 6, y - 9, len(s.th, s.u), 'start') +
        text(mid, y + side + 22, len(s.s, s.u)) + text(x - 7, y + side / 2 + 5, len(s.s, s.u), 'end');
      return wrap(200, y + side + 32, b, 'Square with a triangle on top');
    },
    rect_tri_top: function (s) {
      var W = 120, H = Math.max(50, Math.min(100, W * s.h / s.w)), th = Math.max(36, Math.min(70, W * s.th / s.w)),
        x = 55, y = th + 12, mid = x + W / 2;
      var b = path('M' + x + ' ' + y + 'L' + mid + ' ' + (y - th) + 'L' + (x + W) + ' ' + y + 'v' + H + 'h' + -W + 'Z') +
        dash(x, y, x + W, y) + dash(mid, y - th, mid, y) + text(mid + 6, y - 9, len(s.th, s.u), 'start') +
        text(mid, y + H + 22, len(s.w, s.u)) + text(x - 7, y + H / 2 + 5, len(s.h, s.u), 'end');
      return wrap(230, y + H + 32, b, 'Rectangle with a triangle on top');
    },
    rect_tri: function (s) {                        // triangle pointing right
      var H = 90, W = Math.max(90, Math.min(130, H * s.w / s.h)), t = Math.max(42, Math.min(70, H * s.tb / s.h)), x = 55, y = 14;
      var b = path('M' + x + ' ' + y + 'h' + W + 'L' + (x + W + t) + ' ' + (y + H / 2) + 'L' + (x + W) + ' ' + (y + H) + 'h' + -W + 'Z') +
        dash(x + W, y, x + W, y + H) + dash(x + W, y + H / 2, x + W + t, y + H / 2) +
        text(x + W + t / 2, y + H + 22, len(s.tb, s.u)) + text(x + W / 2, y + H + 22, len(s.w, s.u)) + text(x - 7, y + H / 2 + 5, len(s.h, s.u), 'end');
      return wrap(x + W + t + 14, H + 48, b, 'Rectangle with a triangle on one side');
    },
    lshape: function (s) {
      var f = fit(s.W, s.H, 150, 115), x = 55, y = 28;
      var cw = f.W * Math.max(0.3, s.cw / s.W), ch = f.H * Math.max(0.3, s.ch / s.H);
      var b = path('M' + x + ' ' + y + 'h' + (f.W - cw) + 'v' + ch + 'h' + cw + 'v' + (f.H - ch) + 'h' + -f.W + 'Z') +
        dash(x + f.W - cw, y, x + f.W, y) + dash(x + f.W, y, x + f.W, y + ch) +
        text(x + f.W - cw / 2, y - 8, len(s.cw, s.u)) + text(x + f.W + 7, y + ch / 2 + 5, len(s.ch, s.u), 'start') +
        text(x + f.W / 2, y + f.H + 22, len(s.W, s.u)) + text(x - 7, y + f.H / 2 + 5, len(s.H, s.u), 'end');
      return wrap(x + f.W + 58, y + f.H + 32, b, 'L-shaped figure');
    },
    two_rect: function (s) {
      var W = 120, H = Math.max(65, Math.min(100, W * s.h / s.w)), w2 = Math.max(40, W * s.w2 / s.w), h2 = Math.max(34, H * s.h2 / s.h),
        x = 55, y = 14;
      var b = path('M' + x + ' ' + y + 'h' + W + 'v' + (H - h2) + 'h' + w2 + 'v' + h2 + 'h' + -(W + w2) + 'Z') +
        dash(x + W, y + H - h2, x + W, y + H) +
        text(x + W / 2, y + H + 22, len(s.w, s.u)) + text(x - 7, y + H / 2 + 5, len(s.h, s.u), 'end') +
        text(x + W + w2 / 2, y + H - h2 - 7, len(s.w2, s.u)) + text(x + W + w2 + 7, y + H - h2 / 2 + 5, len(s.h2, s.u), 'start');
      return wrap(x + W + w2 + 55, H + 48, b, 'Two joined rectangles');
    },
    square_circle: function (s) {
      var b = path('M35 15h120v120h-120Z', '#AED581') + circle(95, 75, 60, HOLE) + text(95, 158, len(s.s, s.u)) +
        text(163, 80, len(s.s, s.u), 'start');
      return wrap(220, 170, b, 'Circle inside a square; the corners are shaded');
    },
    rect_semi_cut: function (s) {                   // semicircle removed from the right side
      var H = 100, W = Math.max(115, Math.min(165, H * s.w / s.h)), r = H / 2, x = 55, y = 14;
      var b = path('M' + x + ' ' + y + 'h' + W + 'a' + r + ' ' + r + ' 0 0 0 0 ' + H + 'h' + -W + 'Z') +
        dash(x + W, y, x + W, y + H) + text(x + W / 2, y + H + 22, len(s.w, s.u)) +
        text(x - 7, y + r + 5, len(s.h, s.u), 'end') + text(x + W + 7, y + r + 5, 'd = ' + len(s.h, s.u), 'start');
      return wrap(x + W + 80, H + 48, b, 'Rectangle with a semicircle cut out');
    },
    rect_hole: function (s) {
      var f = fit(s.w, s.h, 160, 120), x = 55, y = 14, r = Math.max(26, Math.min(f.H * 0.38, f.W * s.r / s.w));
      var cx = x + f.W / 2, cy = y + f.H / 2;
      var b = path('M' + x + ' ' + y + 'h' + f.W + 'v' + f.H + 'h' + -f.W + 'Z', '#AED581') + circle(cx, cy, r, '#B3E5FC') +
        dash(cx, cy, cx + r, cy) + dot(cx, cy) + text(cx, cy + 19, len(s.r, s.u)) +
        text(cx, y + f.H + 22, len(s.w, s.u)) + text(x - 7, cy + 5, len(s.h, s.u), 'end');
      return wrap(x + f.W + 15, f.H + 48, b, 'Rectangle with a circle cut out');
    },
    ring: function (s) {
      var R = 78, r = Math.max(34, Math.min(62, R * s.r / (s.r + s.w)));
      var b = circle(100, 90, R, '#AED581') + circle(100, 90, r, HOLE) + dot(100, 90) + dash(100, 90, 100 - r, 90) +
        text(100 - r / 2, 108, len(s.r, s.u));
      if (s.path) b += dash(100 + r, 90, 100 + R, 90) + text(100 + (r + R) / 2, 82, len(s.w, s.u));
      else b += dash(100, 90, 100 + R * 0.707, 90 - R * 0.707) + text(148, 24, len(s.r + s.w, s.u), 'start');
      return wrap(210, 180, b, 'Two circles with the same centre; the ring between them is shaded');
    }
  };

  var api = {
    render: function (spec) { return spec && SHAPES[spec.t] ? SHAPES[spec.t](spec) : ''; },
    types: Object.keys(SHAPES)
  };
  root.MT = root.MT || {};
  root.MT.diagrams = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
