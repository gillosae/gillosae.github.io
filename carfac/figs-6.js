/* figs-6.js — §6 AGC loop filter: structure, frequency response, time response, spatial and binaural coupling. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, n = LAB.n, cf = LAB.cf, fs = LAB.fs;
  var TAU = D.params.agc.timeConstants;

  /* ---------- structure: parallel-of-cascades with decimation ---------- */

  K.fig('agcflow', function (api) {
    var W = 880, H = 372, stage = api.stage(W, H);
    function draw() {
      var T = K.theme(), s = '', ys = [70, 150, 230, 310], bx = 330, bw = 210, bh = 46, k;
      var rates = D.agc.map(function (a) { return Math.round(fs / a.netDecimation); });
      var ord = K.ord('agc', 4).reverse();
      s += K.text(20, 26, 'NAP (정규화, 매 샘플 22,050 Hz)', { size: 12, weight: 650, fill: T.ink });
      s += K.arrow([[36, 36], [36, ys[0]], [78, ys[0]]], { color: T.ihc, width: 1.9 });
      s += K.block(78, ys[0] - 17, 96, 34, '8샘플 평균', { color: T.ink2, fillOpacity: 0.08, size: 11.5 });
      s += K.line(174, ys[0], 222, ys[0], { color: T.agc, width: 1.8 });
      for (k = 0; k < 4; k++) {
        var y = ys[k];
        // feed into the stage's input sum
        s += K.arrow([[222, y], [278, y]], { color: T.agc, width: 1.8 });
        s += K.circle(222, y, 3.2, { fill: T.agc });
        s += K.circle(292, y, 13, { stroke: T.agc, width: 1.8, fill: T.surface }) + K.text(292, y + 5, '+', { size: 15, anchor: 'middle', fill: T.ink, weight: 650 });
        s += K.arrow([[305, y], [bx, y]], { color: T.agc, width: 1.8 });
        s += K.block(bx, y - bh / 2, bw, bh, k + 1 + '단 평활 · τ = ' + (TAU[k] * 1000) + ' ms', { color: ord[k], fillOpacity: 0.16, sub: '시간 평활 + 옆 채널 3점 평활', size: 12.5, subSize: 10.5 });
        s += K.text(bx + bw + 14, y + 22, '초당 ' + rates[k].toLocaleString('en-US') + '번 갱신', { size: 10.5 });
        if (k < 3) {
          // decimate by 2 on the way down
          s += K.line(222, y, 222, y + 26, { color: T.agc, width: 1.8 });
          s += K.block(190, y + 26, 64, 26, '2개 평균', { color: T.ink2, fillOpacity: 0.08, size: 10.5 });
          s += K.line(222, y + 52, 222, ys[k + 1], { color: T.agc, width: 1.8 });
          // slower stage output, doubled, joins this stage's input
          s += K.arrow([[bx + bw, ys[k + 1]], [bx + bw + 44, ys[k + 1]], [bx + bw + 44, y + 40], [292, y + 40], [292, y + 14]], { color: T.agc, width: 1.8 });
          s += K.label(bx + bw + 52, y + 44, '× 2', { size: 11.5, weight: 650 });
        }
      }
      // output of the fastest stage is b
      s += K.arrow([[bx + bw, ys[0]], [bx + bw + 110, ys[0]]], { color: T.agc, width: 2.2 });
      s += K.text(bx + bw + 58, ys[0] - 9, 'b', { size: 13, italic: true, fill: T.ink, anchor: 'middle' });
      s += K.block(bx + bw + 110, ys[0] - 17, 118, 34, '8샘플 선형 보간', { color: T.ink2, fillOpacity: 0.08, size: 11.5 });
      s += K.arrow([[bx + bw + 228, ys[0]], [860, ys[0]]], { color: T.agc, width: 2.2 });
      s += K.text(860, ys[0] - 10, 'DOHC로', { size: 11.5, anchor: 'end', fill: T.ink, weight: 650 });
      // brackets
      s += K.line(748, ys[0] + 34, 748, ys[1] + 24, { color: T.ink3, width: 1.4 }) + K.text(758, (ys[0] + ys[1]) / 2 + 30, '빠른 적응', { size: 11.5, fill: T.ink, weight: 650 }) + K.text(758, (ys[0] + ys[1]) / 2 + 46, '충격음·어택 압축', { size: 10.5 });
      s += K.line(748, ys[2] - 24, 748, ys[3] + 24, { color: T.ink3, width: 1.4 }) + K.text(758, (ys[2] + ys[3]) / 2 - 2, '느린 적응', { size: 11.5, fill: T.ink, weight: 650 }) + K.text(758, (ys[2] + ys[3]) / 2 + 14, '배경 음량에 맞춤', { size: 10.5 });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
  });

  /* ---------- frequency response: gentle slope, moderate phase lag ---------- */

  K.fig('bode', function (api) {
    var W = 880, H = 500, st = { N: 4 };
    var ctl = api.controls();
    ctl.slider({ id: 'N', label: '몇 단까지 쌓을까', min: 1, max: 4, step: 1, value: 4, fmt: function (v) { return v + '단 (τ = ' + TAU.slice(0, v).map(function (t) { return t * 1000; }).join(', ') + ' ms)'; }, on: function (v) { st.N = Math.round(v); draw(); } });
    var stage = api.stage(W, H), P1, P2;
    var tbl = api.table(ctl, function () {
      var rows = [];
      [1, 3, 10, 30, 100, 300].forEach(function (f) { var a = resp(f, st.N), b = single(f); rows.push([String(f), a[0].toFixed(1), a[1].toFixed(0), b[0].toFixed(1), b[1].toFixed(0)]); });
      return { head: ['주파수(Hz)', st.N + '단 이득(dB)', st.N + '단 위상 지연(°)', '단일 1차 이득(dB)', '단일 1차 지연(°)'], rows: rows };
    });
    // parallel-of-cascades: H = Σ_k 2^(k−1) Π_{j≤k} 1/(1 + jωτ_j), normalized to its DC gain
    function resp(f, N) {
      var w = 2 * Math.PI * f, pr = 1, pi = 0, ar = 0, ai = 0, dc = 0;
      for (var k = 0; k < N; k++) {
        var dr = 1, di = w * TAU[k], den = dr * dr + di * di, qr = (pr * dr + pi * di) / den, qi = (pi * dr - pr * di) / den;
        pr = qr; pi = qi;
        var g = Math.pow(2, k); ar += g * pr; ai += g * pi; dc += g;
      }
      return [20 * Math.log10(Math.hypot(ar, ai) / dc), -Math.atan2(ai, ar) * 180 / Math.PI];
    }
    function single(f) { var w = 2 * Math.PI * f * 0.032; return [-10 * Math.log10(1 + w * w), Math.atan(w) * 180 / Math.PI]; }
    function draw() {
      var T = K.theme(), s = '', xt = [0.3, 1, 3, 10, 30, 100, 300, 1000];
      var xa = { min: 0.3, max: 1000, log: true, ticks: xt, fmt: String, grid: true };
      P1 = K.plot({ w: W, h: 250, m: { l: 62, r: 20, t: 36, b: 14 }, x: Object.assign({ labels: false }, xa), y: { min: -40, max: 3, ticks: [-36, -24, -12, 0], label: '이득 (dB, DC 기준)' } });
      s += P1.frame + K.text(P1.px0, 20, '루프 필터의 이득: 여러 단을 쌓으면 완만하게(-3 ~ -4 dB/옥타브) 떨어진다', { size: 12.5, weight: 650, fill: T.ink });
      P2 = K.plot({ w: W, y0: 250, h: 250, m: { l: 62, r: 20, t: 30, b: 46 }, x: Object.assign({ label: '음량이 변동하는 빠르기 (Hz)' }, xa), y: { min: 0, max: 95, ticks: [0, 30, 60, 75, 90], label: '위상 지연 (도)' } });
      s += P2.frame + K.text(P2.px0, P2.py0 - 10, '위상 지연: 1차 필터 하나는 금방 90°에 붙지만, 4단은 30°~75°에 머문다', { size: 12.5, weight: 650, fill: T.ink });
      // band the loop reacts to, and the comfortable lag range
      s += K.rect(P2.X(1), P2.Y(75), P2.X(100) - P2.X(1), P2.Y(30) - P2.Y(75), { fill: T.agc, fillOpacity: 0.09 });
      s += K.text(P2.X(1) + 6, P2.Y(75) + 14, '1~100 Hz에서 30°~75°', { size: 10.5 });
      s += P2.hline(90, { color: T.red, width: 1.2 }) + K.text(P2.px0 + 8, P2.Y(90) + 14, '90° — 여기에 루프의 다른 지연까지 더해지면 발진 위험', { size: 10.5 });
      var ord = K.ord('agc', 4);
      for (var N = 1; N <= 4; N++) {
        if (N === st.N) continue;
        (function (NN) {
          s += P1.fn(function (f) { return resp(f, NN)[0]; }, { color: ord[NN - 1], width: 1.1, opacity: 0.7 });
          s += P2.fn(function (f) { return resp(f, NN)[1]; }, { color: ord[NN - 1], width: 1.1, opacity: 0.7 });
        }(N));
      }
      s += P1.fn(function (f) { return single(f)[0]; }, { color: T.ink2, width: 1.8, dash: '6 4' });
      s += P2.fn(function (f) { return single(f)[1]; }, { color: T.ink2, width: 1.8, dash: '6 4' });
      s += P1.fn(function (f) { return resp(f, st.N)[0]; }, { color: T.agc, width: 2.8 });
      s += P2.fn(function (f) { return resp(f, st.N)[1]; }, { color: T.agc, width: 2.8 });
      s += K.legend(P1.px0 + 12, P1.py1 - 46, [{ label: '지금: ' + st.N + '단 병렬-캐스케이드', color: T.agc, width: 2.8 }, { label: '다른 단수 (1~4단)', color: ord[1], width: 1.2 }, { label: '비교: 1차 필터 하나 (τ = 32 ms)', color: T.ink2, dash: '6 4' }], { dir: 'col' });
      stage.setBase(s); stage.setDyn('');
      tbl.refresh();
    }
    stage.onPointer(function (p) {
      if (!P1 || !p.inside || p.x < P1.px0 || p.x > P1.px1) { stage.setDyn(''); return; }
      var T = K.theme(), top = p.y < 250, P = top ? P1 : P2, f = P.invX(p.x), a = resp(f, st.N), b = single(f), i = top ? 0 : 1, u = top ? ' dB' : '°';
      stage.setDyn(K.crosshair(P, f, [{ label: st.N + '단', value: a[i].toFixed(1) + u, color: T.agc, y: a[i] }, { label: '1차 하나', value: b[i].toFixed(1) + u, color: T.ink2, dash: '6 4', y: b[i] }], f.toFixed(f < 10 ? 1 : 0) + ' Hz'));
    });
    api.redraw = draw; draw();
  });

  /* ---------- time response of the closed loop to a 40 dB level step ---------- */

  K.fig('agcstep', function (api) {
    var W = 880, H = 600, stage = api.stage(W, H), note = api.note(), data = null, P1, P2, P3;
    var chM = LAB.chOf(1000), T0 = 0.25, T1 = 0.55, TT = 0.85, L0 = 40, L1 = 80;
    function calc() {
      var N = Math.round(TT * fs), x = new Float32Array(N), n0 = Math.round(T0 * fs), n1 = Math.round(T1 * fs), a0 = LAB.amp(L0), a1 = LAB.amp(L1), i;
      for (i = 0; i < N; i++) x[i] = ((i >= n0 && i < n1) ? a1 : a0) * Math.min(1, i / 110) * Math.sin(2 * Math.PI * 1000 * i / fs);
      var R = LAB.run(x, { keep: { bm: true }, probe: [chM], agcProbe: chM });
      // BM level in 2 ms frames
      var hop = 44, nf = Math.floor(N / hop), t = [], lev = [], f;
      for (f = 0; f < nf; f++) { t.push((f + 0.5) * hop / fs * 1000 - T0 * 1000); lev.push(C.db(C.rms(R.bm[0], f * hop, (f + 1) * hop, n, chM))); }
      var refI = Math.floor((T0 - 0.02) * fs / hop), ref = lev[refI];
      for (f = 0; f < nf; f++) lev[f] -= ref;
      var nb = R.bCount, tb = [], st = [[], [], [], []], k;
      for (i = 0; i < nb; i++) { tb.push((i + 1) * R.bStep / fs * 1000 - T0 * 1000); for (k = 0; k < 4; k++) st[k].push(R.agcTrace[i * 4 + k]); }
      // zoom: per-sample interpolated b vs the stair of raw updates
      var z0 = n0 - Math.round(0.001 * fs), z1 = n0 + Math.round(0.006 * fs), tz = [], bz = [], sz = [];
      for (i = z0; i < z1; i++) { tz.push((i - n0) / fs * 1000); bz.push(R.probe[0].b[i]); sz.push(st[0][Math.max(0, Math.floor((i + 1) / R.bStep) - 1)]); }
      var peakUp = -1e9, settle = 0;
      for (f = 0; f < nf; f++) if (t[f] > 0 && t[f] < 30 && lev[f] > peakUp) peakUp = lev[f];
      for (f = 0; f < nf; f++) if (t[f] > 270 && t[f] < 298) settle = lev[f];
      var sm = [], hw = 5;
      for (i = 0; i < nb; i++) { var acc = 0, cnt = 0; for (k = Math.max(0, i - hw); k <= Math.min(nb - 1, i + hw); k++) { acc += st[0][k]; cnt++; } sm.push(acc / cnt); }
      data = { t: t, lev: lev, tb: tb, st: st, sm: sm, tz: tz, bz: bz, sz: sz, peakUp: peakUp, settle: settle };
    }
    function draw() {
      var T = K.theme(), s = '', d = data, xt = [-50, 0, 100, 200, 300, 400, 500, 600];
      P1 = K.plot({ w: 570, h: 270, m: { l: 62, r: 14, t: 36, b: 14 }, x: { min: -50, max: 600, ticks: xt, labels: false, grid: true }, y: { min: -32, max: 46, ticks: [-30, -20, -10, 0, 10, 20, 30, 40], label: '레벨 변화 (dB)' } });
      s += P1.frame + K.text(P1.px0, 20, '1 kHz 순음을 40 → 80 → 40 dB로 갑자기 바꿨을 때, 채널 ' + (chM + 1) + '의 기저막 응답', { size: 12.5, weight: 650, fill: T.ink });
      s += P1.line([-50, 0, 0, 300, 300, 600], [0, 0, 40, 40, 0, 0], { color: T.ink2, width: 1.8, dash: '6 4' });
      s += P1.line(d.t, d.lev, { color: T.car, width: 2.4 });
      s += K.label(P1.X(8), P1.Y(d.peakUp) - 6, '순간 +' + d.peakUp.toFixed(0) + ' dB', { size: 11.5, weight: 650 });
      s += K.label(P1.X(292), P1.Y(d.settle) - 9, '적응 후 +' + d.settle.toFixed(0) + ' dB', { size: 11.5, weight: 650, anchor: 'end' });
      s += K.legend(P1.px1 - 150, P1.py1 - 34, [{ label: '입력 레벨', color: T.ink2, dash: '6 4' }, { label: '기저막 응답 레벨', color: T.car }], { dir: 'col' });
      P2 = K.plot({ w: 570, y0: 270, h: 330, m: { l: 62, r: 14, t: 36, b: 46 }, x: { min: -50, max: 600, ticks: xt, label: '레벨이 바뀐 뒤 시간 (ms)', grid: true }, y: { min: 0, max: 0.8, ticks: [0, 0.2, 0.4, 0.6, 0.8], fmt: K.fmt.fix(1), label: 'AGC 각 단의 상태' } });
      s += P2.frame + K.text(P2.px0, P2.py0 - 12, 'AGC 4단의 상태: 빠른 단이 먼저 반응하고 느린 단이 뒤따른다', { size: 12.5, weight: 650, fill: T.ink });
      var ord = K.ord('agc', 4), labs = ['1단 = b (2 ms)', '2단 (8 ms)', '3단 (32 ms)', '4단 (128 ms)'];
      for (var k = 3; k >= 1; k--) s += P2.line(d.tb, d.st[k], { color: ord[3 - k], width: 1.5 });
      s += P2.line(d.tb, d.st[0], { color: T.agc, width: 1, opacity: 0.3 });
      s += P2.line(d.tb, d.sm, { color: T.agc, width: 2.8 });
      s += K.legend(P2.px0 + 8, P2.py0 + 14, labs.map(function (l, k2) { return { label: l, color: k2 === 0 ? T.agc : ord[3 - k2], width: k2 === 0 ? 2.8 : 1.6 }; }));
      s += K.text(P2.px0 + 8, P2.py0 + 32, '옅은 선 = 갱신될 때마다의 b(1 kHz 잔물결 포함), 굵은 선 = 그 이동 평균', { size: 10.5 });
      P3 = K.plot({ w: 310, x0: 570, y0: 0, h: 330, m: { l: 52, r: 20, t: 36, b: 46 }, x: { min: -1, max: 6, ticks: [0, 2, 4, 6], label: '시간 (ms) — 확대' }, y: { min: Math.min.apply(null, d.bz) - 0.01, max: Math.max.apply(null, d.bz) + 0.02, ticks: 4, fmt: K.fmt.fix(2), label: 'b' } });
      s += P3.frame + K.text(P3.px0, 20, '확대: 8샘플마다 갱신 → 선형 보간', { size: 12.5, weight: 650, fill: T.ink });
      ['레벨이 뛰는 순간(0 ms) 직후 6 ms.', 'AGC는 8샘플(0.36 ms)마다 새 b를', '내놓고, DOHC는 그 사이를 직선으로', '이어서 받습니다. 그래서 극점이', '계단처럼 튀지 않고 매끈하게', '움직입니다.'].forEach(function (ln, j) { s += K.text(P3.px0, 372 + j * 18, ln, { size: 11.5 }); });
      s += P3.line(d.tz, d.sz, { color: T.ink3, width: 1.4 }) + P3.line(d.tz, d.bz, { color: T.agc, width: 2.4 });
      s += K.legend(P3.px0 + 8, P3.py0 + 14, [{ label: '갱신값(계단)', color: T.ink3, width: 1.6 }, { label: 'DOHC가 실제로 받는 b', color: T.agc }], { dir: 'col' });
      stage.setBase(s); stage.setDyn('');
      note.textContent = '입력이 40 dB 뛰는 순간에는 응답도 크게 뛰지만(+' + d.peakUp.toFixed(0) + ' dB), 수 ms~수백 ms에 걸쳐 b가 올라가며 +' + d.settle.toFixed(0) + ' dB까지 눌립니다. 소리가 줄어든 직후에는 b가 아직 높아서 응답이 잠시 평소보다 작습니다(순방향 마스킹과 닮은 꼴).';
    }
    stage.onPointer(function (p) {
      if (!data || !p.inside) { stage.setDyn(''); return; }
      var T = K.theme(), d = data, P = P1.inside(p.x, p.y) ? P1 : (P2.inside(p.x, p.y) ? P2 : null);
      if (!P) { stage.setDyn(''); return; }
      var ms = P.invX(p.x), i, bi = 0, bd = 1e9;
      if (P === P1) { for (i = 0; i < d.t.length; i++) if (Math.abs(d.t[i] - ms) < bd) { bd = Math.abs(d.t[i] - ms); bi = i; } stage.setDyn(K.crosshair(P1, d.t[bi], [{ label: '기저막 응답', value: (d.lev[bi] >= 0 ? '+' : '') + d.lev[bi].toFixed(1) + ' dB', color: T.car, y: d.lev[bi] }], d.t[bi].toFixed(0) + ' ms')); }
      else { for (i = 0; i < d.tb.length; i++) if (Math.abs(d.tb[i] - ms) < bd) { bd = Math.abs(d.tb[i] - ms); bi = i; } var ord = K.ord('agc', 4); stage.setDyn(K.crosshair(P2, d.tb[bi], [0, 1, 2, 3].map(function (k) { return { label: (k + 1) + '단', value: d.st[k][bi].toFixed(3), color: k === 0 ? T.agc : ord[3 - k], y: d.st[k][bi] }; }), d.tb[bi].toFixed(0) + ' ms')); }
    });
    api.redraw = draw; calc(); draw();
  });

  /* ---------- spatial coupling ---------- */

  K.fig('spatial', function (api) {
    var W = 880, H = 600, st = { stim: 'tone' };
    var ctl = api.controls();
    ctl.seg({ id: 'stim', label: '아래 그림의 소리', value: 'tone', options: [['tone', '1 kHz 순음 (60 dB)'], ['vowel', '모음 닮은 소리 (60 dB)']], on: function (v) { st.stim = v; calcB(); draw(); } });
    var stage = api.stage(W, H), note = api.note(), imp = null, runs = null, PA, PB, xs = [], ch;
    for (ch = 0; ch < n; ch++) xs.push(ch + 1);
    function calcA() {
      var pat = new Float64Array(n); pat[39] = 1;         // steady unit input at channel 40 only
      imp = C.agcSteady(D, pat, Math.round(1.5 * fs));
      var num = 0, den = 0; for (var c = 0; c < n; c++) { num += (c + 1) * imp[0][c]; den += imp[0][c]; }
      imp.centroid = num / den;
    }
    function calcB() {
      var x = st.stim === 'tone' ? LAB.tone(1000, 60, 0.55) : LAB.vowel(120, 60, 0.55), N = x.length, from = N - Math.round(0.12 * fs);
      runs = [false, true].map(function (noSp) {
        var R = LAB.run(x, { noSpatial: noSp, keep: { nap: true } }), nap = [], c, i;
        for (c = 0; c < n; c++) { var m = 0; for (i = from; i < N; i++) m += R.nap[0][i * n + c]; nap.push(m / (N - from)); }
        return { nap: nap, b: Array.from(R.state.ears[0].agc[0].mem) };
      });
    }
    function peakOf(a) { var b = 0; for (var c = 1; c < a.length; c++) if (a[c] > a[b]) b = c; return b; }
    function draw() {
      var T = K.theme(), s = '', ord = K.ord('agc', 4);
      PA = K.plot({ w: W, h: 250, m: { l: 62, r: 20, t: 36, b: 44 }, x: { min: 10, max: 70, ticks: [10, 20, 30, 40, 50, 60, 70], label: '채널 (왼쪽 = Base·고음, 오른쪽 = Apex·저음)' }, y: { min: 0, max: Math.max.apply(null, Array.from(imp[0])) * 1.12, ticks: 4, fmt: K.fmt.fix(2), label: 'AGC 상태 (입력 1 기준)' } });
      s += PA.frame + K.text(PA.px0, 20, '실험 1 — 채널 40에만 일정한 입력을 넣었을 때 AGC 상태가 옆 칸으로 번진 모양', { size: 12.5, weight: 650, fill: T.ink });
      for (var k = 3; k >= 1; k--) s += PA.line(xs, Array.from(imp[k]), { color: ord[3 - k], width: 1.5 });
      s += PA.line(xs, Array.from(imp[0]), { color: T.agc, width: 2.8 });
      s += PA.vline(40, { color: T.ink3, dash: '2 3' }) + K.text(PA.X(40) + 5, PA.py0 + 12, '입력을 넣은 채널 40', { size: 10.5 });
      s += K.arrow([[PA.X(40) - 8, PA.Y(imp[0][39] * 0.55)], [PA.X(imp.centroid) - 46, PA.Y(imp[0][39] * 0.55)]], { color: T.ink, width: 1.6 });
      s += K.label(PA.X(imp.centroid) - 52, PA.Y(imp[0][39] * 0.55) + 4, '기저부 쪽으로 더 멀리', { size: 11.5, weight: 650, anchor: 'end' });
      s += K.legend(PA.px1 - 160, PA.py0 + 14, [{ label: 'b = 1단 출력', color: T.agc, width: 2.8 }, { label: '2단 상태', color: ord[2], width: 1.6 }, { label: '3단 상태', color: ord[1], width: 1.6 }, { label: '4단 상태', color: ord[0], width: 1.6 }], { dir: 'col' });

      PB = K.plot({ w: W, y0: 262, h: 338, m: { l: 62, r: 20, t: 40, b: 84 }, x: { min: 1, max: 71, ticks: LAB.chTicks }, y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], label: '평균 NAP (입력) · b (출력)' } });
      s += PB.frame + LAB.placeAxis(PB) + K.text(PB.px0, PB.py0 - 14, '실험 2 — 진짜 소리를 넣은 전체 모델: AGC의 입력(평균 NAP)과 출력(b)', { size: 12.5, weight: 650, fill: T.ink });
      var cp = runs[0], un = runs[1];
      s += PB.area(xs, cp.nap, 0, { color: T.ihc, opacity: 0.1 }) + PB.line(xs, cp.nap, { color: T.ihc, width: 1.8 });
      s += PB.line(xs, un.b, { color: T.agc, width: 1.8, dash: '5 4' });
      s += PB.line(xs, cp.b, { color: T.agc, width: 2.8 });
      var pn = peakOf(cp.nap), pb = peakOf(cp.b);
      if (st.stim === 'tone') {
        s += K.dot(PB.X(pb + 1), PB.Y(cp.b[pb]), T.agc);
        s += K.label(PB.X(pb + 1) - 10, PB.Y(cp.b[pb]) - 10, 'b 최대: 채널 ' + (pb + 1), { size: 11.5, weight: 650, anchor: 'end' });
        s += K.dot(PB.X(pn + 1), PB.Y(cp.nap[pn]), T.ihc);
        s += K.label(PB.X(pn + 1) + 10, PB.Y(cp.nap[pn]) - 8, 'NAP 최대: 채널 ' + (pn + 1), { size: 11.5, weight: 650 });
      }
      s += K.legend(PB.px0 + 10, PB.py0 + 14, [{ label: '평균 NAP (결합 있음)', color: T.ihc }, { label: 'b — 옆 채널 결합 있음 (CARFAC)', color: T.agc, width: 2.8 }, { label: 'b — 결합 끔: 채널마다 따로', color: T.agc, dash: '5 4' }], { dir: 'col' });
      stage.setBase(s); stage.setDyn('');
      if (st.stim === 'tone') note.textContent = '순음 하나만 넣어도 b는 넓게, 그리고 기저부(고음) 쪽으로 치우쳐 퍼집니다: 응답이 가장 큰 곳은 채널 ' + (pn + 1) + '인데 b가 가장 큰 곳은 채널 ' + (pb + 1) + '. 실험 1의 무게중심도 채널 40에서 ' + imp.centroid.toFixed(1) + '로 옮겨 갑니다.';
      else {
        var r = function (a) { var hi = Math.max(a[35], a[36], a[37], a[38]), lo = Math.min(a[38], a[39], a[40], a[41]); return hi - lo; };
        note.textContent = '결합을 끄면(점선) b가 스펙트럼의 봉우리·골을 그대로 따라가서 봉우리만 골라 누릅니다. 결합하면(굵은 선) 이웃 채널의 이득이 비슷해져 봉우리와 골의 상대적 차이, 즉 음색 대비가 보존됩니다.';
      }
    }
    stage.onPointer(function (p) {
      if (!runs || !PB || !p.inside || !PB.inside(p.x, p.y)) { stage.setDyn(''); return; }
      var T = K.theme(), c = Math.max(0, Math.min(n - 1, Math.round(PB.invX(p.x)) - 1));
      stage.setDyn(K.crosshair(PB, c + 1, [{ label: '평균 NAP', value: runs[0].nap[c].toFixed(2), color: T.ihc, y: runs[0].nap[c] }, { label: 'b (결합)', value: runs[0].b[c].toFixed(2), color: T.agc, y: runs[0].b[c] }, { label: 'b (결합 끔)', value: runs[1].b[c].toFixed(2), color: T.agc, dash: '5 4', y: runs[1].b[c] }], '채널 ' + (c + 1) + ' · CF ' + K.fmt.hzLong(cf[c])));
    });
    api.redraw = draw; calcA(); calcB(); draw();
  });

  /* ---------- binaural coupling keeps the level difference ---------- */

  K.fig('binaural', function (api) {
    var W = 880, H = 400, st = { ild: 12, level: 60, busy: false }, token = 0;
    var ctl = api.controls();
    ctl.slider({ id: 'ild', label: '왼쪽 귀가 더 큰 정도 (ILD)', min: 0, max: 24, step: 2, value: st.ild, fmt: function (v) { return v + ' dB'; }, on: function (v) { st.ild = v; calc(); } });
    ctl.slider({ id: 'level', label: '왼쪽 귀 레벨', min: 40, max: 90, step: 10, value: st.level, fmt: function (v) { return v + ' dB'; }, on: function (v) { st.level = v; calc(); } });
    var stage = api.stage(W, H), note = api.note(), res = null, xs = [], ch;
    for (ch = 0; ch < n; ch++) xs.push(ch + 1);
    function calc() {
      var my = ++token; st.busy = true; draw();
      K.later(function () {
        if (my !== token) return;
        var xl = LAB.tone(1000, st.level, 0.6), xr = LAB.tone(1000, st.level - st.ild, 0.6), N = xl.length, from = N - Math.round(0.1 * fs);
        res = [0, 1].map(function (mix) {
          var R = LAB.run([xl, xr], { mixScale: mix, allEars: true, keep: { bm: true } }), lv = [-1e9, -1e9];
          for (var e = 0; e < 2; e++) for (var c = 28; c < 46; c++) lv[e] = Math.max(lv[e], C.db(C.rms(R.bm[e], from, N, n, c)));
          return { out: lv[0] - lv[1], bL: Array.from(R.state.ears[0].agc[0].mem), bR: Array.from(R.state.ears[1].agc[0].mem) };
        });
        st.busy = false; draw();
      });
    }
    function draw() {
      var T = K.theme(), s = '';
      s += K.text(30, 24, '좌우 레벨 차이가 달팽이관을 지난 뒤 얼마나 남는가 (1 kHz 순음)', { size: 12.5, weight: 650, fill: T.ink });
      var bars = [['입력: 두 귀에 들어간 소리의 차이', st.ild, T.ink2], ['출력: 두 귀의 AGC가 따로 놀 때', res ? res[0].out : 0, T.ink3], ['출력: 느린 3개 단을 서로 섞을 때 (CARFAC)', res ? res[1].out : 0, T.agc]];
      var x0 = 30, bw = 330, sc = bw / 24;
      bars.forEach(function (b, i) {
        var y = 58 + i * 62;
        s += K.text(x0, y, b[0], { size: 11.5, fill: T.ink });
        s += K.rect(x0, y + 10, bw, 14, { r: 4, fill: T.surface2 });
        s += K.rect(x0, y + 10, Math.max(1, Math.min(bw, b[1] * sc)), 14, { r: 4, fill: b[2] });
        s += K.text(x0 + bw + 10, y + 22, (res || i === 0) ? b[1].toFixed(1) + ' dB' : '…', { size: 13, weight: 650, fill: T.ink, nums: true });
      });
      for (var t = 0; t <= 24; t += 6) { s += K.line(x0 + t * sc, 248, x0 + t * sc, 252, { color: T.axis }); s += K.text(x0 + t * sc, 266, String(t), { size: 10.5, anchor: 'middle', nums: true }); }
      s += K.line(x0, 248, x0 + bw, 248, { color: T.axis }) + K.text(x0 + bw / 2, 284, '좌우 레벨 차이 (dB)', { size: 11, anchor: 'middle' });
      s += K.text(x0, 322, '각 귀의 AGC 상태를 두 귀 평균 쪽으로 조금씩 당깁니다:', { size: 11 });
      s += K.text(x0, 340, '반대쪽 귀 25% + 내 쪽 75% (가장 빠른 1단은 섞지 않음)', { size: 11 });
      var P = K.plot({ w: 430, x0: 450, h: H, m: { l: 52, r: 18, t: 44, b: 46 }, x: { min: 15, max: 55, ticks: [20, 30, 40, 50], label: '채널' }, y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], label: '피드백 b' } });
      s += P.frame + K.text(P.px0, 24, '두 귀의 b: 섞으면 서로 가까워진다', { size: 12.5, weight: 650, fill: T.ink });
      if (res) {
        s += P.line(xs, res[0].bL, { color: T.ink3, width: 1.6 }) + P.line(xs, res[0].bR, { color: T.ink3, width: 1.6, dash: '5 4' });
        s += P.line(xs, res[1].bL, { color: T.agc, width: 2.6 }) + P.line(xs, res[1].bR, { color: T.agc, width: 2.6, dash: '5 4' });
      }
      s += K.legend(P.px0 + 8, P.py0 + 14, [{ label: '왼쪽(큰 쪽) · 결합', color: T.agc, width: 2.6 }, { label: '오른쪽 · 결합', color: T.agc, width: 2.6, dash: '5 4' }, { label: '왼쪽 · 따로', color: T.ink3 }, { label: '오른쪽 · 따로', color: T.ink3, dash: '5 4' }], { dir: 'col' });
      stage.setBase(s);
      note.textContent = st.busy ? '계산 중… 두 귀 모델을 결합 없이 한 번, 결합해서 한 번 돌립니다.' : (res ? '입력에서 ' + st.ild + ' dB였던 좌우 차이가, 귀마다 따로 압축하면 ' + res[0].out.toFixed(1) + ' dB로 줄고, 두 귀의 이득을 묶으면 ' + res[1].out.toFixed(1) + ' dB가 남습니다. 절대 음량은 강하게 누르면서 좌우 차이(ILD)는 덜 누르는 셈입니다.' : '');
    }
    api.redraw = draw; draw(); calc();
  });
}(typeof self !== 'undefined' ? self : this));
