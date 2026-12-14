/* figs-3.js — §3 the coupled-form stage: z-plane, the rotating state, zero crossings, signal flow, DC gain. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, n = LAB.n, cf = LAB.cf, fs = LAB.fs;

  /* ---------- z-plane: one radius moves poles and zeros together ---------- */

  K.fig('zplane', function (api) {
    var W = 880, H = 400, st = { ch: 20, u: 1 };
    var ctl = api.controls();
    ctl.slider({ id: 'u', label: 'OHC가 밀어주는 정도 (1 = 조용, 0 = 큰 소리)', min: 0, max: 1, step: 0.01, value: 1, fmt: function (v) { return v.toFixed(2); }, on: function (v) { st.u = v; draw(); } });
    ctl.slider({ id: 'ch', label: '어느 칸', min: 1, max: 71, step: 1, value: st.ch, fmt: function (v) { return '채널 ' + v + ' (극점 ' + K.fmt.hzLong(D.poleFreqs[v - 1]) + ')'; }, on: function (v) { st.ch = Math.round(v); draw(); } });
    var stage = api.stage(W, H);
    var sr = api.srNote();

    function draw() {
      var T = K.theme(), s = '', ch = st.ch - 1, k;
      // --- z-plane ---
      var cx = 205, cy = 205, R = 150;
      function zx(re) { return cx + re * R; }
      function zy(im) { return cy - im * R; }
      s += K.text(40, 22, '복소 z-평면', { size: 12.5, weight: 650, fill: T.ink });
      s += K.line(zx(-1.2), cy, zx(1.2), cy, { color: T.grid }) + K.line(cx, zy(-1.2), cx, zy(1.2), { color: T.grid });
      s += K.circle(cx, cy, R, { stroke: T.axis, width: 1.2 });
      s += K.text(zx(1.2) + 4, cy + 4, 'Re', { size: 10.5 }) + K.text(cx + 5, zy(1.2) + 4, 'Im', { size: 10.5 });
      s += K.text(zx(0.74), zy(0.78), '단위원 r = 1', { size: 10.5, fill: T.ink3 });
      // constellation of all stages (poles only), faint
      for (k = 0; k < n; k++) { var q = C.poleZero(D, k, st.u); s += K.circle(zx(q.pole[0]), zy(q.pole[1]), 1.5, { fill: T.car, fillOpacity: 0.3 }); }
      var pz = C.poleZero(D, ch, st.u), p0 = C.poleZero(D, ch, 0), p1 = C.poleZero(D, ch, 1);
      [1, -1].forEach(function (sg) {
        // radial guide lines: angle is fixed, only the radius changes
        s += K.line(cx, cy, zx(Math.cos(pz.thetaPole)), zy(sg * Math.sin(pz.thetaPole)), { color: T.car, dash: '2 3', opacity: 0.7 });
        s += K.line(cx, cy, zx(Math.cos(pz.thetaZero)), zy(sg * Math.sin(pz.thetaZero)), { color: T.ink3, dash: '2 3', opacity: 0.7 });
        // travel range between loud (u=0) and quiet (u=1)
        s += K.line(zx(p0.pole[0]), zy(sg * p0.pole[1]), zx(p1.pole[0]), zy(sg * p1.pole[1]), { color: T.car, width: 5, opacity: 0.22, cap: 'round' });
        s += K.line(zx(p0.zero[0]), zy(sg * p0.zero[1]), zx(p1.zero[0]), zy(sg * p1.zero[1]), { color: T.ink2, width: 5, opacity: 0.22, cap: 'round' });
        // pole ×
        var px = zx(pz.pole[0]), py = zy(sg * pz.pole[1]);
        s += K.line(px - 6, py - 6, px + 6, py + 6, { color: T.car, width: 2.6, cap: 'round' }) + K.line(px - 6, py + 6, px + 6, py - 6, { color: T.car, width: 2.6, cap: 'round' });
        // zero ○
        s += K.circle(zx(pz.zero[0]), zy(sg * pz.zero[1]), 6, { stroke: T.ink, width: 2.2, fill: T.surface });
      });
      var lx = zx(pz.pole[0]), ly = zy(pz.pole[1]);
      s += K.label(lx + 12, ly + 4, '극점 ×', { size: 11.5, weight: 650 });
      s += K.label(zx(pz.zero[0]) - 12, zy(pz.zero[1]) - 9, '영점 ○', { size: 11.5, weight: 650, anchor: 'end' });
      s += K.text(40, 376, '굵고 옅은 선: 큰 소리(안쪽) ↔ 조용(바깥쪽) 이동 범위', { size: 10.5 });
      s += K.text(40, 392, '작은 점: 71칸 전체의 극점', { size: 10.5 });

      // --- the matching frequency response ---
      var P = K.plot({ w: 480, x0: 400, h: 330, y0: 6, m: { l: 52, r: 16, t: 22, b: 44 }, x: { min: 0, max: Math.PI, ticks: [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4, Math.PI], fmt: function (v) { return K.fmt.hz(v * fs / (2 * Math.PI)); }, label: '주파수 (Hz) = 원 위의 각도 θ' }, y: { min: -20, max: 12, ticks: [-18, -12, -6, 0, 6, 12], label: '이 칸의 이득 (dB)' } });
      s += P.frame + P.hline(0, { color: T.ink3 });
      s += P.vline(pz.thetaPole, { color: T.car, dash: '2 3' }) + P.vline(pz.thetaZero, { color: T.ink3, dash: '2 3' });
      s += P.fn(function (w) { var Hc = C.stageH(D, ch, st.u, Math.max(w, 1e-4)); return 10 * Math.log10(Hc[0] * Hc[0] + Hc[1] * Hc[1]); }, { color: T.car, width: 2.6, n: 400 });
      s += K.text(P.X(pz.thetaPole), P.py0 - 6, '극점 각도 θ_{R}', { size: 10.5, anchor: 'middle' });
      s += K.text(P.X(pz.thetaZero) + 4, P.py1 - 8, '영점 각도', { size: 10.5 });
      // readouts
      var g = C.stageG(D.car, ch, st.u), zeta = C.zetaAt(D, ch, st.u);
      var rows = [['반지름 r', pz.r.toFixed(4)], ['감쇠 ζ', zeta.toFixed(3)], ['극점 각도 θ_{R}', pz.thetaPole.toFixed(3) + ' rad'], ['영점/극점 주파수 비', (pz.thetaZero / pz.thetaPole).toFixed(2)], ['DC 보정 g', g.toFixed(4)]];
      rows.forEach(function (r, i) {
        var bx = 404 + (i % 3) * 158, by = 356 + Math.floor(i / 3) * 22;
        s += K.text(bx, by, r[0], { size: 11 }) + K.text(bx + K.textW(r[0], 11) + 8, by, r[1], { size: 11.5, fill: T.ink, weight: 650, nums: true });
      });
      stage.setBase(s);
      sr.textContent = '채널 ' + st.ch + ': ' + rows.map(function (r) { return r[0].replace(/_\{([^}]*)\}/g, '$1') + ' ' + r[1]; }).join(', ') + '.';
    }
    api.redraw = draw; draw();
  });

  /* ---------- the rotating state: same angle per sample, different shrink ---------- */

  K.fig('clock', function (api) {
    var W = 880, H = 360, st = { theta: 0.42, rQ: 0.975, rL: 0.9, nShow: 0 }, NS = 60, loop;
    var ctl = api.controls();
    ctl.slider({ id: 'rl', label: '큰 소리일 때의 r', min: 0.75, max: 0.97, step: 0.005, value: st.rL, fmt: function (v) { return v.toFixed(3); }, on: function (v) { st.rL = v; draw(); } });
    ctl.slider({ id: 'th', label: '샘플당 회전각 θ (= 주파수)', min: 0.15, max: 1.2, step: 0.01, value: st.theta, fmt: function (v) { return v.toFixed(2) + ' rad ≈ ' + K.fmt.hzLong(v * fs / (2 * Math.PI)); }, on: function (v) { st.theta = v; draw(); } });
    ctl.button({ id: 'again', label: '임펄스 다시 넣기', on: function () { st.nShow = 0; if (loop && !loop.playing) { st.nShow = NS; } draw(); } });
    ctl.play(function () { return loop; });
    var stage = api.stage(W, H);
    if (!K.motionOK()) st.nShow = NS;

    function draw() {
      var T = K.theme(), s = '', k, shown = Math.min(NS, Math.floor(st.nShow));
      var cx = 180, cy = 190, R = 140;
      var cols = [[st.rQ, T.car, '조용: r = ' + st.rQ.toFixed(3)], [st.rL, T.ohc, '큰 소리: r = ' + st.rL.toFixed(3)]];
      s += K.text(30, 22, '상태 (U, V): 2차원 시곗바늘', { size: 12.5, weight: 650, fill: T.ink });
      s += K.line(cx - R - 12, cy, cx + R + 12, cy, { color: T.grid }) + K.line(cx, cy - R - 12, cx, cy + R + 12, { color: T.grid });
      s += K.circle(cx, cy, R, { stroke: T.axis });
      s += K.text(cx + R + 14, cy + 4, 'U', { size: 11, italic: true }) + K.text(cx + 5, cy - R - 12, 'V', { size: 11, italic: true });
      cols.forEach(function (c) {
        var d = '', r = c[0];
        for (k = 0; k <= shown; k++) { var m = Math.pow(r, k), a = k * st.theta; d += (k ? 'L' : 'M') + K.num(cx + R * m * Math.cos(a)) + ' ' + K.num(cy - R * m * Math.sin(a)); }
        s += K.path(d, { color: c[1], width: 1.3, opacity: 0.55 });
        for (k = 0; k <= shown; k++) { var m2 = Math.pow(r, k), a2 = k * st.theta; s += K.circle(cx + R * m2 * Math.cos(a2), cy - R * m2 * Math.sin(a2), k === shown ? 4.5 : 2, { fill: c[1], stroke: k === shown ? T.surface : null, width: 2 }); }
        var mm = Math.pow(r, shown), aa = shown * st.theta;
        s += K.line(cx, cy, cx + R * mm * Math.cos(aa), cy - R * mm * Math.sin(aa), { color: c[1], width: 2.2, cap: 'round' });
      });
      s += K.text(30, 348, '두 바늘은 매 샘플 똑같이 θ만큼 돌고, 길이만 r배씩 다르게 줄어듭니다.', { size: 11 });

      var P = K.plot({ w: 520, x0: 360, h: 330, y0: 0, m: { l: 50, r: 18, t: 40, b: 44 }, x: { min: 0, max: NS, ticks: [0, 10, 20, 30, 40, 50, 60], label: '임펄스 후 샘플 수 n' }, y: { min: -1.05, max: 1.05, ticks: [-1, -0.5, 0, 0.5, 1], label: 'V[n] = r^n · sin(nθ)' } });
      s += P.frame + P.hline(0, { color: T.ink3 });
      s += K.text(P.px0, 22, '세로 성분 V의 파형 — 0을 지나는 순간이 겹칩니다', { size: 12.5, weight: 650, fill: T.ink });
      cols.forEach(function (c) {
        var xs = [], ys = [];
        for (var q = 0; q <= shown * 8; q++) { var t = q / 8; xs.push(t); ys.push(Math.pow(c[0], t) * Math.sin(t * st.theta)); }
        s += P.line(xs, ys, { color: c[1], width: 2.2 });
      });
      // zero crossings: nθ = kπ
      for (k = 1; k * Math.PI / st.theta <= shown; k++) {
        var xz = k * Math.PI / st.theta;
        s += K.line(P.X(xz), P.Y(0) - 9, P.X(xz), P.Y(0) + 9, { color: T.ink, width: 1.6 });
      }
      s += K.legend(P.px1 - 150, P.py0 + 14, [{ label: cols[0][2], color: cols[0][1] }, { label: cols[1][2], color: cols[1][1] }, { label: '영교차 (두 파형 공통)', color: T.ink, width: 1.6 }], { dir: 'col' });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
    loop = api.loop(function (dt) {
      st.nShow += dt * 9;
      if (st.nShow > NS + 14) st.nShow = 0;
      draw();
    });
  });

  /* ---------- zero crossings of the cascade impulse response ---------- */

  K.fig('zc', function (api) {
    var W = 880, H = 420, st = { tap: 40 };
    var ctl = api.controls();
    ctl.slider({ id: 'tap', label: '탭', min: 12, max: 64, step: 1, value: st.tap, fmt: function (v) { return '채널 ' + v + ' (CF ' + K.fmt.hzLong(cf[v - 1]) + ')'; }, on: function (v) { st.tap = Math.round(v); draw(); } });
    var stage = api.stage(W, H);
    var note = api.note();
    var US = [1, 0.6, 0.2];

    // Cascade impulse response through direct-form biquads. coMove: zeros share the pole radius.
    function impulse(tap, u, coMove, N) {
      var x = new Float64Array(N), car = D.car;
      x[0] = 1;
      for (var ch = 0; ch <= tap; ch++) {
        var r = car.r1[ch] + car.zr[ch] * u, rz = coMove ? r : car.r1[ch] + car.zr[ch];
        var a0 = car.a0[ch], c0 = car.c0[ch], h = car.h[ch];
        var b1 = (-2 * a0 + h * c0) * rz, b2 = rz * rz, a1 = -2 * a0 * r, a2 = r * r;
        var g = (1 + a1 + a2) / (1 + b1 + b2), out = new Float64Array(N), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (var i = 0; i < N; i++) { var v = g * (x[i] + b1 * x1 + b2 * x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; out[i] = v; }
        x = out;
      }
      return x;
    }
    function crossings(y, cfHz) {
      var out = [];
      for (var i = 1; i < y.length; i++) if (y[i - 1] < 0 && y[i] >= 0) out.push(((i - 1) + (-y[i - 1]) / (y[i] - y[i - 1])) * cfHz / fs);
      return out;
    }
    function draw() {
      var T = K.theme(), s = '', tap = st.tap - 1, cfHz = cf[tap], N = Math.round(8.5 * fs / cfHz);
      var ord = K.ord('car', 3).reverse(), names = ['조용 (ζ≈0.1)', '중간 (ζ≈0.2)', '큰 소리 (ζ≈0.3)'], spreads = [], gains = [];
      [true, false].forEach(function (co, pi) {
        var P = K.plot({ w: W, y0: pi * 200, h: 210, m: { l: 58, r: 20, t: 34, b: pi ? 44 : 22 }, x: { min: 0, max: 8.5, ticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], labels: !!pi, label: pi ? '임펄스 후 시간 (CF 주기 단위)' : '' }, y: { min: -1.15, max: 1.15, ticks: [-1, 0, 1], label: '정규화 진폭' } });
        s += P.frame + P.hline(0, { color: T.ink3 });
        s += K.text(P.px0, P.py0 - 12, co ? 'CARFAC: 영점이 극점과 같은 반지름으로 함께 이동' : '비교: 극점만 움직이고 영점은 제자리(직접형 PZFC 방식)', { size: 12.5, weight: 650, fill: T.ink });
        var zs = [];
        US.forEach(function (u, k) {
          var y = impulse(tap, u, co, N), pk = 0, i, xs = [], ys = [];
          for (i = 0; i < N; i++) if (Math.abs(y[i]) > pk) pk = Math.abs(y[i]);
          for (i = 0; i < N; i++) { xs.push(i * cfHz / fs); ys.push(y[i] / pk); }
          s += P.line(xs, ys, { color: ord[k], width: k === 0 ? 2.4 : 1.8 });
          var z = crossings(y, cfHz); zs.push(z);
          if (co) gains.push(pk);
          for (i = 0; i < z.length; i++) if (z[i] > 1.5 && z[i] < 8.4) s += K.line(P.X(z[i]), P.Y(0) - 8 - k * 0, P.X(z[i]), P.Y(0) + 8, { color: ord[k], width: 2 });
        });
        // spread of matching crossings between quiet and loud
        var a = zs[0].filter(function (v) { return v > 2.3; }), c = zs[2].filter(function (v) { return v > 2.3; });
        var d = (a.length && c.length) ? Math.abs(c[0] - a[0]) : NaN;
        if (d > 0.5 && c.length > 1 && Math.abs(c[1] - a[0]) < d) d = Math.abs(c[1] - a[0]);
        spreads.push(d);
        if (pi === 0) s += K.legend(P.px1 - K.legendW(names.map(function (nm, k) { return { label: nm, color: ord[k] }; })) - 4, P.py0 - 8, names.map(function (nm, k) { return { label: nm, color: ord[k] }; }));
      });
      stage.setBase(s);
      var gdb = 20 * Math.log10(gains[0] / gains[2]);
      note.textContent = '채널 ' + st.tap + ': 조용 ↔ 큰 소리에서 응답 크기는 ' + gdb.toFixed(0) + ' dB나 바뀌지만, 같은 번째 상승 영교차의 이동은 CARFAC 방식 ' + spreads[0].toFixed(2) + ' 주기, 영점 고정 방식 ' + spreads[1].toFixed(2) + ' 주기입니다. (세로 눈금선 = 상승 영교차)';
    }
    api.redraw = draw; draw();
  });

  /* ---------- signal flow of one stage ---------- */

  K.fig('flow', function (api) {
    var W = 880, H = 300, stage = api.stage(W, H);
    function draw() {
      var T = K.theme(), s = '';
      var y = 80, yl = 196;
      s += K.text(26, y - 14, '입력 X', { size: 12.5, weight: 650, fill: T.ink });
      s += K.text(26, y + 26, '(앞 칸의 출력)', { size: 10.5 });
      s += K.arrow([[26, y], [560, y]], { color: T.car, width: 2 });
      s += K.text(330, y - 10, '직진 경로', { size: 11, anchor: 'middle' });
      s += K.circle(150, y, 3.5, { fill: T.car });
      // branch into the resonator
      s += K.arrow([[150, y], [150, yl], [212, yl]], { color: T.car, width: 2 });
      s += K.rect(212, yl - 50, 250, 100, { r: 7, fill: T.car, fillOpacity: 0.13, stroke: T.car, width: 1.5 });
      s += K.text(337, yl - 28, '시곗바늘 상태 (U, V)', { size: 13, anchor: 'middle', weight: 650, fill: T.ink });
      s += K.text(337, yl - 10, '매 샘플: θ만큼 돌리고 r배로 줄인 뒤 X를 더함', { size: 10.5, anchor: 'middle' });
      s += K.text(337, yl + 14, 'U ← r(a0·U − c0·V) + X', { size: 11, anchor: 'middle', mono: true, fill: T.ink });
      s += K.text(337, yl + 32, 'V ← r(c0·U + a0·V)', { size: 11, anchor: 'middle', mono: true, fill: T.ink });
      // V out, times h, into the sum
      s += K.arrow([[462, yl], [575, yl], [575, y + 16]], { color: T.car, width: 2 });
      s += K.text(505, yl - 8, 'V', { size: 12, italic: true, fill: T.ink });
      s += K.block(548, 128, 54, 30, '× h', { color: T.ink2, fillOpacity: 0.08, size: 12 });
      s += K.text(610, 147, 'h = sin θ → 영점이 극점의 약 반 옥타브 위', { size: 10.5 });
      // sum node
      s += K.circle(575, y, 15, { stroke: T.car, width: 2, fill: T.surface });
      s += K.text(575, y + 5.5, '+', { size: 17, anchor: 'middle', fill: T.ink, weight: 650 });
      s += K.arrow([[590, y], [650, y]], { color: T.car, width: 2 });
      s += K.block(650, y - 17, 62, 34, '× g', { color: T.ink2, fillOpacity: 0.08, size: 12 });
      s += K.arrow([[712, y], [858, y]], { color: T.car, width: 2 });
      s += K.text(858, y - 14, '출력 Y', { size: 12.5, weight: 650, fill: T.ink, anchor: 'end' });
      s += K.text(858, y + 26, '(다음 칸으로 · 탭 y)', { size: 10.5, anchor: 'end' });
      s += K.text(681, y + 36, 'g: 0 Hz 이득을 1로 유지', { size: 10.5, anchor: 'middle' });
      // r control from the DOHC
      s += K.arrow([[337, 290], [337, yl + 52]], { color: T.ohc, width: 2 });
      s += K.text(349, 286, '반지름 r — DOHC가 매 샘플 정해 줍니다 (§4) · a0 = cos θ, c0 = sin θ', { size: 11.5, fill: T.ink });
      s += K.text(26, 250, 'Y = g·(X + h·V)', { size: 12, mono: true, fill: T.ink, weight: 650 });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
  });

  /* ---------- why g must follow r: DC gain per stage and over the whole cascade ---------- */

  K.fig('dcgain', function (api) {
    var W = 880, H = 290, stage = api.stage(W, H), P1, P2, data = null;
    function calc() {
      var us = [], per = [], cum = [], zet = [];
      for (var k = 0; k <= 50; k++) {
        var u = 1 - k / 50, tot = 0, mid = 0;
        for (var ch = 0; ch < n; ch++) { var Hc = C.stageH(D, ch, u, 0, D.car.g0[ch]); var gdc = Math.hypot(Hc[0], Hc[1]); tot += 20 * Math.log10(gdc); if (ch === 36) mid = gdc; }
        us.push(u); per.push(mid); cum.push(tot); zet.push(C.zetaAt(D, 36, u));
      }
      data = { us: us, per: per, cum: cum, zet: zet };
    }
    function draw() {
      var T = K.theme(), s = '', d = data;
      P1 = K.plot({ w: 430, h: H, m: { l: 60, r: 14, t: 40, b: 44 }, x: { min: 0.1, max: 0.36, ticks: [0.1, 0.15, 0.2, 0.25, 0.3, 0.35], label: '감쇠 ζ (오른쪽일수록 큰 소리)' }, y: { min: 0.94, max: 1.005, ticks: [0.94, 0.96, 0.98, 1], label: '한 칸의 0 Hz 이득', fmt: K.fmt.fix(2) } });
      s += P1.frame + K.text(P1.px0, 20, '한 칸: g를 고정하면 0 Hz 이득이 조금 샌다', { size: 12.5, weight: 650, fill: T.ink });
      s += P1.line(d.zet, d.per, { color: T.car, width: 2.4 });
      s += P1.hline(1, { color: T.ink2, width: 2, dash: '5 4' });
      s += K.legend(P1.px0 + 10, P1.py1 - 26, [{ label: 'g 고정', color: T.car }, { label: 'g를 r에 맞춰 보정 (CARFAC)', color: T.ink2, dash: '5 4' }], { dir: 'col' });
      P2 = K.plot({ w: 450, x0: 430, h: H, m: { l: 64, r: 20, t: 40, b: 44 }, x: { min: 0.1, max: 0.36, ticks: [0.1, 0.15, 0.2, 0.25, 0.3, 0.35], label: '감쇠 ζ' }, y: { min: -36, max: 3, ticks: [-30, -20, -10, 0], label: '71칸 뒤 0 Hz 이득 (dB)' } });
      s += P2.frame + K.text(P2.px0, 20, '71칸을 지나면: 조금씩 샌 것이 곱해진다', { size: 12.5, weight: 650, fill: T.ink });
      s += P2.line(d.zet, d.cum, { color: T.car, width: 2.4 });
      s += P2.hline(0, { color: T.ink2, width: 2, dash: '5 4' });
      var last = d.cum[d.cum.length - 1];
      s += K.dot(P2.X(d.zet[d.zet.length - 1]), P2.Y(last), T.car);
      s += K.label(P2.X(d.zet[d.zet.length - 1]) - 10, P2.Y(last) - 8, last.toFixed(0) + ' dB', { size: 12, weight: 650, anchor: 'end' });
      stage.setBase(s); stage.setDyn('');
    }
    stage.onPointer(function (p) {
      if (!data || !p.inside) { stage.setDyn(''); return; }
      var P = P1.inside(p.x, p.y) ? P1 : (P2.inside(p.x, p.y) ? P2 : null);
      if (!P) { stage.setDyn(''); return; }
      var z = P.invX(p.x), best = 0, bd = 9;
      for (var i = 0; i < data.zet.length; i++) { var dd = Math.abs(data.zet[i] - z); if (dd < bd) { bd = dd; best = i; } }
      var row = P === P1 ? { label: 'g 고정 시 한 칸의 0 Hz 이득', value: data.per[best].toFixed(3), color: K.theme().car, y: data.per[best] } : { label: 'g 고정 시 71칸 누적', value: data.cum[best].toFixed(1) + ' dB', color: K.theme().car, y: data.cum[best] };
      stage.setDyn(K.crosshair(P, data.zet[best], [row], 'ζ = ' + data.zet[best].toFixed(2)));
    });
    api.redraw = draw; calc(); draw();
  });
}(typeof self !== 'undefined' ? self : this));
