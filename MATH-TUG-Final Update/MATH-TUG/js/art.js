/* Original cartoon artwork drawn in SVG: players, tug-of-war arena, logo, trophy and icons. */
(function (root) {
  'use strict';
  var INK = '#3E2723';
  var KITS = {
    boy:  { shirt: '#2E7D32', shirt2: '#1B5E20', shorts: '#263238', skin: '#F2B98A', hair: '#5D3A1A', shoe: '#1B5E20' },
    girl: { shirt: '#FBC02D', shirt2: '#F57F17', shorts: '#263238', skin: '#F5C197', hair: '#6D4120', shoe: '#F57F17' }
  };

  /* A thick limb with a dark outline: draw wide ink first, colour on top. */
  function limb(pts, width, colour) {
    var d = 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
    var base = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
    return '<path d="' + d + '" ' + base + ' stroke="' + INK + '" stroke-width="' + (width + 5) + '"/>' +
      '<path d="' + d + '" ' + base + ' stroke="' + colour + '" stroke-width="' + width + '"/>';
  }
  function ink(extra) { return ' stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" ' + (extra || ''); }

  function shoe(x, y, colour) {
    return '<path d="M' + (x - 13) + ' ' + (y - 8) + ' q12 -9 22 0 q14 2 13 11 l-35 1 z" fill="' + colour + '"' + ink() + '/>' +
      '<path d="M' + (x - 13) + ' ' + (y + 3) + ' l35 -1" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>';
  }

  /* Head centred on 0,0, looking to the right (side) or at the viewer (front). */
  function head(kind, k, front, happy) {
    var s = '';
    if (kind === 'girl') {
      s += '<path d="M-22 -16 C-62 -30 -66 14 -46 38 C-44 20 -34 10 -20 8 Z" fill="' + k.hair + '"' + ink() + '/>';
      if (front) s += '<path d="M22 -16 C58 -26 60 12 46 34 C42 16 32 8 20 6 Z" fill="' + k.hair + '"' + ink() + '/>';
    }
    s += '<circle cx="0" cy="0" r="31" fill="' + k.skin + '"' + ink() + '/>';
    if (kind === 'girl') {
      s += '<path d="M-31 8 C-40 -26 -16 -40 6 -37 C28 -35 35 -18 32 -3 C20 -8 12 -17 9 -24 C2 -12 -14 -8 -22 -6 C-22 2 -25 8 -31 8 Z" fill="' + k.hair + '"' + ink() + '/>' +
        '<circle cx="-23" cy="-23" r="7" fill="#F57F17"' + ink() + '/>';
    } else {
      s += '<path d="M-31 6 C-40 -18 -28 -33 -14 -34 L-12 -43 L-3 -36 L5 -45 L12 -35 L24 -39 L23 -29 C32 -23 34 -13 31 -5 C22 -10 15 -16 12 -22 C0 -12 -14 -10 -20 -10 C-20 -1 -24 5 -31 6 Z" fill="' + k.hair + '"' + ink() + '/>';
    }
    if (front) {
      s += '<ellipse cx="-11" cy="1" rx="3.6" ry="5" fill="' + INK + '"/><ellipse cx="11" cy="1" rx="3.6" ry="5" fill="' + INK + '"/>' +
        '<circle cx="-9.8" cy="-1" r="1.3" fill="#fff"/><circle cx="12.2" cy="-1" r="1.3" fill="#fff"/>' +
        '<path d="M-10 13 Q0 27 10 13 Z" fill="#8E2C2C"' + ink() + '/>' +
        '<circle cx="-19" cy="11" r="4.5" fill="#EF8A80" opacity=".65"/><circle cx="19" cy="11" r="4.5" fill="#EF8A80" opacity=".65"/>';
    } else {
      s += '<ellipse cx="7" cy="0" rx="3.4" ry="4.6" fill="' + INK + '"/><ellipse cx="22" cy="0" rx="3" ry="4.4" fill="' + INK + '"/>' +
        '<path d="M0 -10 L13 -6 M19 -6 L28 -9" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
        (happy ? '<path d="M9 13 Q17 22 26 11" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'
               : '<path d="M9 12 L26 11 L23 18 L11 18 Z" fill="#fff"' + ink() + '/>') +
        '<circle cx="3" cy="10" r="4.5" fill="#EF8A80" opacity=".6"/>' +
        '<ellipse cx="-19" cy="5" rx="5" ry="7" fill="' + k.skin + '"' + ink() + '/>';
    }
    return s;
  }

  /* Pulling pose: feet at y=0, facing right, hands at about x=45..68, y=-85. */
  function puller(kind) {
    var k = KITS[kind];
    return '<ellipse cx="0" cy="3" rx="62" ry="8" fill="#1B5E20" opacity=".22"/>' +
      limb([[-14, -58], [-40, -36], [-42, -9]], 15, k.skin) + shoe(-44, -4, k.shoe) +
      limb([[-14, -58], [-34, -40]], 19, k.shorts) +
      limb([[-24, -106], [8, -80], [46, -85]], 12, k.skin) +
      '<path d="M-44 -112 Q-30 -128 -10 -114 L4 -64 Q-12 -50 -30 -56 Z" fill="' + k.shirt + '"' + ink() + '/>' +
      '<path d="M-31 -57 L3 -66 L8 -52 L-26 -42 Z" fill="' + k.shorts + '"' + ink() + '/>' +
      limb([[-6, -55], [24, -42], [38, -10]], 15, k.skin) + limb([[-8, -56], [16, -45]], 20, k.shorts) + shoe(38, -4, k.shoe) +
      '<g transform="translate(-22 -142) rotate(-6)">' + head(kind, k, false) + '</g>' +
      limb([[-20, -104], [20, -75], [64, -84]], 13, k.skin) +
      limb([[-21, -106], [-2, -91]], 18, k.shirt) +
      '<circle cx="47" cy="-85" r="9" fill="' + k.skin + '"' + ink() + '/><circle cx="66" cy="-85" r="9.5" fill="' + k.skin + '"' + ink() + '/>';
  }

  /* Cheering pose for the victory screen, facing the viewer. */
  function cheerer(kind) {
    var k = KITS[kind];
    var body = '<ellipse cx="0" cy="3" rx="52" ry="8" fill="#0d3b10" opacity=".25"/>' +
      limb([[-12, -52], [-24, -10]], 15, k.skin) + limb([[12, -52], [24, -10]], 15, k.skin) +
      shoe(-28, -4, k.shoe) + shoe(24, -4, k.shoe) +
      limb([[-21, -112], [-52, -86], [-34, -112]], 12, k.skin) +
      limb([[21, -112], [52, -134], [47, -178]], 12, k.skin) +
      '<path d="M-26 -118 Q0 -130 26 -118 L23 -64 L-23 -64 Z" fill="' + k.shirt + '"' + ink() + '/>' +
      '<path d="M-23 -66 L23 -66 L27 -40 L5 -40 L0 -52 L-5 -40 L-27 -40 Z" fill="' + k.shorts + '"' + ink() + '/>' +
      limb([[-22, -111], [-37, -100]], 17, k.shirt) + limb([[22, -111], [37, -122]], 17, k.shirt) +
      '<circle cx="-32" cy="-114" r="9.5" fill="' + k.skin + '"' + ink() + '/><circle cx="47" cy="-182" r="11" fill="' + k.skin + '"' + ink() + '/>' +
      '<g transform="translate(0 -150)">' + head(kind, k, true) + '</g>';
    return '<svg viewBox="-75 -200 150 212" class="cheerer" aria-hidden="true">' + body + '</svg>';
  }

  function ropeStrip(x1, x2, y) {
    var s = '<rect x="' + x1 + '" y="' + (y - 7) + '" width="' + (x2 - x1) + '" height="14" rx="7" fill="#FBC02D"' + ink() + '/>';
    for (var x = x1 + 8; x < x2 - 10; x += 12) {
      s += '<path d="M' + x + ' ' + (y + 5) + ' q7 -3 7 -10" fill="none" stroke="#C77D08" stroke-width="2.6" stroke-linecap="round"/>';
    }
    return s + '<rect x="' + (x1 + 4) + '" y="' + (y - 5) + '" width="' + (x2 - x1 - 8) + '" height="3" rx="1.5" fill="#FFF59D" opacity=".7"/>';
  }

  function crew(side, count) {
    var kind = side === 'green' ? 'boy' : 'girl', out = '';
    for (var i = count - 1; i >= 0; i--) {
      var who = i % 2 === 0 ? kind : (kind === 'boy' ? 'girl' : 'boy');
      var kit = who === kind ? puller(who) : recolour(puller(who), who, kind);
      var x = side === 'green' ? 320 - i * 62 : 840 + i * 62;
      var flip = side === 'green' ? '' : ' scale(-1 1)';
      out += '<g transform="translate(' + x + ' 300)' + flip + '"><g class="dust" fill="#E8DCB5"><circle cx="46" cy="-2" r="7"/><circle cx="58" cy="-6" r="5"/><circle cx="36" cy="-1" r="4"/></g>' +
        '<g class="tugger">' + kit + (i === 0 ? '<path class="sweat" d="M-56 -166 q-8 11 0 14 q8 -3 0 -14 Z" fill="#81D4FA" stroke="#0277BD" stroke-width="2"/>' : '') + '</g></g>';
    }
    return '<g class="crew crew-' + side + '">' + out + '</g>';
  }
  /* Team mates wear their own team's colours. */
  function recolour(svg, from, to) {
    ['shirt', 'shoe'].forEach(function (part) { svg = svg.split(KITS[from][part]).join(KITS[to][part]); });
    return svg;
  }

  /* The arena. Everything inside #rope-assembly moves with the rope. */
  function arena(playersPerSide) {
    var step = 36, mid = 580, s = '';
    s += '<path d="M' + (mid - 26) + ' 232 L' + (mid + 26) + ' 232 L' + (mid + 52) + ' 344 L' + (mid - 52) + ' 344 Z" fill="#BCAA7A" opacity=".85"/>' +
      '<line x1="' + mid + '" y1="140" x2="' + mid + '" y2="342" stroke="#fff" stroke-width="6" stroke-dasharray="14 9"/>';
    for (var k = -5; k <= 5; k++) {
      if (!k) continue;
      var x = mid + k * step, team = k < 0 ? 'g' : 'y';
      s += '<g class="notch notch-' + team + '" data-k="' + k + '">' +
        '<rect x="' + (x - 12) + '" y="308" width="24" height="30" rx="10"' + ink() + '/>' +
        '<text x="' + x + '" y="329" text-anchor="middle">' + Math.abs(k) + '</text></g>';
    }
    s += '<g id="rope-assembly" data-position="0"><g class="sway">' + ropeStrip(250, 910, 215) +
      crew('green', playersPerSide) + crew('yellow', playersPerSide) +
      '<g class="flag"><line x1="' + mid + '" y1="226" x2="' + mid + '" y2="118" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>' +
      '<line x1="' + mid + '" y1="224" x2="' + mid + '" y2="120" stroke="#A1662F" stroke-width="4" stroke-linecap="round"/>' +
      '<path class="flag-cloth" d="M' + (mid + 3) + ' 120 q24 -8 54 12 q-28 6 -54 24 Z" fill="#E53935"' + ink() + '/>' +
      '<circle cx="' + mid + '" cy="116" r="7" fill="#FBC02D"' + ink() + '/>' +
      '<rect x="' + (mid - 10) + '" y="204" width="20" height="22" rx="4" fill="#E53935"' + ink() + '/></g></g></g>';
    return '<svg id="arena-svg" viewBox="0 100 1160 244" preserveAspectRatio="xMidYMax meet" aria-label="Tug-of-war arena">' + s + '</svg>';
  }

  function logo(tagline) {
    var rope = '';
    for (var x = 40; x < 480; x += 16) rope += '<path d="M' + x + ' 136 q10 -4 10 -14" stroke="#C77D08" stroke-width="3" fill="none"/>';
    var word = function (extra) { return '<text x="260" y="106" text-anchor="middle" font-size="112" class="logo-word" ' + extra + '>MATH-TUG</text>'; };
    return '<svg class="logo" viewBox="0 0 520 ' + (tagline ? 200 : 156) + '" role="img" aria-label="MATH-TUG">' +
      '<rect x="22" y="120" width="476" height="18" rx="9" fill="#FBC02D" stroke="' + INK + '" stroke-width="3"/>' + rope +
      '<circle cx="24" cy="129" r="15" fill="#F9A825" stroke="' + INK + '" stroke-width="3"/><circle cx="496" cy="129" r="15" fill="#F9A825" stroke="' + INK + '" stroke-width="3"/>' +
      word('fill="#0F3D12" stroke="#0F3D12" stroke-width="22" stroke-linejoin="round" dy="6"') +
      word('fill="#FFF8C4" stroke="#FFF8C4" stroke-width="10" stroke-linejoin="round"') +
      word('fill="url(#goldText)" stroke="#8D5B00" stroke-width="1.5"') +
      (tagline ? '<rect x="76" y="146" width="368" height="46" rx="23" fill="#1B5E20" stroke="#FBC02D" stroke-width="3"/>' +
        '<text x="260" y="178" text-anchor="middle" font-size="28" fill="#fff" class="logo-tag">Think Fast. Pull Together.</text>' : '') +
      '</svg>';
  }

  function trophy() {
    return '<svg viewBox="0 0 120 120" class="trophy-svg" aria-hidden="true">' +
      '<path d="M30 20 H12 q0 34 30 38 M90 20 h18 q0 34 -30 38" fill="none" stroke="#C77D08" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M28 12 H92 V36 q0 34 -32 40 q-32 -6 -32 -40 Z" fill="url(#goldText)"' + ink() + '/>' +
      '<path d="M52 74 h16 l4 20 h-24 z" fill="#F9A825"' + ink() + '/><rect x="34" y="94" width="52" height="16" rx="4" fill="#8D5B00"' + ink() + '/>' +
      '<path d="M60 25 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2 z" fill="#FFF8C4"/></svg>';
  }

  var ICONS = {
    play: '<path d="M8 4l13 8-13 8z"/>',
    pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    flag: '<path d="M5 3h2v18H5zM8 4h11l-3 4 3 4H8z"/>',
    gear: '<path d="M10.5 2h3l.5 2.6 1.8.8 2.2-1.5 2.1 2.1-1.5 2.2.8 1.8 2.6.5v3l-2.6.5-.8 1.8 1.5 2.2-2.1 2.1-2.2-1.5-1.8.8-.5 2.6h-3l-.5-2.6-1.8-.8-2.2 1.5-2.1-2.1 1.5-2.2-.8-1.8L2 13.500v-3l2.6-.5.8-1.8-1.5-2.2L6 3.900l2.2 1.5 1.8-.8zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z" fill-rule="evenodd"/>',
    home: '<path d="M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z"/>',
    cap: '<path d="M12 3L1 8.500l11 5.500 9-4.500V17h2V8.500zM5 12.500V17c2 3 12 3 14 0v-4.500l-7 3.500z"/>',
    help: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.200 16h-2.400v-2.400h2.400zM15 11c-1 .900-1.800 1.300-1.800 3h-2.4c0-2.500 1.300-3.200 2.200-4 .500-.500.700-.900.700-1.400 0-.900-.700-1.500-1.700-1.5s-1.700.600-1.900 1.700L7.700 8.400C8 6.300 9.700 5 12 5c2.500 0 4.200 1.500 4.200 3.500 0 1.1-.5 1.800-1.200 2.500z"/>',
    clock: '<path d="M9 1h6v2H9zM12 5a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.500a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM11 9h2v5.5h-2z"/>',
    one: '<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-9 10c0-5 4-8 9-8s9 3 9 8z"/>',
    team: '<path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm15 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 21c0-5 3-8 7-8s7 3 7 8zM0 19c0-3.500 2-5.500 5-5.500l1 .200c-2 1.400-3 3.200-3 5.300zm24 0h-3c0-2.100-1-3.900-3-5.300l1-.200c3 0 5 2 5 5.5z"/>',
    bolt: '<path d="M13 1L4 14h7l-2 9 11-14h-7z"/>'
  };
  function icon(name) { return '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + ICONS[name] + '</svg>'; }

  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#FFF176"/><stop offset=".55" stop-color="#FBC02D"/><stop offset="1" stop-color="#F57F17"/></linearGradient></defs></svg>';

  var api = { arena: arena, cheerer: cheerer, logo: logo, trophy: trophy, icon: icon, defs: DEFS };
  root.MT = root.MT || {};
  root.MT.art = api;
})(typeof window !== 'undefined' ? window : globalThis);
