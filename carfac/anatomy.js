/* anatomy.js — schematic drawings of the real ear, reused by every "where in the cochlea is this?" panel.
 * Each function returns { svg, pt } where pt holds anchor points (in stage coordinates) for labels.
 * Structures are colored by the model part they correspond to:
 *   basilar membrane + fluid wave → CAR (blue) · outer hair cells → DOHC (orange)
 *   inner hair cells + afferent nerve → DIHC (aqua) · efferent loop → AGC (graphite)
 */
(function (root) {
  'use strict';
  var K = root.KIT, LAB = root.LAB;
  var A = {};

  // Local frame: local units → stage units.
  function frame(ox, oy, sc) {
    var F = {
      s: sc,
      x: function (v) { return ox + v * sc; },
      y: function (v) { return oy + v * sc; },
      // transform every "x y" pair in a path string (M/L/Q/C/T/S commands only)
      d: function (str) {
        return str.replace(/(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/g, function (m, a, b) { return K.num(ox + (+a) * sc) + ' ' + K.num(oy + (+b) * sc); });
      },
      pt: function (x, y) { return [ox + x * sc, oy + y * sc]; }
    };
    return F;
  }
  A.frame = frame;

  // Style for a structure: on = highlighted in its part color, otherwise a quiet neutral.
  function look(T, hl, key, part) {
    var on = !hl || hl.all || hl[key];
    return { on: on, color: on ? T[part] : T.ink3, fill: on ? T[part] : T.ink3, fo: on ? 0.22 : 0.08, op: on ? 1 : 0.55, w: on ? 2 : 1.2 };
  }

  // Label with a leader line; the leader meets whichever end of the label is nearer the target.
  A.callout = function (tx, ty, lx, ly, text, o) {
    o = o || {};
    var T = K.theme(), size = o.size || 11, anchor = o.anchor || (lx < tx ? 'end' : 'start');
    var w = K.textW(text, size) * (o.weight ? 1.06 : 1), x0 = anchor === 'end' ? lx - w : (anchor === 'middle' ? lx - w / 2 : lx), x1 = x0 + w;
    var ax = tx < (x0 + x1) / 2 ? x0 - 4 : x1 + 4, ay = ly - size * 0.34;
    if (tx > x0 && tx < x1) { ax = Math.max(x0 + 6, Math.min(x1 - 6, tx)); ay = ty < ly ? ly - size - 1 : ly + 4; }
    var s = K.line(tx, ty, ax, ay, { color: o.color || T.ink2, width: 1 });
    s += K.circle(tx, ty, 2.2, { fill: o.color || T.ink2 });
    s += K.label(lx, ly, text, { size: size, anchor: anchor, weight: o.weight || 400, fill: o.fill || T.ink });
    if (o.sub) s += K.label(lx, ly + 14, o.sub, { size: 10, anchor: anchor, fill: T.ink2 });
    return s;
  };

  // Points along a cubic Bézier, for smooth arrows.
  A.curve = function (p0, p1, p2, p3, n) {
    var out = [];
    n = n || 18;
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
    }
    return out;
  };

  /* ---------- Greenwood place map for the human cochlea (35 mm) ---------- */
  A.LEN = 35;
  A.mmFromApex = function (f) { return 35 / 2.1 * Math.log10(f / 165.4 + 0.88); };
  A.mmFromBase = function (f) { return 35 - A.mmFromApex(f); };

  /* ---------- organ of Corti, close-up (local box about 400 × 250) ---------- */
  A.corti = function (ox, oy, sc, hl, o) {
    o = o || {};
    var T = K.theme(), F = frame(ox, oy, sc), s = '';
    var bm = look(T, hl, 'bm', 'car'), ohc = look(T, hl, 'ohc', 'ohc'), ihc = look(T, hl, 'ihc', 'ihc'), aff = look(T, hl, 'aff', 'ihc'), eff = look(T, hl, 'eff', 'agc'), tm = look(T, hl, 'tm', 'ink2');
    var soft = T.ink3, k;
    // bony spiral lamina and limbus (left, toward the modiolus)
    s += K.path(F.d('M 0 196 L 74 200 L 74 222 L 0 236 Z'), { fill: T.surface2, stroke: T.axis, width: 1.2 });
    s += K.path(F.d('M 0 98 L 44 84 Q 76 90 86 118 L 96 150 L 90 204 L 0 196 Z'), { fill: T.surface2, stroke: T.axis, width: 1.2 });
    // spiral ligament at the outer wall
    s += K.path(F.d('M 384 150 L 400 150 L 400 236 L 384 216 Z'), { fill: T.surface2, stroke: T.axis, width: 1.2 });
    // basilar membrane
    s += K.path(F.d('M 72 204 Q 220 214 384 200 L 384 212 Q 220 226 72 216 Z'), { fill: bm.fill, fillOpacity: bm.on ? 0.55 : 0.2, stroke: bm.color, width: bm.w, opacity: bm.op });
    // supporting cells: inner group around the inner hair cell, outer mound (Hensen's cells)
    s += K.path(F.d('M 90 204 L 96 150 Q 106 124 124 117 L 152 117 L 160 205 Z'), { fill: T.surface2, fillOpacity: 0.75, stroke: T.axis, width: 1 });
    s += K.path(F.d('M 302 117 Q 340 122 358 164 L 376 202 L 304 207 Z'), { fill: T.surface2, fillOpacity: 0.75, stroke: T.axis, width: 1 });
    // pillar cells framing the tunnel of Corti, and the reticular lamina across the cell tops
    s += K.path(F.d('M 160 205 L 180 118'), { stroke: T.ink3, width: 3.2 }) + K.path(F.d('M 214 207 L 186 118'), { stroke: T.ink3, width: 3.2 });
    s += K.path(F.d('M 112 117 L 308 117'), { stroke: soft, width: 2.4 });
    // Deiters' cells cupping the outer hair cells
    [228, 258, 288].forEach(function (cx) { s += K.path(F.d('M ' + (cx - 11) + ' 177 Q ' + cx + ' 191 ' + (cx + 11) + ' 177 L ' + (cx + 7) + ' 206 L ' + (cx - 7) + ' 206 Z'), { fill: T.surface2, fillOpacity: 0.75, stroke: T.axis, width: 0.9 }); });
    // tectorial membrane
    s += K.path(F.d('M 40 62 Q 80 62 126 78 L 316 88 Q 330 96 314 104 L 128 100 Q 84 98 52 84 Z'), { fill: tm.on && hl && hl.tm ? T.ink2 : soft, fillOpacity: 0.22, stroke: tm.on && hl && hl.tm ? T.ink2 : soft, width: 1.2 });
    // inner hair cell (one row) with its hair bundle
    s += K.path(F.d('M 122 118 L 144 118 Q 156 152 142 180 Q 133 190 124 180 Q 110 152 122 118 Z'), { fill: ihc.fill, fillOpacity: ihc.on ? 0.3 : 0.1, stroke: ihc.color, width: ihc.w, opacity: ihc.op });
    for (k = 0; k < 3; k++) s += K.line(F.x(127 + k * 6), F.y(118), F.x(130 + k * 7), F.y(104 - k * 2), { color: ihc.color, width: 1.6, opacity: ihc.op });
    // outer hair cells (three rows) with bundles touching the tectorial membrane
    [228, 258, 288].forEach(function (cx) {
      s += K.rect(F.x(cx - 9), F.y(118), 18 * sc, 58 * sc, { r: 7 * sc, fill: ohc.fill, fillOpacity: ohc.on ? 0.3 : 0.1, stroke: ohc.color, width: ohc.w, opacity: ohc.op });
      for (k = -1; k <= 1; k++) s += K.line(F.x(cx + k * 5), F.y(118), F.x(cx + k * 6 + 2), F.y(103), { color: ohc.color, width: 1.6, opacity: ohc.op });
    });
    // afferent fibres: inner hair cell → spiral ganglion (leaves to the left)
    s += K.path(F.d('M 128 184 Q 110 204 74 210 L 0 216'), { stroke: aff.color, width: aff.on ? 2 : 1.2, opacity: aff.op });
    s += K.path(F.d('M 138 184 Q 118 208 74 214 L 0 222'), { stroke: aff.color, width: aff.on ? 2 : 1.2, opacity: aff.op });
    s += K.circle(F.x(128), F.y(184), 2.6, { fill: aff.color, opacity: aff.op }) + K.circle(F.x(138), F.y(184), 2.6, { fill: aff.color, opacity: aff.op });
    // efferent fibres: from the brainstem, across the tunnel, to the bases of the outer hair cells
    s += K.path(F.d('M 0 230 L 74 219 Q 150 196 200 190 Q 216 186 228 180'), { stroke: eff.color, width: eff.on ? 2 : 1.2, opacity: eff.op, dash: eff.on ? null : '3 2' });
    s += K.path(F.d('M 200 190 Q 240 196 258 180'), { stroke: eff.color, width: eff.on ? 2 : 1.2, opacity: eff.op, dash: eff.on ? null : '3 2' });
    s += K.path(F.d('M 200 190 Q 260 204 288 180'), { stroke: eff.color, width: eff.on ? 2 : 1.2, opacity: eff.op, dash: eff.on ? null : '3 2' });
    [228, 258, 288].forEach(function (cx) { s += K.circle(F.x(cx), F.y(179), 3, { fill: eff.color, opacity: eff.op }); });
    return {
      svg: s, F: F,
      pt: { bm: F.pt(330, 208), ihc: F.pt(133, 150), ohc: F.pt(258, 148), ohc1: F.pt(228, 148), ohc3: F.pt(288, 148), tm: F.pt(240, 92), tunnel: F.pt(184, 170), aff: F.pt(40, 213), eff: F.pt(40, 225), effEnd: F.pt(258, 180), bundleO: F.pt(260, 108), bundleI: F.pt(134, 108), lamina: F.pt(30, 208), rl: F.pt(304, 116), deiters: F.pt(288, 194) }
    };
  };

  /* ---------- one hair cell, enlarged (local box about 150 × 250) ---------- */
  A.hairCell = function (ox, oy, sc, kind, hl) {
    var T = K.theme(), F = frame(ox, oy, sc), s = '', c = kind === 'ohc' ? T.ohc : T.ihc, k;
    function z(key) { return !hl || hl.all || hl[key]; }
    // tectorial membrane above
    s += K.path(F.d('M 0 14 Q 70 4 150 12 L 150 30 Q 70 24 0 34 Z'), { fill: T.ink3, fillOpacity: 0.2, stroke: T.ink3, width: 1 });
    // cell body
    if (kind === 'ohc') s += K.rect(F.x(40), F.y(72), 70 * sc, 130 * sc, { r: 26 * sc, fill: c, fillOpacity: z('body') ? 0.26 : 0.08, stroke: c, width: z('body') ? 2.2 : 1.2, opacity: z('body') ? 1 : 0.5 });
    else s += K.path(F.d('M 48 72 L 102 72 Q 128 140 104 190 Q 75 214 46 190 Q 22 140 48 72 Z'), { fill: c, fillOpacity: z('body') ? 0.26 : 0.08, stroke: c, width: z('body') ? 2.2 : 1.2, opacity: z('body') ? 1 : 0.5 });
    // cuticular plate / reticular lamina
    s += K.line(F.x(18), F.y(72), F.x(132), F.y(72), { color: T.ink3, width: 2.4 });
    // stereocilia: short → tall, joined by tip links
    var hs = [26, 36, 46], xs = [56, 72, 88];
    for (k = 0; k < 3; k++) {
      s += K.line(F.x(xs[k]), F.y(72), F.x(xs[k] + 8), F.y(72 - hs[k]), { color: c, width: z('bundle') ? 4 : 2.4, opacity: z('bundle') ? 1 : 0.45, cap: 'round' });
      if (k < 2) s += K.line(F.x(xs[k] + 8), F.y(72 - hs[k]), F.x(xs[k + 1] + 5.6), F.y(72 - hs[k + 1] * 0.7), { color: T.ink, width: 1, opacity: z('bundle') ? 0.9 : 0.35 });
    }
    // synapses at the base
    if (kind === 'ohc') {
      s += K.path(F.d('M 75 250 Q 70 226 75 206'), { stroke: T.agc, width: z('syn') ? 2.4 : 1.4, opacity: z('syn') ? 1 : 0.5 });
      s += K.path(F.d('M 58 206 Q 75 222 92 206 Z'), { fill: T.agc, fillOpacity: z('syn') ? 0.8 : 0.3, stroke: T.agc, width: 1.2 });
    } else {
      [58, 76, 94].forEach(function (x, i) {
        s += K.path(F.d('M ' + x + ' 250 Q ' + (x - 4 + i * 4) + ' 226 ' + (56 + i * 19) + ' 207'), { stroke: T.ihc, width: z('syn') ? 2.2 : 1.3, opacity: z('syn') ? 1 : 0.5 });
        s += K.circle(F.x(56 + i * 19), F.y(203), 4.2 * sc, { fill: T.ihc, fillOpacity: z('syn') ? 0.9 : 0.35 });
      });
    }
    return { svg: s, F: F, pt: { bundle: F.pt(96, 38), tip: F.pt(86, 34), body: F.pt(kind === 'ohc' ? 110 : 116, 136), syn: F.pt(kind === 'ohc' ? 92 : 100, 212), tm: F.pt(120, 20), fibre: F.pt(76, 246), top: F.pt(132, 72) } };
  };

  /* ---------- the cochlea unrolled, side view (local box 400 × 150); base at the left ---------- */
  // o.wave: {peakMm, amp} draws a traveling wave; o.taps: draw CARFAC tap ticks; o.marks: [{mm, color, label}]
  A.uncoiled = function (ox, oy, sc, hl, o) {
    o = o || {};
    var T = K.theme(), F = frame(ox, oy, sc), s = '', k;
    var bm = look(T, hl, 'bm', 'car');
    var x0 = 34, x1 = 386;                               // partition from base to helicotrema
    function X(mm) { return x0 + (x1 - x0) * mm / 35; }
    function mid(mm) { return 75; }
    function half(mm) { return 50 - 20 * mm / 35; }      // scalae taper toward the apex
    // bony shell
    s += K.path(F.d('M 22 22 L 380 44 Q 402 58 402 75 Q 402 92 380 106 L 22 128 Z'), { fill: T.car, fillOpacity: hl && !hl.fluid && !hl.all ? 0.03 : 0.07, stroke: T.axis, width: 1.4 });
    // windows at the base: oval (stapes) on scala vestibuli, round on scala tympani
    s += K.rect(F.x(14), F.y(34), 10 * sc, 30 * sc, { r: 3, fill: T.surface, stroke: T.ink2, width: 1.4 });
    s += K.path(F.d('M 0 49 L 14 49'), { stroke: T.ink2, width: 3 });
    s += K.rect(F.x(16), F.y(90), 7 * sc, 26 * sc, { r: 3, fill: T.surface, stroke: T.ink2, width: 1.2 });
    // the partition: basilar membrane, narrow and stiff at the base → wide and floppy at the apex (drawn as growing thickness)
    var top = [], bot = [], n = 320, phase = (o.wave && o.wave.phase) || 0;
    for (k = 0; k <= n; k++) {
      var mm = 35 * k / n, y = 75, th = 1.2 + 3.2 * mm / 35;
      if (o.wave) {
        var d = mm - o.wave.peakMm, env = d < 0 ? Math.exp(d / 4.2) : Math.exp(-Math.pow(d / 1.25, 2));
        phase -= (35 / n) * (0.55 + 4.6 * Math.exp(Math.min(0, d) / 3.2));      // wavelength shortens toward the peak
        y += (o.wave.amp || 16) * env * Math.sin(phase);
      }
      top.push([X(mm), y - th]); bot.push([X(mm), y + th]);
    }
    var dp = '';
    for (k = 0; k <= n; k++) dp += (k ? 'L' : 'M') + K.num(F.x(top[k][0])) + ' ' + K.num(F.y(top[k][1]));
    for (k = n; k >= 0; k--) dp += 'L' + K.num(F.x(bot[k][0])) + ' ' + K.num(F.y(bot[k][1]));
    s += K.path(dp + 'Z', { fill: bm.fill, fillOpacity: bm.on ? 0.75 : 0.3, stroke: bm.color, width: 1, opacity: bm.op });
    if (o.taps) {
      for (k = 0; k < LAB.n; k++) {
        var tm = A.mmFromBase(LAB.cf[k]);
        s += K.line(F.x(X(tm)), F.y(75 + 7), F.x(X(tm)), F.y(75 + 13), { color: T.car, width: 1, opacity: 0.8 });
      }
    }
    (o.marks || []).forEach(function (m) {
      s += K.line(F.x(X(m.mm)), F.y(75 - (m.len || 26)), F.x(X(m.mm)), F.y(75 + (m.len || 26)), { color: m.color || T.ink, width: 1.4, dash: m.dash });
    });
    return { svg: s, F: F, X: function (mm) { return F.x(X(mm)); }, yMid: F.y(75), pt: { oval: F.pt(8, 49), round: F.pt(19, 104), heli: F.pt(394, 75), sv: F.pt(190, 46), st: F.pt(190, 104), base: F.pt(34, 75), apex: F.pt(386, 75) } };
  };

  /* ---------- the coiled cochlea (2¾ turns), base on the outside ---------- */
  // o.values: per-channel 0…1 activity for the 71 CARFAC taps; o.dots: draw the taps; o.octaves: frequency labels
  A.spiral = function (cx, cy, R, hl, o) {
    o = o || {};
    var T = K.theme(), s = '', N = 240, turns = 2.75, k;
    var bm = look(T, hl, 'bm', 'car');
    var pts = [], len = [0];
    for (k = 0; k <= N; k++) {
      var u = k / N, ang = Math.PI * 1.08 + u * turns * 2 * Math.PI, r = R * (1 - 0.78 * u);
      pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      if (k) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    }
    var total = len[N];
    function at(mm) {                                    // point and outward normal at a distance from the base
      var target = Math.max(0, Math.min(1, mm / 35)) * total, i = 1;
      while (i < N && len[i] < target) i++;
      var f = (target - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
      var x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f;
      var dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dy) || 1;
      var nx = dy / l, ny = -dx / l;
      if ((x - cx) * nx + (y - cy) * ny < 0) { nx = -nx; ny = -ny; }
      return [x, y, nx, ny];
    }
    // the duct: a tube that narrows toward the apex
    var outer = '', inner = '';
    function halfW(u) { return R * (0.082 - 0.036 * u); }
    for (k = 0; k <= N; k += 2) {
      var p = at(35 * k / N), w = halfW(k / N);
      outer += (k ? 'L' : 'M') + K.num(p[0] + p[2] * w) + ' ' + K.num(p[1] + p[3] * w);
      inner = 'L' + K.num(p[0] - p[2] * w) + ' ' + K.num(p[1] - p[3] * w) + inner;
    }
    s += K.path(outer + inner + 'Z', { fill: T.car, fillOpacity: 0.07, stroke: T.axis, width: 1.3 });
    // basilar membrane: thin at the base, wider toward the apex
    var SEG = 12;
    for (k = 0; k < SEG; k++) {
      var dd = '';
      for (var j = 0; j <= 10; j++) { var a = at(35 * (k + j / 10) / SEG); dd += (j ? 'L' : 'M') + K.num(a[0]) + ' ' + K.num(a[1]); }
      s += K.path(dd, { color: bm.color, width: 1.1 + 2.4 * k / SEG, opacity: bm.op });
    }
    // CARFAC taps
    function dots(values) {
      var out = '';
      for (var c = 0; c < LAB.n; c++) {
        var q = at(A.mmFromBase(LAB.cf[c]));
        if (!values) out += K.circle(q[0], q[1], 1.7, { fill: T.surface, stroke: T.car, width: 0.9 });
        else { var v = values[c]; if (v > 0.03) out += K.circle(q[0], q[1], 1.4 + 6 * v, { fill: T.car, fillOpacity: 0.3 + 0.7 * v, stroke: T.surface, width: 0.8 }); }
      }
      return out;
    }
    if (o.dots !== false) s += dots(o.values || null);
    if (o.octaves) {
      o.octaves.forEach(function (f) {
        var u2 = A.mmFromBase(f) / 35, q2 = at(A.mmFromBase(f)), w2 = halfW(u2), out2 = u2 < 0.36 ? 1 : -1;
        s += K.line(q2[0] + out2 * q2[2] * w2, q2[1] + out2 * q2[3] * w2, q2[0] + out2 * q2[2] * (w2 + 5), q2[1] + out2 * q2[3] * (w2 + 5), { color: T.ink3 });
        s += K.label(q2[0] + out2 * q2[2] * (w2 + 14), q2[1] + out2 * q2[3] * (w2 + 14) + 3.5, K.fmt.hz(f), { size: 9.5, anchor: 'middle', fill: T.ink2, nums: true });
      });
    }
    return { svg: s, at: at, dots: dots, halfW: halfW, pt: { base: at(0), apex: at(35), center: [cx, cy] } };
  };

  /* ---------- outer and middle ear leading into the cochlea (schematic) ---------- */
  // Draws the ear canal, eardrum and the three ossicles ending at point (sx, sy) where the stapes meets the oval window.
  A.middleEar = function (sx, sy, sc) {
    var T = K.theme(), F = frame(sx, sy, sc), s = '';
    s += K.path(F.d('M -150 -16 L -70 -12 L -70 12 L -150 16'), { stroke: T.axis, width: 1.4 });          // ear canal
    s += K.path(F.d('M -70 -22 Q -62 0 -70 22'), { stroke: T.ink2, width: 2.4 });                            // eardrum
    s += K.path(F.d('M -66 0 L -46 -14 L -40 -4'), { stroke: T.ink2, width: 3 });                             // malleus
    s += K.path(F.d('M -40 -4 L -24 -12 L -18 2'), { stroke: T.ink2, width: 3 });                             // incus
    s += K.path(F.d('M -18 2 L -4 -6 M -18 2 L -4 8 M -4 -8 L -4 10'), { stroke: T.ink2, width: 2.6 });       // stapes
    return { svg: s, F: F, pt: { canal: F.pt(-140, 0), drum: F.pt(-70, 0), ossicles: F.pt(-32, -14), stapes: F.pt(-4, 0) } };
  };

  /* ---------- both ears and the brainstem loop (local box 420 × 300) ---------- */
  // o.up: also draw the ascending path to midbrain, thalamus and cortex
  A.brainstem = function (ox, oy, sc, hl, o) {
    o = o || {};
    var T = K.theme(), F = frame(ox, oy, sc), s = '';
    var aff = look(T, hl, 'aff', 'ihc'), eff = look(T, hl, 'eff', 'agc'), effX = look(T, hl, 'effx', 'agc');
    function node(x, y, w, h, on) { return K.rect(F.x(x - w / 2), F.y(y - h / 2), w * sc, h * sc, { r: 12 * sc, fill: on ? T.ink2 : T.ink3, fillOpacity: on ? 0.16 : 0.08, stroke: on ? T.ink2 : T.axis, width: 1.3 }); }
    function cochlea(x, y, flip) {
      var d = '', k;
      for (k = 0; k <= 40; k++) { var u = k / 40, a = Math.PI * (flip ? 0.1 : 0.9) + (flip ? -1 : 1) * u * 2.4 * 2 * Math.PI, r = 24 * (1 - 0.75 * u); d += (k ? 'L' : 'M') + K.num(F.x(x + r * Math.cos(a))) + ' ' + K.num(F.y(y + r * Math.sin(a))); }
      return K.path(d, { stroke: T.car, width: 3.2, opacity: 0.9 });
    }
    s += K.line(F.x(210), F.y(o.up ? 6 : 60), F.x(210), F.y(292), { color: T.grid, width: 1.2, dash: '4 4' });
    s += cochlea(46, 240, false) + cochlea(374, 240, true);
    s += node(112, 176, 66, 34, true) + node(308, 176, 66, 34, true);        // cochlear nuclei
    s += node(162, 108, 66, 34, true) + node(258, 108, 66, 34, true);        // superior olivary complexes (MOC neurons)
    // afferent: cochlea → same-side cochlear nucleus → opposite olive
    s += K.arrow([F.pt(62, 222), F.pt(92, 194)], { color: aff.color, width: aff.w, opacity: aff.op });
    s += K.arrow([F.pt(358, 222), F.pt(328, 194)], { color: aff.color, width: aff.w, opacity: aff.op });
    s += K.arrow([F.pt(138, 162), F.pt(236, 122)], { color: aff.color, width: aff.w, opacity: aff.op });
    s += K.arrow([F.pt(282, 162), F.pt(184, 122)], { color: aff.color, width: aff.w, opacity: aff.op });
    // efferent to the LEFT cochlea: crossed bundle from the right olive (same-ear loop), uncrossed from the left olive (driven by the other ear)
    s += K.arrow(A.curve(F.pt(246, 90), F.pt(190, 30), F.pt(40, 40), F.pt(32, 210)), { color: eff.color, width: eff.on ? 2.4 : 1.2, opacity: eff.op });
    s += K.arrow(A.curve(F.pt(132, 100), F.pt(96, 96), F.pt(66, 140), F.pt(52, 208)), { color: effX.color, width: effX.on ? 2.4 : 1.2, opacity: effX.op, dash: '5 3' });
    if (o.up) {
      s += node(172, 46, 60, 28, true) + node(248, 46, 60, 28, true);          // inferior colliculi
      s += K.arrow([F.pt(170, 90), F.pt(172, 62)], { color: aff.color, width: aff.w, opacity: aff.op });
      s += K.arrow([F.pt(252, 90), F.pt(248, 62)], { color: aff.color, width: aff.w, opacity: aff.op });
    }
    return { svg: s, F: F, pt: { cochL: F.pt(46, 240), cochR: F.pt(374, 240), cnL: F.pt(112, 176), cnR: F.pt(308, 176), soL: F.pt(162, 108), soR: F.pt(258, 108), icL: F.pt(172, 46), icR: F.pt(248, 46), crossed: F.pt(112, 50), uncrossed: F.pt(84, 126), mid: F.pt(210, 280) } };
  };

  root.ANAT = A;
}(typeof self !== 'undefined' ? self : this));
