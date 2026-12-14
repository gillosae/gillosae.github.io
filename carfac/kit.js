/* kit.js — small drawing/interaction toolkit for the CARFAC page.
 * Every figure is a function of its state that returns SVG markup; the kit
 * supplies palette, scales, axes, legends, heatmap images, controls and
 * lazy mounting. No dependencies.
 */
(function (root) {
  'use strict';

  var KIT = {};
  var doc = root.document;

  /* ================= palette ================= */

  // Single-hue ramps, OKLCH lightness 0.96 → 0.32 in equal steps (index 0 = lightest).
  var RAMPS = {
    blue: ['#eaf3fe', '#d4e7ff', '#bfdafd', '#a7ceff', '#91c1fe', '#7ab4fe', '#60a7fe', '#4499fe', '#2f8cf5', '#1f7fe8', '#0872da', '#0567c6', '#025cb2', '#00519f', '#03468a', '#013c78', '#003266'],
    orange: ['#fdeee8', '#ffdcce', '#fdcbb5', '#ffb799', '#ffa47c', '#fe8f5d', '#fe7732', '#f1691c', '#e25d07', '#d05400', '#be4c02', '#ab4503', '#993d04', '#893500', '#772d01', '#672602', '#562002'],
    aqua: ['#ccffed', '#87ffdc', '#5df6cd', '#4ce8c0', '#39dbb3', '#21cea7', '#00c09b', '#0db28f', '#07a484', '#029678', '#0b886d', '#067b62', '#036e58', '#00614d', '#055543', '#024839', '#013d2f'],
    red: ['#feeeec', '#fedbd8', '#fdc9c4', '#feb5af', '#ffa099', '#ff8a83', '#ff716c', '#fe5553', '#f24245', '#e43138', '#d51d2c', '#c50321', '#b0061d', '#9d0218', '#8a0414', '#77000f', '#65020c'],
    graphite: ['#ebf2ff', '#dde5f4', '#d0d8e6', '#c3cbd9', '#b6becc', '#aab1c0', '#9da5b3', '#9199a6', '#858d9a', '#79818e', '#6d7582', '#626976', '#575e6a', '#4c535f', '#414854', '#373d49', '#2d333e']
  };

  // Module identity: CAR blue · DOHC orange · DIHC aqua · AGC graphite (three hues + a neutral).
  var PALETTE = {
    light: {
      mode: 'light',
      bg: '#f5f6f8', surface: '#ffffff', surface2: '#eef0f4',
      ink: '#14171c', ink2: '#555c69', ink3: '#8a909b',
      grid: '#e8eaee', axis: '#c4c8d0',
      car: '#257de0', ohc: '#f47230', ihc: '#00b894', agc: '#4b5262',
      red: '#ec4647', mid: '#eff0f2'
    },
    dark: {
      mode: 'dark',
      bg: '#0f1114', surface: '#17191d', surface2: '#1f2227',
      ink: '#eceef2', ink2: '#a3aab7', ink3: '#6f7683',
      grid: '#262a31', axis: '#454b56',
      car: '#338ced', ohc: '#e76624', ihc: '#00a888', agc: '#b9bfcb',
      red: '#eb6263', mid: '#24272c'
    }
  };
  var HUE_OF = { car: 'blue', ohc: 'orange', ihc: 'aqua', agc: 'graphite', red: 'red' };
  var mode = 'light';

  KIT.RAMPS = RAMPS;
  KIT.PALETTE = PALETTE;
  KIT.setMode = function (m) { mode = (m === 'dark') ? 'dark' : 'light'; };
  KIT.mode = function () { return mode; };
  KIT.theme = function () { return PALETTE[mode]; };

  function hex2rgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  KIT.hex2rgb = hex2rgb;

  // n ordered steps of one hue (module key or hue name). Index 0 = "least".
  // Light mode runs light → dark; dark mode runs dark → light (the anchor flips).
  KIT.ord = function (key, n) {
    var ramp = RAMPS[HUE_OF[key] || key], out = [], i;
    if (n === 1) return [PALETTE[mode][key] || ramp[9]];
    for (i = 0; i < n; i++) {
      var f = i / (n - 1);
      out.push(mode === 'light' ? ramp[Math.round(5 + 10 * f)] : ramp[Math.round(11 - 10 * f)]);
    }
    return out;
  };

  function rampFn(stops) {
    var rgb = stops.map(hex2rgb), m = rgb.length - 1;
    return function (t) {
      if (!(t > 0)) return rgb[0];
      if (t >= 1) return rgb[m];
      var x = t * m, i = Math.floor(x), f = x - i, a = rgb[i], b = rgb[i + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    };
  }
  // Sequential ramp: 0 recedes into the surface, 1 is the strongest step.
  KIT.seqRamp = function (key) {
    var ramp = RAMPS[HUE_OF[key] || key], T = PALETTE[mode];
    var stops = mode === 'light' ? [T.surface].concat(ramp.slice(1)) : [T.surface].concat(ramp.slice(0, 15).reverse());
    return rampFn(stops);
  };
  // Diverging ramp: −1 red … 0 neutral … +1 blue.
  KIT.divRamp = function () {
    var T = PALETTE[mode], b = RAMPS.blue, r = RAMPS.red;
    var neg = mode === 'light' ? rampFn([T.mid].concat(r.slice(2, 15))) : rampFn([T.mid].concat(r.slice(2, 13).reverse()));
    var pos = mode === 'light' ? rampFn([T.mid].concat(b.slice(2, 15))) : rampFn([T.mid].concat(b.slice(2, 13).reverse()));
    return function (v) { return v < 0 ? neg(-v) : pos(v); };
  };

  /* ================= small utilities ================= */

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) { return (Math.round(v * 10) / 10).toString(); }
  KIT.esc = esc;
  KIT.num = num;
  KIT.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  KIT.lerp = function (a, b, t) { return a + (b - a) * t; };

  KIT.fmt = {
    hz: function (f) {
      if (f >= 1000) { var k = f / 1000; return (Math.abs(k - Math.round(k)) < 0.05 ? Math.round(k) : k.toFixed(1)) + 'k'; }
      return String(Math.round(f));
    },
    hzLong: function (f) { return f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 1 : 2) + ' kHz' : Math.round(f) + ' Hz'; },
    fix: function (d) { return function (v) { return v.toFixed(d); }; },
    int: function (v) { return String(Math.round(v)); },
    sig: function (v) {
      var a = Math.abs(v);
      if (a === 0) return '0';
      if (a >= 100) return v.toFixed(0);
      if (a >= 10) return v.toFixed(1);
      if (a >= 1) return v.toFixed(2);
      return v.toFixed(3);
    }
  };

  // Rough text width (px) for layout: Hangul/CJK ≈ 1 em, Latin ≈ 0.56 em.
  KIT.textW = function (s, size) {
    var w = 0;
    s = String(s).replace(/_\{([^}]*)\}/g, '$1');
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c > 0x2e80) w += 1.0;
      else if (c === 32) w += 0.3;
      else if (c >= 48 && c <= 57) w += 0.6;
      else if (c >= 65 && c <= 90) w += 0.68;
      else if ('.,:;\'|!()[]ijlt·'.indexOf(s[i]) >= 0) w += 0.34;
      else w += 0.56;
    }
    return w * size;
  };

  /* ================= SVG primitives ================= */

  var FONT = "'Pretendard Variable', Pretendard, 'Noto Sans KR', 'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif";
  var MONO = "ui-monospace, 'SF Mono', 'JetBrains Mono', 'D2Coding', Menlo, Consolas, monospace";
  KIT.FONT = FONT;
  KIT.MONO = MONO;

  var uid = 0;
  KIT.uid = function (p) { uid++; return (p || 'k') + uid; };

  // Text with optional subscripts written as  y_{i}.
  KIT.text = function (x, y, str, o) {
    o = o || {};
    var T = KIT.theme(), size = o.size || 12;
    var a = ' x="' + num(x) + '" y="' + num(y) + '" font-size="' + size + '" fill="' + (o.fill || T.ink2) + '"';
    if (o.anchor) a += ' text-anchor="' + o.anchor + '"';
    if (o.weight) a += ' font-weight="' + o.weight + '"';
    if (o.italic) a += ' font-style="italic"';
    if (o.mono) a += ' font-family="' + MONO + '"';
    if (o.opacity !== undefined) a += ' opacity="' + o.opacity + '"';
    if (o.rotate) a += ' transform="rotate(' + o.rotate + ' ' + num(x) + ' ' + num(y) + ')"';
    if (o.nums) a += ' style="font-variant-numeric: tabular-nums"';
    var s = String(str), body = '';
    if (s.indexOf('_{') < 0) body = esc(s);
    else {
      var re = /_\{([^}]*)\}/g, last = 0, m, shifted = false, d = num(size * 0.26);
      while ((m = re.exec(s))) {
        var pre = s.slice(last, m.index);
        if (pre) { body += shifted ? '<tspan dy="-' + d + '">' + esc(pre) + '</tspan>' : esc(pre); shifted = false; }
        body += '<tspan dy="' + (shifted ? 0 : d) + '" font-size="' + num(size * 0.74) + '">' + esc(m[1]) + '</tspan>';
        shifted = true; last = re.lastIndex;
      }
      var rest = s.slice(last);
      if (rest) body += '<tspan dy="-' + d + '">' + esc(rest) + '</tspan>';
    }
    return '<text' + a + '>' + body + '</text>';
  };

  // Text on a surface-colored halo so it stays legible over marks.
  KIT.label = function (x, y, str, o) {
    o = o || {};
    var T = KIT.theme(), size = o.size || 12;
    var halo = KIT.text(x, y, str, Object.assign({}, o, { fill: o.halo || T.surface })).replace('<text', '<text stroke="' + (o.halo || T.surface) + '" stroke-width="3.5" stroke-linejoin="round"');
    return halo + KIT.text(x, y, str, Object.assign({ fill: T.ink, size: size }, o));
  };

  KIT.line = function (x1, y1, x2, y2, o) {
    o = o || {};
    return '<line x1="' + num(x1) + '" y1="' + num(y1) + '" x2="' + num(x2) + '" y2="' + num(y2) + '" stroke="' + (o.color || KIT.theme().axis) + '" stroke-width="' + (o.width || 1) + '"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + (o.cap ? ' stroke-linecap="' + o.cap + '"' : '') + '/>';
  };

  KIT.rect = function (x, y, w, h, o) {
    o = o || {};
    return '<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(Math.max(0, w)) + '" height="' + num(Math.max(0, h)) + '"' +
      (o.r ? ' rx="' + o.r + '"' : '') + ' fill="' + (o.fill || 'none') + '"' +
      (o.fillOpacity !== undefined ? ' fill-opacity="' + o.fillOpacity + '"' : '') +
      (o.stroke ? ' stroke="' + o.stroke + '" stroke-width="' + (o.width || 1) + '"' : '') +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') +
      (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + '/>';
  };

  KIT.circle = function (x, y, r, o) {
    o = o || {};
    return '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + r + '" fill="' + (o.fill || 'none') + '"' +
      (o.fillOpacity !== undefined ? ' fill-opacity="' + o.fillOpacity + '"' : '') +
      (o.stroke ? ' stroke="' + o.stroke + '" stroke-width="' + (o.width || 1) + '"' : '') +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') +
      (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + '/>';
  };

  // Data marker with a surface ring.
  KIT.dot = function (x, y, color, r) {
    return KIT.circle(x, y, r || 4.5, { fill: color, stroke: KIT.theme().surface, width: 2 });
  };

  KIT.path = function (d, o) {
    o = o || {};
    return '<path d="' + d + '" fill="' + (o.fill || 'none') + '"' +
      (o.fillOpacity !== undefined ? ' fill-opacity="' + o.fillOpacity + '"' : '') +
      (o.color || o.stroke ? ' stroke="' + (o.color || o.stroke) + '" stroke-width="' + (o.width || 2) + '" stroke-linejoin="round" stroke-linecap="' + (o.cap || 'round') + '"' : '') +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') +
      (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + '/>';
  };

  // Polyline through pixel points [[x,y],…] with an arrowhead at the end.
  KIT.arrow = function (pts, o) {
    o = o || {};
    var T = KIT.theme(), color = o.color || T.ink2, w = o.width || 1.5, head = o.head === undefined ? 7 : o.head;
    var n = pts.length, a = pts[n - 2], b = pts[n - 1];
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    var ex = b[0] - Math.cos(ang) * head * 0.8, ey = b[1] - Math.sin(ang) * head * 0.8;
    var d = '';
    for (var i = 0; i < n; i++) {
      var p = (i === n - 1 && head) ? [ex, ey] : pts[i];
      d += (i ? 'L' : 'M') + num(p[0]) + ' ' + num(p[1]);
    }
    var s = '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="butt"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + '>' +
      (o.flow && KIT.motionOK() ? '<animate attributeName="stroke-dashoffset" from="' + (o.flow > 0 ? 16 : 0) + '" to="' + (o.flow > 0 ? 0 : 16) + '" dur="' + (o.dur || 0.9) + 's" repeatCount="indefinite"/>' : '') + '</path>';
    if (head) {
      var hx = b[0], hy = b[1], hw = head * 0.5;
      var p1 = [hx - Math.cos(ang) * head + Math.sin(ang) * hw, hy - Math.sin(ang) * head - Math.cos(ang) * hw];
      var p2 = [hx - Math.cos(ang) * head - Math.sin(ang) * hw, hy - Math.sin(ang) * head + Math.cos(ang) * hw];
      s += '<polygon points="' + num(hx) + ',' + num(hy) + ' ' + num(p1[0]) + ',' + num(p1[1]) + ' ' + num(p2[0]) + ',' + num(p2[1]) + '" fill="' + color + '"' + (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + '/>';
    }
    return s;
  };

  // Labeled block for diagrams. o.key: module key for color; o.sub: second line.
  KIT.block = function (x, y, w, h, title, o) {
    o = o || {};
    var T = KIT.theme(), c = o.color || (o.key ? T[o.key] : T.axis);
    var s = KIT.rect(x, y, w, h, { r: o.r === undefined ? 7 : o.r, fill: o.fill || c, fillOpacity: o.fillOpacity === undefined ? (o.key || o.color ? 0.13 : 0) : o.fillOpacity, stroke: c, width: o.strokeWidth || 1.5, dash: o.dash, opacity: o.opacity });
    var cy = y + h / 2 + (o.sub ? -3 : 4.5);
    if (title) s += KIT.text(x + w / 2, cy, title, { anchor: 'middle', size: o.size || 13, weight: 650, fill: T.ink, opacity: o.opacity });
    if (o.sub) s += KIT.text(x + w / 2, cy + 15, o.sub, { anchor: 'middle', size: o.subSize || 10.5, fill: T.ink2, opacity: o.opacity });
    return s;
  };

  KIT.group = function (inner, o) {
    o = o || {};
    return '<g' + (o.opacity !== undefined ? ' opacity="' + o.opacity + '"' : '') + (o.transform ? ' transform="' + o.transform + '"' : '') + (o.clip ? ' clip-path="url(#' + o.clip + ')"' : '') + '>' + inner + '</g>';
  };

  /* ================= scales and axes ================= */

  function niceTicks(min, max, count) {
    var span = max - min;
    if (!(span > 0)) return [min];
    var step = Math.pow(10, Math.floor(Math.log10(span / count)));
    var err = span / count / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var out = [], v = Math.ceil(min / step - 1e-9) * step;
    for (; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
    return out;
  }
  function logTicks(min, max) {
    var out = [], e0 = Math.floor(Math.log10(min)), e1 = Math.ceil(Math.log10(max));
    var few = (e1 - e0) <= 3;
    for (var e = e0; e <= e1; e++) {
      var mult = few ? [1, 2, 5] : [1];
      for (var k = 0; k < mult.length; k++) {
        var v = mult[k] * Math.pow(10, e);
        if (v >= min * 0.999 && v <= max * 1.001) out.push(v);
      }
    }
    return out;
  }
  KIT.niceTicks = niceTicks;

  /* plot({x0,y0,w,h, m:{l,r,t,b}, x:{min,max,log,ticks,fmt,label,grid}, y:{…}})
   * → {X(v), Y(v), frame, clip, px0, px1, py0, py1, line(), area(), … } */
  KIT.plot = function (o) {
    var T = KIT.theme();
    var m = Object.assign({ l: 54, r: 16, t: 14, b: 40 }, o.m || {});
    var x0 = o.x0 || 0, y0 = o.y0 || 0;
    var px0 = x0 + m.l, px1 = x0 + o.w - m.r, py0 = y0 + m.t, py1 = y0 + o.h - m.b;
    var ax = o.x, ay = o.y;
    function mk(a, p0, p1) {
      if (a.log) { var l0 = Math.log(a.min), l1 = Math.log(a.max); return function (v) { return p0 + (Math.log(v > 0 ? v : a.min * 1e-6) - l0) / (l1 - l0) * (p1 - p0); }; }
      return function (v) { return p0 + (v - a.min) / (a.max - a.min) * (p1 - p0); };
    }
    function inv(a, p0, p1) {
      if (a.log) { var l0 = Math.log(a.min), l1 = Math.log(a.max); return function (p) { return Math.exp(l0 + (p - p0) / (p1 - p0) * (l1 - l0)); }; }
      return function (p) { return a.min + (p - p0) / (p1 - p0) * (a.max - a.min); };
    }
    var X = mk(ax, px0, px1), Y = mk(ay, py1, py0);
    var xt = Array.isArray(ax.ticks) ? ax.ticks : (ax.log ? logTicks(ax.min, ax.max) : niceTicks(ax.min, ax.max, ax.ticks || 6));
    var yt = Array.isArray(ay.ticks) ? ay.ticks : (ay.log ? logTicks(ay.min, ay.max) : niceTicks(ay.min, ay.max, ay.ticks || 5));
    var xf = ax.fmt || (ax.log ? KIT.fmt.hz : String), yf = ay.fmt || String;
    var clip = KIT.uid('clip');
    var s = '<defs><clipPath id="' + clip + '"><rect x="' + num(px0) + '" y="' + num(py0 - 1) + '" width="' + num(px1 - px0) + '" height="' + num(py1 - py0 + 2) + '"/></clipPath></defs>';
    var i, p;
    if (o.bg) s += KIT.rect(px0, py0, px1 - px0, py1 - py0, { fill: o.bg });
    if (ay.grid !== false) for (i = 0; i < yt.length; i++) { p = Y(yt[i]); s += KIT.line(px0, p, px1, p, { color: T.grid }); }
    if (ax.grid) for (i = 0; i < xt.length; i++) { p = X(xt[i]); s += KIT.line(p, py0, p, py1, { color: T.grid }); }
    if (ax.axis !== false) s += KIT.line(px0, py1, px1, py1, { color: T.axis });
    if (ay.axis) s += KIT.line(px0, py0, px0, py1, { color: T.axis });
    if (ax.labels !== false) for (i = 0; i < xt.length; i++) {
      p = X(xt[i]);
      s += KIT.line(p, py1, p, py1 + 4, { color: T.axis });
      s += KIT.text(p, py1 + 17, xf(xt[i]), { anchor: 'middle', size: 11, nums: true });
    }
    if (ay.labels !== false) for (i = 0; i < yt.length; i++) {
      s += KIT.text(px0 - 8, Y(yt[i]) + 4, yf(yt[i]), { anchor: 'end', size: 11, nums: true });
    }
    if (ax.label) s += KIT.text((px0 + px1) / 2, py1 + 34, ax.label, { anchor: 'middle', size: 11.5 });
    if (ay.label) s += KIT.text(x0 + 13, (py0 + py1) / 2, ay.label, { anchor: 'middle', size: 11.5, rotate: -90 });
    if (o.title) s += KIT.text(px0, py0 - 6, o.title, { size: 12, weight: 650, fill: T.ink });

    var P = { X: X, Y: Y, invX: inv(ax, px0, px1), invY: inv(ay, py1, py0), frame: s, clip: clip, px0: px0, px1: px1, py0: py0, py1: py1, xTicks: xt, yTicks: yt };

    function d(xs, ys, n0, n1) {
      var out = '', pen = false, n = n1 === undefined ? xs.length : n1;
      for (var k = n0 || 0; k < n; k++) {
        var yy = ys[k];
        if (yy !== yy || yy === null) { pen = false; continue; }
        var a = X(xs[k]), b = Y(yy);
        if (b < py0 - 2000) b = py0 - 2000; else if (b > py1 + 2000) b = py1 + 2000;
        out += (pen ? 'L' : 'M') + num(a) + ' ' + num(b);
        pen = true;
      }
      return out;
    }
    P.d = d;
    P.line = function (xs, ys, q) {
      q = q || {};
      return '<g clip-path="url(#' + clip + ')">' + KIT.path(d(xs, ys), { color: q.color || T.car, width: q.width || 2, dash: q.dash, opacity: q.opacity }) + '</g>';
    };
    // Function sampled across the x range.
    P.fn = function (f, q) {
      q = q || {};
      var n = q.n || 240, xs = new Array(n + 1), ys = new Array(n + 1);
      for (var k = 0; k <= n; k++) { var xv = P.invX(px0 + (px1 - px0) * k / n); xs[k] = xv; ys[k] = f(xv); }
      return P.line(xs, ys, q);
    };
    P.area = function (xs, ys, base, q) {
      q = q || {};
      var dd = d(xs, ys);
      if (!dd) return '';
      dd += 'L' + num(X(xs[xs.length - 1])) + ' ' + num(Y(base)) + 'L' + num(X(xs[0])) + ' ' + num(Y(base)) + 'Z';
      return '<g clip-path="url(#' + clip + ')">' + KIT.path(dd, { fill: q.color || T.car, fillOpacity: q.opacity === undefined ? 0.12 : q.opacity }) + '</g>';
    };
    P.vline = function (xv, q) { q = q || {}; var a = X(xv); return KIT.line(a, py0, a, py1, { color: q.color || T.ink3, width: q.width || 1, dash: q.dash, opacity: q.opacity }); };
    P.hline = function (yv, q) { q = q || {}; var b = Y(yv); return KIT.line(px0, b, px1, b, { color: q.color || T.ink3, width: q.width || 1, dash: q.dash, opacity: q.opacity }); };
    P.dot = function (xv, yv, color, r) { return KIT.dot(X(xv), Y(yv), color, r); };
    P.inside = function (x, y) { return x >= px0 && x <= px1 && y >= py0 && y <= py1; };
    return P;
  };

  // Legend row/column. items: [{label, color, type:'line'|'rect'|'dot', dash}]
  KIT.legend = function (x, y, items, o) {
    o = o || {};
    var T = KIT.theme(), size = o.size || 11.5, s = '', cx = x, cy = y;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], kw = it.type === 'rect' || it.type === 'dot' ? 10 : 20;
      if (it.type === 'rect') s += KIT.rect(cx, cy - 9, 10, 10, { r: 2, fill: it.color, fillOpacity: it.fillOpacity });
      else if (it.type === 'dot') s += KIT.circle(cx + 5, cy - 4, 4.5, { fill: it.color });
      else s += KIT.line(cx, cy - 4, cx + 20, cy - 4, { color: it.color, width: it.width || 2.2, dash: it.dash, cap: 'round' });
      s += KIT.text(cx + kw + 6, cy, it.label, { size: size, fill: T.ink2 });
      if (o.dir === 'col') cy += size + 7;
      else cx += kw + 6 + KIT.textW(it.label, size) + 18;
    }
    return s;
  };
  KIT.legendW = function (items, size) {
    var w = 0; size = size || 11.5;
    for (var i = 0; i < items.length; i++) w += ((items[i].type === 'rect' || items[i].type === 'dot') ? 10 : 20) + 6 + KIT.textW(items[i].label, size) + 18;
    return w - 18;
  };

  // Crosshair + readout box for line charts. rows: [{label, value, color, y (data), dash}]
  KIT.crosshair = function (P, xv, rows, head) {
    var T = KIT.theme(), a = P.X(xv), s = KIT.line(a, P.py0, a, P.py1, { color: T.ink3 });
    var size = 11.5, w = KIT.textW(head, size) + 4, i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i].y !== undefined && rows[i].y === rows[i].y) s += KIT.dot(a, Math.max(P.py0, Math.min(P.py1, P.Y(rows[i].y))), rows[i].color, 4);
      w = Math.max(w, 26 + KIT.textW(rows[i].value, size) + 8 + KIT.textW(rows[i].label, size));
    }
    var bw = w + 20, bh = 24 + rows.length * 17;
    var bx = a + 12; if (bx + bw > P.px1) bx = a - 12 - bw; if (bx < P.px0) bx = P.px0;
    var by = P.py0 + 6;
    s += KIT.rect(bx, by, bw, bh, { r: 6, fill: T.surface, stroke: T.axis, opacity: 0.97 });
    s += KIT.text(bx + 10, by + 16, head, { size: size, fill: T.ink2 });
    for (i = 0; i < rows.length; i++) {
      var ry = by + 33 + i * 17;
      s += KIT.line(bx + 10, ry - 4, bx + 22, ry - 4, { color: rows[i].color, width: 2.2, dash: rows[i].dash, cap: 'round' });
      s += KIT.text(bx + 28, ry, rows[i].value, { size: size, fill: T.ink, weight: 650, nums: true });
      s += KIT.text(bx + 28 + KIT.textW(rows[i].value, size) + 8, ry, rows[i].label, { size: size, fill: T.ink2 });
    }
    return s;
  };

  /* ================= heatmaps ================= */

  // 8-bit indexed PNG written by hand (stored deflate blocks, no canvas read-back), as a data URL.
  var CRC = null;
  function crc32(buf, from, to) {
    var c, n, k;
    if (!CRC) { CRC = new Int32Array(256); for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); CRC[n] = c; } }
    c = -1;
    for (n = from; n < to; n++) c = CRC[(c ^ buf[n]) & 0xff] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }
  function base64(u8) {
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', out = [], i, n = u8.length;
    for (i = 0; i + 2 < n; i += 3) { var t = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2]; out.push(A[t >> 18], A[(t >> 12) & 63], A[(t >> 6) & 63], A[t & 63]); }
    if (n - i === 1) { var a = u8[i] << 16; out.push(A[a >> 18], A[(a >> 12) & 63], '=='); }
    else if (n - i === 2) { var b = (u8[i] << 16) | (u8[i + 1] << 8); out.push(A[b >> 18], A[(b >> 12) & 63], A[(b >> 6) & 63], '='); }
    return out.join('');
  }
  // idx: Uint8Array(w·h) of palette indices; pal: Uint8Array(256·3)
  KIT.png8URL = function (w, h, idx, pal) {
    var raw = new Uint8Array((w + 1) * h), y, i, p = 0;
    for (y = 0; y < h; y++) { raw[p++] = 0; for (i = 0; i < w; i++) raw[p++] = idx[y * w + i]; }
    var nBlocks = Math.ceil(raw.length / 65535) || 1, zlen = 2 + raw.length + 5 * nBlocks + 4;
    var total = 8 + (12 + 13) + (12 + pal.length) + (12 + zlen) + 12, out = new Uint8Array(total), o = 0;
    function u32(v) { out[o++] = (v >>> 24) & 255; out[o++] = (v >>> 16) & 255; out[o++] = (v >>> 8) & 255; out[o++] = v & 255; }
    function chunk(type, fill, len) {
      u32(len);
      var start = o;
      for (var k = 0; k < 4; k++) out[o++] = type.charCodeAt(k);
      fill();
      u32(crc32(out, start, o));
    }
    [137, 80, 78, 71, 13, 10, 26, 10].forEach(function (v) { out[o++] = v; });
    chunk('IHDR', function () { u32(w); u32(h); out[o++] = 8; out[o++] = 3; out[o++] = 0; out[o++] = 0; out[o++] = 0; }, 13);
    chunk('PLTE', function () { out.set(pal, o); o += pal.length; }, pal.length);
    chunk('IDAT', function () {
      out[o++] = 0x78; out[o++] = 0x01;
      var a = 1, b = 0, pos = 0, k;
      for (var blk = 0; blk < nBlocks; blk++) {
        var len = Math.min(65535, raw.length - pos);
        out[o++] = blk === nBlocks - 1 ? 1 : 0;
        out[o++] = len & 255; out[o++] = len >>> 8; out[o++] = (~len) & 255; out[o++] = ((~len) >>> 8) & 255;
        for (k = 0; k < len; k++) { var v = raw[pos + k]; out[o++] = v; a = (a + v) % 65521; b = (b + a) % 65521; }
        pos += len;
      }
      u32(((b << 16) | a) >>> 0);
    }, zlen);
    chunk('IEND', function () {}, 0);
    return 'data:image/png;base64,' + base64(out);
  };

  // value(ix, iy) → number in [o.lo, o.hi] (default 0…1); ramp(t) → [r,g,b].
  KIT.heatImage = function (x, y, w, h, nx, ny, value, ramp, o) {
    o = o || {};
    var lo = o.lo === undefined ? 0 : o.lo, hi = o.hi === undefined ? 1 : o.hi, sc = 255 / (hi - lo);
    var pal = new Uint8Array(768), idx = new Uint8Array(nx * ny), k = 0, i;
    for (i = 0; i < 256; i++) { var c = ramp(lo + (hi - lo) * i / 255); pal[i * 3] = Math.round(c[0]); pal[i * 3 + 1] = Math.round(c[1]); pal[i * 3 + 2] = Math.round(c[2]); }
    for (var iy = 0; iy < ny; iy++) {
      for (var ix = 0; ix < nx; ix++) {
        var q = Math.round((value(ix, iy) - lo) * sc);
        idx[k++] = q < 0 ? 0 : (q > 255 ? 255 : q);
      }
    }
    var url = KIT.png8URL(nx, ny, idx, pal);
    return '<image x="' + num(x) + '" y="' + num(y) + '" width="' + num(w) + '" height="' + num(h) + '" preserveAspectRatio="none" href="' + url + '"' + (o.smooth ? '' : ' style="image-rendering: pixelated"') + '/>';
  };

  // Horizontal color scale legend for a ramp.
  KIT.scaleLegend = function (x, y, w, ramp, lo, hi, labels, o) {
    o = o || {};
    var T = KIT.theme(), n = 48, s = '', i;
    for (i = 0; i < n; i++) {
      var c = ramp(lo + (hi - lo) * (i + 0.5) / n);
      s += KIT.rect(x + w * i / n, y, w / n + 0.6, 8, { fill: 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')' });
    }
    s += KIT.rect(x, y, w, 8, { stroke: T.axis, width: 0.75 });
    if (labels) {
      s += KIT.text(x, y + 21, labels[0], { size: 10.5 });
      s += KIT.text(x + w, y + 21, labels[labels.length - 1], { size: 10.5, anchor: 'end' });
      if (labels.length === 3) s += KIT.text(x + w / 2, y + 21, labels[1], { size: 10.5, anchor: 'middle' });
    }
    if (o.title) s += KIT.text(x, y - 6, o.title, { size: 10.5 });
    return s;
  };

  /* ================= DSP helpers used by figures ================= */

  KIT.dsp = {
    // In-place radix-2 FFT; returns magnitudes of the first n/2 bins.
    fftMag: function (re) {
      var n = re.length, im = new Float64Array(n), i, j, k;
      re = Float64Array.from(re);
      for (i = 1, j = 0; i < n; i++) {
        var bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; }
      }
      for (var len = 2; len <= n; len <<= 1) {
        var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
        for (i = 0; i < n; i += len) {
          var cr = 1, ci = 0;
          for (k = 0; k < len / 2; k++) {
            var a = i + k, b = a + len / 2;
            var xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
            re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
            var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
          }
        }
      }
      var out = new Float64Array(n / 2);
      for (i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]) / (n / 2);
      return out;
    },
    hann: function (n) { var w = new Float64Array(n); for (var i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); return w; },
    // Raised-cosine onset/offset ramp value at sample i of N.
    ramp: function (i, N, r) { return i < r ? 0.5 - 0.5 * Math.cos(Math.PI * i / r) : (i > N - r ? 0.5 - 0.5 * Math.cos(Math.PI * (N - i) / r) : 1); }
  };

  /* ================= DOM: stage, controls, mounting ================= */

  KIT.motionOK = function () {
    try { return !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return true; }
  };

  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  KIT.el = el;

  KIT.svgWrap = function (w, h, inner, label, standalone) {
    var T = KIT.theme();
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '"' + (standalone ? ' width="' + w + '" height="' + h + '"' : '') +
      ' font-family="' + FONT.replace(/"/g, "'") + '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true"') + '>' +
      (standalone ? '<rect width="' + w + '" height="' + h + '" fill="' + T.surface + '"/>' : '') + inner + '</svg>';
  };

  KIT._stages = [];

  function Stage(parent, w, h, o) {
    o = o || {};
    this.w = w; this.h = h; this.label = o.label || '';
    this.el = el('div', 'stage' + (o.wide ? ' stage-wide' : ''));
    this.el.style.setProperty('--vbw', w);
    if (o.minWidth) this.el.style.minWidth = o.minWidth + 'px';
    this.baseEl = el('div', 'stage-layer');
    this.dynEl = el('div', 'stage-layer stage-dyn');
    // Screen readers get one stable image node per figure (named by the figure's data-label);
    // the SVGs inside are redrawn freely, often every animation frame, and stay hidden.
    if (this.label) { this.baseEl.setAttribute('role', 'img'); this.baseEl.setAttribute('aria-label', this.label); }
    else this.baseEl.setAttribute('aria-hidden', 'true');
    this.dynEl.setAttribute('aria-hidden', 'true');
    this.el.appendChild(this.baseEl);
    this.el.appendChild(this.dynEl);
    var wrap = el('div', 'stage-scroll');
    wrap.appendChild(this.el);
    parent.appendChild(wrap);
    this.baseStr = ''; this.dynStr = '';
    this.figId = o.figId || '';
    KIT._stages.push(this);
  }
  Stage.prototype.setBase = function (inner) { this.baseStr = inner; this.baseEl.innerHTML = KIT.svgWrap(this.w, this.h, inner, ''); };
  Stage.prototype.setDyn = function (inner) { this.dynStr = inner; this.dynEl.innerHTML = KIT.svgWrap(this.w, this.h, inner, ''); };
  Stage.prototype.toSVG = function () { return KIT.svgWrap(this.w, this.h, this.baseStr + this.dynStr, '', true); };
  // fn({x, y, inside, type}) in viewBox units.
  Stage.prototype.onPointer = function (fn) {
    var self = this;
    function at(ev) {
      var r = self.el.getBoundingClientRect();
      var x = (ev.clientX - r.left) * self.w / (r.width || self.w), y = (ev.clientY - r.top) * self.h / (r.height || self.h);
      return { x: x, y: y, inside: true, type: ev.type, ev: ev };
    }
    this._pointer = fn;
    this.el.addEventListener('pointermove', function (ev) { fn(at(ev)); });
    this.el.addEventListener('pointerdown', function (ev) { fn(at(ev)); });
    this.el.addEventListener('pointerleave', function () { fn({ x: -1, y: -1, inside: false, type: 'pointerleave' }); });
  };
  KIT.Stage = Stage;

  function Controls(parent, figId) {
    this.el = el('div', 'controls');
    this.figId = figId;
    this.items = [];
    parent.appendChild(this.el);
  }
  Controls.prototype.slider = function (o) {
    var id = this.figId + '-' + o.id, wrap = el('label', 'ctl ctl-slider'), self = this;
    wrap.setAttribute('for', id);
    var name = el('span', 'ctl-name', o.label), out = el('span', 'ctl-val');
    var input = el('input');
    input.type = 'range'; input.id = id;
    // Name = the visible label only (the value is spoken through aria-valuetext, so the name stays put).
    name.id = id + '-name';
    input.setAttribute('aria-labelledby', name.id);
    var steps = 1000;
    if (o.log) { input.min = 0; input.max = steps; input.step = 1; }
    else { input.min = o.min; input.max = o.max; input.step = o.step || 'any'; }
    var fmt = o.fmt || String;
    function toRaw(v) { return o.log ? Math.round(steps * Math.log(v / o.min) / Math.log(o.max / o.min)) : v; }
    function fromRaw(r) { return o.log ? o.min * Math.pow(o.max / o.min, r / steps) : +r; }
    // Log sliders run 0…1000 internally; screen readers should hear the same text as the readout.
    function show(v) { var t = fmt(v); out.textContent = t; input.setAttribute('aria-valuetext', t); }
    var h = {
      el: wrap, input: input, value: o.value, kind: 'slider', id: o.id, opts: o,
      set: function (v, silent) { h.value = v; input.value = toRaw(v); show(v); if (!silent && o.on) o.on(v); }
    };
    input.value = toRaw(o.value);
    show(o.value);
    input.addEventListener('input', function () { h.value = fromRaw(input.value); show(h.value); if (o.on) o.on(h.value); });
    var top = el('span', 'ctl-top');
    top.appendChild(name); top.appendChild(out);
    wrap.appendChild(top); wrap.appendChild(input);
    this.el.appendChild(wrap);
    this.items.push(h);
    return h;
  };
  Controls.prototype.seg = function (o) {
    var wrap = el('div', 'ctl ctl-seg'), self = this, buttons = [];
    if (o.label) wrap.appendChild(el('span', 'ctl-name', o.label));
    var row = el('div', 'seg');
    row.setAttribute('role', 'group');
    if (o.label) row.setAttribute('aria-label', o.label);
    var h = {
      el: wrap, value: o.value, kind: 'seg', id: o.id, opts: o,
      set: function (v, silent) {
        h.value = v;
        for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(o.options[i][0] === v));
        if (!silent && o.on) o.on(v);
      }
    };
    o.options.forEach(function (op, i) {
      var b = el('button', 'seg-btn', op[1]);
      b.type = 'button'; b.id = self.figId + '-' + o.id + '-' + i;
      b.setAttribute('aria-pressed', String(op[0] === o.value));
      b.addEventListener('click', function () { h.set(op[0]); });
      buttons.push(b); row.appendChild(b);
    });
    h.buttons = buttons;
    wrap.appendChild(row);
    this.el.appendChild(wrap);
    this.items.push(h);
    return h;
  };
  Controls.prototype.check = function (o) {
    var id = this.figId + '-' + o.id, wrap = el('label', 'ctl ctl-check');
    wrap.setAttribute('for', id);
    var input = el('input');
    input.type = 'checkbox'; input.id = id; input.checked = !!o.value;
    var h = {
      el: wrap, input: input, value: !!o.value, kind: 'check', id: o.id, opts: o,
      set: function (v, silent) { h.value = !!v; input.checked = !!v; if (!silent && o.on) o.on(h.value); }
    };
    input.addEventListener('change', function () { h.value = !!input.checked; if (o.on) o.on(h.value); });
    wrap.appendChild(input);
    wrap.appendChild(el('span', 'ctl-name', o.label));
    this.el.appendChild(wrap);
    this.items.push(h);
    return h;
  };
  Controls.prototype.button = function (o) {
    var b = el('button', 'btn' + (o.kind ? ' btn-' + o.kind : ''), o.label);
    b.type = 'button'; b.id = this.figId + '-' + o.id;
    var h = { el: b, kind: 'button', id: o.id, opts: o, setLabel: function (t) { b.textContent = t; }, click: function () { if (o.on) o.on(); } };
    b.addEventListener('click', function () { if (o.on) o.on(); });
    this.el.appendChild(b);
    this.items.push(h);
    return h;
  };
  Controls.prototype.gap = function () { this.el.appendChild(el('span', 'ctl-gap')); };
  // Pause/resume button for a figure's animation loop. getLoop() is read lazily (the loop is created after the controls).
  Controls.prototype.play = function (getLoop) {
    var h = this.button({ id: 'play', label: KIT.motionOK() ? '일시정지' : '재생', on: function () { var L = getLoop(); if (L) h.setLabel(L.toggle() ? '일시정지' : '재생'); } });
    return h;
  };
  KIT.Controls = Controls;

  /* ---- screen-reader announcements ---- */

  // One polite live region for the page; created at boot so it exists before anything is said.
  var liveEl = null, liveTimer = 0;
  function liveRegion() {
    if (!liveEl && doc.body) {
      liveEl = el('div', 'sr-only');
      liveEl.setAttribute('aria-live', 'polite');
      liveEl.setAttribute('aria-atomic', 'true');
      doc.body.appendChild(liveEl);
    }
    return liveEl;
  }
  KIT.announce = function (text) {
    var r = liveRegion();
    if (!r || !text) return;
    r.textContent = '';
    root.clearTimeout(liveTimer);
    liveTimer = root.setTimeout(function () { r.textContent = text; }, 60);
  };

  // After the reader changes a figure's control, say the figure's note (and its screen-reader
  // twin) once the words have stopped changing: not on every slider step or animation frame,
  // and never for changes the reader did not cause.
  function watchNotes(api) {
    var host = api.host, armed = false, base = '', seen = '', last = 0, first = 0, timer = 0;
    function nodes() { return host.querySelectorAll('.fig-note, .fig-sr'); }
    if (!nodes().length || !root.MutationObserver) return;
    function words() {
      var out = [];
      Array.prototype.forEach.call(nodes(), function (nd) { var t = nd.textContent.replace(/\s+/g, ' ').trim(); if (t) out.push(t); });
      return out.join(' ');
    }
    function speak() {
      timer = 0;
      if (!armed) return;
      armed = false;
      var t = words();
      if (t && t !== base) KIT.announce(t);
    }
    function arm(ev) {
      if (!ev.target || !ev.target.closest || !ev.target.closest('.controls')) return;
      var now = Date.now();
      if (!armed || now - last > 8000) { base = seen = words(); first = 0; }
      armed = true; last = now;
    }
    host.addEventListener('input', arm, true);
    host.addEventListener('change', arm, true);
    host.addEventListener('click', arm, true);
    var mo = new root.MutationObserver(function () {
      if (!armed) return;
      var now = Date.now();
      if (now - last > 8000) { armed = false; return; }
      var t = words();
      if (t === seen) return;        // same words written again (animation frames do this)
      seen = t; last = now;
      root.clearTimeout(timer);
      if (/계산 중/.test(t)) { first = 0; return; }   // still computing: wait for the result
      if (!first) first = now;
      timer = root.setTimeout(speak, now - first > 2500 ? 0 : 900);
    });
    Array.prototype.forEach.call(nodes(), function (nd) { mo.observe(nd, { childList: true, characterData: true, subtree: true }); });
  }

  /* ---- figure registry ---- */

  KIT.figs = {};
  KIT.mounted = {};
  KIT._loops = [];
  KIT._controls = [];
  KIT._vis = {};
  KIT.fig = function (id, fn) { KIT.figs[id] = fn; };

  KIT.mount = function (host) {
    var id = host.getAttribute('data-fig');
    if (!id || KIT.mounted[id]) return;
    var fn = KIT.figs[id];
    if (!fn) return;
    var api = {
      id: id, host: host, redraw: null, visible: KIT._vis[id] !== false, loops: [],
      controls: function () { var c = new Controls(host, id); KIT._controls.push(c); return c; },
      stage: function (w, h, o) { o = o || {}; o.figId = id; if (!o.label) o.label = host.getAttribute('data-label') || ''; return new Stage(host, w, h, o); },
      note: function (cls) { var n = el('p', 'fig-note' + (cls ? ' ' + cls : '')); host.appendChild(n); return n; },
      // Screen-reader-only twin of numbers that the figure shows only inside the SVG.
      srNote: function () { var n = el('p', 'fig-sr sr-only'); host.appendChild(n); return n; },
      div: function (cls) { var n = el('div', cls); host.appendChild(n); return n; },
      // fn(dt, t): called every animation frame while the figure is on screen and playing.
      loop: function (fn2, o) {
        o = o || {};
        var L = { fn: fn2, playing: o.autoplay === false ? false : KIT.motionOK(), t: 0, last: 0, api: api, raf: 0 };
        function frame(now) {
          L.raf = 0;
          if (!L.playing || !api.visible) return;
          var dt = L.last ? Math.min(0.05, (now - L.last) / 1000) : 0.016;
          L.last = now; L.t += dt;
          try { fn2(dt, L.t); } catch (e) { L.playing = false; if (root.console) root.console.error(e); return; }
          L.raf = root.requestAnimationFrame(frame);
        }
        L.kick = function () { if (L.playing && api.visible && !L.raf) { L.last = 0; L.raf = root.requestAnimationFrame(frame); } };
        L.start = function () { L.playing = true; L.kick(); };
        L.stop = function () { L.playing = false; };
        L.toggle = function () { if (L.playing) L.stop(); else L.start(); return L.playing; };
        L.step = function (dt) { L.t += dt; fn2(dt, L.t); };
        api.loops.push(L); KIT._loops.push(L);
        L.kick();
        return L;
      },
      // Table-view twin for a chart: fn() → {head:[…], rows:[[…]…]}
      table: function (ctl, fn2) {
        var box = el('div', 'fig-table'); box.hidden = true; box.id = id + '-tableview';
        host.appendChild(box);
        function fill() {
          var t = fn2(), tb = el('table'), tr = el('tr'), i, j;
          for (i = 0; i < t.head.length; i++) tr.appendChild(el('th', '', t.head[i]));
          var th = el('thead'); th.appendChild(tr); tb.appendChild(th);
          var body = el('tbody');
          for (j = 0; j < t.rows.length; j++) { tr = el('tr'); for (i = 0; i < t.rows[j].length; i++) tr.appendChild(el('td', '', t.rows[j][i])); body.appendChild(tr); }
          tb.appendChild(body);
          while (box.firstChild) box.removeChild(box.firstChild);
          box.appendChild(tb);
        }
        var h = ctl.button({ id: 'table', label: '표로 보기', kind: 'ghost', on: function () { box.hidden = !box.hidden; h.setLabel(box.hidden ? '표로 보기' : '표 닫기'); h.el.setAttribute('aria-expanded', String(!box.hidden)); if (!box.hidden) fill(); } });
        h.el.setAttribute('aria-expanded', 'false');
        h.el.setAttribute('aria-controls', box.id);
        return { refresh: function () { if (!box.hidden) fill(); }, fill: fill, box: box };
      }
    };
    // The stand-in image name set at boot (see below) gives way to the figure's own image and controls.
    if (host.getAttribute('role') === 'img') { host.removeAttribute('role'); host.removeAttribute('aria-label'); }
    host.classList.add('fig-on');
    try {
      fn(api);
      KIT.mounted[id] = api;
      try { watchNotes(api); } catch (e2) { if (root.console) root.console.error(e2); }
    } catch (e) {
      var msg = el('p', 'fig-error', '이 그림을 그리는 중 오류가 났습니다: ' + (e && e.message ? e.message : e));
      host.appendChild(msg);
      if (root.console) root.console.error('figure ' + id, e);
      KIT.mounted[id] = api;
      api.error = e;
    }
    return api;
  };

  // Run a long computation in slices so the page stays responsive.
  KIT.later = function (fn) { root.setTimeout(fn, 0); };

  KIT.redrawAll = function () {
    for (var id in KIT.mounted) {
      var a = KIT.mounted[id];
      if (a && a.redraw) { try { a.redraw(); } catch (e) { if (root.console) root.console.error(e); } }
    }
  };

  KIT.boot = function () {
    liveRegion();
    var mq = root.matchMedia ? root.matchMedia('(prefers-color-scheme: dark)') : null;
    KIT.setMode(mq && mq.matches ? 'dark' : 'light');
    if (mq) {
      var onChange = function (e) { KIT.setMode(e.matches ? 'dark' : 'light'); KIT.redrawAll(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    }
    var hosts = Array.prototype.slice.call(doc.querySelectorAll('[data-fig]'));
    // Until a figure is drawn (they mount lazily near the viewport), screen readers still get its description.
    hosts.forEach(function (h) {
      var lab = h.getAttribute('data-label');
      if (lab && !KIT.mounted[h.getAttribute('data-fig')]) { h.setAttribute('role', 'img'); h.setAttribute('aria-label', lab); }
    });
    if (root.IntersectionObserver) {
      var near = new root.IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { KIT.mount(en.target); near.unobserve(en.target); } });
      }, { rootMargin: '700px 0px' });
      var vis = new root.IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var fid = en.target.getAttribute('data-fig'), a = KIT.mounted[fid];
          KIT._vis[fid] = en.isIntersecting;
          if (!a) return;
          a.visible = en.isIntersecting;
          if (a.visible) a.loops.forEach(function (L) { L.kick(); });
        });
      }, { rootMargin: '80px 0px' });
      hosts.forEach(function (h) { near.observe(h); vis.observe(h); });
    } else {
      hosts.forEach(function (h, i) { root.setTimeout(function () { KIT.mount(h); }, 60 * i); });
    }
    doc.addEventListener('visibilitychange', function () {
      if (!doc.hidden) KIT._loops.forEach(function (L) { L.kick(); });
    });
  };

  root.KIT = KIT;
}(typeof self !== 'undefined' ? self : this));
