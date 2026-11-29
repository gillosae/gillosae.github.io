/* figs-5.js — §5 DIHC: the four steps on one waveform, the sigmoid, the reservoir, synchrony loss. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, fs = LAB.fs, I = D.ihc;

  // Stand-alone digital inner hair cell (same update equations as the model's DIHC).
  function ihcRun(x) {
    var N = x.length, o = { hp: new Float32Array(N), g: new Float32Array(N), v: new Float32Array(N), y: new Float32Array(N), nap: new Float32Array(N) };
    var ac = 0, cap = I.restCap, l1 = I.restOut, l2 = I.restOut;
    for (var i = 0; i < N; i++) {
      var h = x[i] - ac; ac += I.acCoeff * h;
      var g = C.detect(h), y = g * cap;
      o.hp[i] = h; o.g[i] = g; o.v[i] = cap; o.y[i] = y;
      cap = cap - y * I.outRate + (1 - cap) * I.inRate;
      l1 += I.lpfCoeff * (y - l1); l2 += I.lpfCoeff * (l1 - l2);
      o.nap[i] = l2;
    }
    return o;
  }

  /* ---------- the four steps, one waveform ---------- */

  K.fig('ihc', function (api) {
    var W = 880, H = 610, st = { f: 500, A: 1, dc: false };
    var ctl = api.controls();
    ctl.slider({ id: 'f', label: '기저막 진동의 주파수', min: 100, max: 6000, log: true, value: st.f, fmt: K.fmt.hzLong, on: function (v) { st.f = v; calc(); draw(); } });
    ctl.slider({ id: 'A', label: '진폭 (BM 단위)', min: 0.03, max: 6, log: true, value: st.A, fmt: function (v) { return v.toFixed(2); }, on: function (v) { st.A = v; calc(); draw(); } });
    ctl.check({ id: 'dc', label: '느린 쏠림(DC) 섞기', value: false, on: function (v) { st.dc = v; calc(); draw(); } });
    var stage = api.stage(W, H), x, o, N, ts, plots = [];
    var T0 = 0.008, T1 = 0.048, TT = 0.07;

    function calc() {
      N = Math.round(TT * fs); x = new Float32Array(N); ts = new Float32Array(N);
      var n0 = Math.round(T0 * fs), n1 = Math.round(T1 * fs), r = Math.round(0.0015 * fs);
      for (var i = 0; i < N; i++) {
        ts[i] = i / fs * 1000;
        if (i >= n0 && i < n1) { var e = K.dsp.ramp(i - n0, n1 - n0, r); x[i] = e * (st.A * Math.sin(2 * Math.PI * st.f * (i - n0) / fs) + (st.dc ? 0.6 * st.A : 0)); }
      }
      o = ihcRun(x);
    }
    function draw() {
      var T = K.theme(), s = '', left = 250, i;
      var rows = [
        { h: 140, title: '① 고역통과 (~20 Hz)', sub: ['들리지 않는 초저주파와', 'DC 쏠림을 뺍니다.', '(와우공이 하던 일)'], ymin: -1, ymax: 1, auto: true },
        { h: 138, title: '② 시그모이드 NLF', sub: ['한 방향 자동문: 음(−)은 닫고', '양(+)은 0~1로 포화.', '조용해도 살짝 열려 있음.'], ymin: 0, ymax: 1 },
        { h: 138, title: '③ 적응형 저장소', sub: ['물총: 0.5 ms 만에 쏘고', '10 ms에 걸쳐 재충전.', '출력 y = g × 수위 v'], ymin: 0, ymax: 1 },
        { h: 164, title: '④ 2단 저역통과 (80 µs ×2)', sub: ['약 2 kHz 이상의 잔떨림을', '뭉갭니다 → 최종 NAP.'], ymin: 0, ymax: 0.5, auto: true }
      ];
      var y0 = 14;
      plots = [];
      rows.forEach(function (r, k) {
        var ymin = r.ymin, ymax = r.ymax;
        if (k === 0) { var mx = 0.05; for (i = 0; i < N; i++) mx = Math.max(mx, Math.abs(x[i]), Math.abs(o.hp[i])); ymin = -mx * 1.1; ymax = mx * 1.1; }
        if (k === 3) { var my = 0.03; for (i = 0; i < N; i++) my = Math.max(my, o.y[i]); ymax = my * 1.1; }
        var last = k === rows.length - 1;
        var P = K.plot({ w: W - left, x0: left, y0: y0, h: r.h, m: { l: 46, r: 18, t: 24, b: last ? 40 : 10 }, x: { min: 0, max: TT * 1000, ticks: [0, 10, 20, 30, 40, 50, 60, 70], labels: last, label: last ? '시간 (ms)' : '' }, y: { min: ymin, max: ymax, ticks: (k === 1 || k === 2) ? [0, 0.5, 1] : 3, fmt: function (v) { return String(parseFloat(v.toPrecision(2))); } } });
        plots.push(P);
        s += P.frame;
        s += K.text(16, y0 + 38, r.title, { size: 13, weight: 700, fill: T.ink });
        r.sub.forEach(function (line, j) { s += K.text(16, y0 + 58 + j * 16, line, { size: 11 }); });
        if (k === 0) {
          s += P.hline(0, { color: T.ink3 });
          s += P.line(ts, x, { color: T.ink3, width: 1.4 }) + P.line(ts, o.hp, { color: T.car, width: 1.8 });
          s += K.legend(P.px1 - 196, P.py0 - 7, [{ label: '기저막 파형 y', color: T.ink3, width: 1.6 }, { label: '통과 후 x', color: T.car }]);
        } else if (k === 1) {
          s += P.line(ts, o.g, { color: T.ihc, width: 1.8 });
          s += P.hline(C.detect(0), { color: T.ink3, dash: '2 3' });
          s += K.text(P.px1 - 4, P.Y(C.detect(0)) - 5, '쉬는 값 ' + C.detect(0).toFixed(3) + ' (자발 발화)', { size: 10.5, anchor: 'end' });
          s += K.text(P.px0, P.py0 - 7, '전도도 g', { size: 10.5 });
        } else if (k === 2) {
          s += P.area(ts, o.v, 0, { color: T.ihc, opacity: 0.16 }) + P.line(ts, o.v, { color: T.ihc, width: 2 });
          s += K.text(P.px0, P.py0 - 7, '저장소 수위 v', { size: 10.5 });
        } else {
          s += P.line(ts, o.y, { color: T.ihc, width: 1.1, opacity: 0.55 }) + P.line(ts, o.nap, { color: T.ihc, width: 2.4 });
          s += K.legend(P.px1 - 196, P.py0 - 7, [{ label: 'y = g·v', color: T.ihc, width: 1.2 }, { label: 'NAP (LPF 후)', color: T.ihc, width: 2.6 }]);
        }
        if (k < rows.length - 1) s += K.arrow([[120, y0 + r.h - 14], [120, y0 + r.h + 10]], { color: T.ihc, width: 1.8 });
        y0 += r.h;
      });
      stage.setBase(s); stage.setDyn('');
    }
    stage.onPointer(function (p) {
      if (!plots.length || !p.inside || p.x < plots[0].px0 || p.x > plots[0].px1) { stage.setDyn(''); return; }
      var T = K.theme(), ms = plots[0].invX(p.x), i = Math.max(0, Math.min(N - 1, Math.round(ms / 1000 * fs)));
      var s = K.line(p.x, plots[0].py0, p.x, plots[3].py1, { color: T.ink3 });
      var vals = [[ms.toFixed(1) + ' ms · x', o.hp[i], plots[0], T.car], ['g', o.g[i], plots[1], T.ihc], ['v', o.v[i], plots[2], T.ihc], ['NAP', o.nap[i], plots[3], T.ihc]];
      vals.forEach(function (q) {
        s += K.dot(p.x, q[2].Y(q[1]), q[3], 4);
        var flip = p.x > plots[0].px1 - 110;
        s += K.label(p.x + (flip ? -9 : 9), q[2].Y(q[1]) - 7, q[0] + ' = ' + K.fmt.sig(q[1]), { size: 11.5, weight: 650, anchor: flip ? 'end' : 'start' });
      });
      stage.setDyn(s);
    });
    api.redraw = draw; calc(); draw();
  });

  /* ---------- the detection nonlinearity ---------- */

  K.fig('sigmoid', function (api) {
    var W = 880, H = 380, st = { A: 0.5 };
    var ctl = api.controls();
    ctl.slider({ id: 'A', label: '입력 진폭', min: 0.02, max: 6, log: true, value: st.A, fmt: function (v) { return v.toFixed(2); }, on: function (v) { st.A = v; draw(); } });
    var stage = api.stage(W, H), amps = [], means = [], k;
    for (k = 0; k <= 60; k++) { var A = 0.01 * Math.pow(1000, k / 60); amps.push(A); means.push(meanResp(A)); }
    function meanResp(A) { var m = 0; for (var j = 0; j < 96; j++) m += C.detect(A * Math.sin(2 * Math.PI * j / 96)); return m / 96; }
    function draw() {
      var T = K.theme(), s = '', i;
      var P = K.plot({ w: 400, h: H, m: { l: 52, r: 14, t: 36, b: 44 }, x: { min: -1, max: 4, ticks: [-1, 0, 1, 2, 3, 4], label: '털다발 변위 x (HPF 통과 후)' }, y: { min: 0, max: 1.15, ticks: [0, 0.25, 0.5, 0.75, 1], label: '전도도 g' } });
      s += P.frame + K.text(P.px0, 20, '검출 비선형: g = u³ / (u³ + u² + 0.1),  u = max(0, x + 0.175)', { size: 12, weight: 650, fill: T.ink });
      s += P.fn(function (x) { return Math.max(0, x); }, { color: T.ink3, width: 1.5, dash: '5 4' });
      s += P.fn(function (x) { return 1 / (1 + Math.exp(-(x - 1.2) * 2.6)); }, { color: T.ink3, width: 1.5 });
      s += P.fn(C.detect, { color: T.ihc, width: 2.8, n: 400 });
      s += K.dot(P.X(0), P.Y(C.detect(0)), T.ihc);
      s += K.label(P.X(0) - 9, P.Y(C.detect(0)) - 9, '쉬는 점 g(0) = ' + C.detect(0).toFixed(3), { size: 11, anchor: 'end' });
      s += K.line(P.X(-st.A), P.py1 + 2, P.X(Math.min(4, st.A)), P.py1 + 2, { color: T.car, width: 4, cap: 'round' });
      s += K.legend(P.px1 - 196, P.py1 - 62, [{ label: 'CARFAC의 유리함수 시그모이드', color: T.ihc, width: 2.8 }, { label: '로지스틱 시그모이드', color: T.ink3, width: 1.6 }, { label: '반파 정류기', color: T.ink3, dash: '5 4', width: 1.6 }], { dir: 'col' });

      // right top: output waveform for the chosen amplitude
      var N = 240, ts = [], xin = [], g = [], mean = 0;
      for (i = 0; i <= N; i++) { var t = 2 * i / N, xv = st.A * Math.sin(2 * Math.PI * t), gv = C.detect(xv); ts.push(t); xin.push(xv); g.push(gv); if (i < N / 2) mean += gv; }
      mean /= (N / 2);
      var P2 = K.plot({ w: 480, x0: 400, h: 204, m: { l: 52, r: 16, t: 36, b: 50 }, x: { min: 0, max: 2, ticks: [0, 0.5, 1, 1.5, 2], fmt: function (v) { return v + ''; } }, y: { min: 0, max: 1.05, ticks: [0, 0.5, 1] } });
      s += P2.frame + K.text(P2.px0, 20, '진폭 ' + st.A.toFixed(2) + '인 사인파가 들어오면 — 평균 ' + mean.toFixed(3), { size: 12, weight: 650, fill: T.ink });
      var sc = 0.5 / Math.max(st.A, 0.5);
      s += P2.line(ts, xin.map(function (v) { return 0.5 + v * sc * 0.9; }), { color: T.car, width: 1.2, opacity: 0.6 });
      s += P2.line(ts, g, { color: T.ihc, width: 2.4 });
      s += P2.hline(mean, { color: T.ink2, dash: '5 4', width: 1.5 });
      s += K.legend(P2.px0, P2.py1 + 40, [{ label: '입력(모양만)', color: T.car, width: 1.4 }, { label: '전도도 g', color: T.ihc }, { label: '평균', color: T.ink2, dash: '5 4' }]);

      // right bottom: mean response vs amplitude
      var P3 = K.plot({ w: 480, x0: 400, y0: 212, h: 168, m: { l: 52, r: 16, t: 26, b: 44 }, x: { min: 0.01, max: 10, log: true, ticks: [0.01, 0.1, 1, 10], fmt: String, label: '입력 진폭 (로그)' }, y: { min: 0, max: 0.55, ticks: [0, 0.25, 0.5], label: '평균 g' } });
      s += P3.frame + K.text(P3.px0, P3.py0 - 8, '평균 응답: 문턱 아래에선 납작, 약 0.1부터 오르고, 2 근처에서 포화', { size: 12, weight: 650, fill: T.ink });
      s += P3.line(amps, means, { color: T.ihc, width: 2.4 });
      s += P3.hline(C.detect(0) * 1.2, { color: T.ink3, dash: '2 3' });
      s += K.text(P3.px1 - 4, P3.Y(C.detect(0) * 1.2) - 5, '쉬는 값 + 20% = 평균 응답 문턱', { size: 10.5, anchor: 'end' });
      s += P3.vline(st.A, { color: T.ink3 }) + K.dot(P3.X(st.A), P3.Y(meanResp(st.A)), T.ihc, 5);
      stage.setBase(s);
    }
    api.redraw = draw; draw();
  });

  /* ---------- reservoir adaptation: tone bursts in 6 dB steps ---------- */

  K.fig('res', function (api) {
    var W = 880, H = 430, st = { f: 300 };
    var ctl = api.controls();
    ctl.seg({ id: 'f', label: '버스트 주파수', value: 300, options: [[300, '300 Hz (미세 파형이 살아남음)'], [3000, '3 kHz (포락선만 남음)']], on: function (v) { st.f = v; calc(); draw(); } });
    var stage = api.stage(W, H), x, o, N, ts, amps = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2], P1, P2, P3;
    function calc() {
      var per = 0.04, on = 0.02, r = Math.round(0.001 * fs);
      N = Math.round(per * amps.length * fs); x = new Float32Array(N); ts = new Float32Array(N);
      for (var i = 0; i < N; i++) ts[i] = i / fs * 1000;
      amps.forEach(function (A, k) {
        var n0 = Math.round((k * per + 0.006) * fs), n1 = n0 + Math.round(on * fs);
        for (var i2 = n0; i2 < n1; i2++) x[i2] = A * K.dsp.ramp(i2 - n0, n1 - n0, r) * Math.sin(2 * Math.PI * st.f * (i2 - n0) / fs);
      });
      o = ihcRun(x);
    }
    function draw() {
      var T = K.theme(), s = '', xt = [0, 40, 80, 120, 160, 200, 240, 280];
      P1 = K.plot({ w: W, h: 124, m: { l: 58, r: 18, t: 44, b: 10 }, x: { min: 0, max: 280, ticks: xt, labels: false }, y: { min: -3.4, max: 3.4, ticks: [-3, 0, 3], label: '입력 x' } });
      s += P1.frame + K.text(P1.px0, 16, '20 ms 톤버스트 7개 — 진폭을 6 dB(2배)씩 올립니다 (숫자 = 진폭, 0.1이 평균 응답 문턱)', { size: 12.5, weight: 650, fill: T.ink });
      s += P1.line(ts, x, { color: T.car, width: 1.2 });
      amps.forEach(function (A, k) { s += K.text(P1.X(k * 40 + 16), P1.py0 - 6, String(A), { size: 11, anchor: 'middle', nums: true, fill: T.ink }); });
      P2 = K.plot({ w: W, y0: 124, h: 176, m: { l: 58, r: 18, t: 28, b: 10 }, x: { min: 0, max: 280, ticks: xt, labels: false }, y: { min: 0, max: 0.36, ticks: [0, 0.1, 0.2, 0.3], label: 'NAP 출력', fmt: K.fmt.fix(1) } });
      s += P2.frame + P2.line(ts, o.nap, { color: T.ihc, width: 1.8 });
      s += P2.hline(I.restOut, { color: T.ink3, dash: '2 3' }) + P2.hline(1 / I.c, { color: T.ink3, dash: '2 3' });
      s += K.text(P2.px0, P2.py0 - 9, '점선 두 줄: 쉬는 출력 ' + I.restOut.toFixed(3) + ' · 평균 출력의 상한 1/20 (저장소가 다시 차는 속도가 한계)', { size: 10.5 });
      P3 = K.plot({ w: W, y0: 300, h: 130, m: { l: 58, r: 18, t: 10, b: 42 }, x: { min: 0, max: 280, ticks: xt, label: '시간 (ms)' }, y: { min: 0, max: 0.7, ticks: [0, 0.3, 0.6], label: '저장소 수위 v', fmt: K.fmt.fix(1) } });
      s += P3.frame + P3.area(ts, o.v, 0, { color: T.ihc, opacity: 0.16 }) + P3.line(ts, o.v, { color: T.ihc, width: 1.8 });
      s += K.label(P2.X(213), P2.py0 + 14, '시작 순간에만 치솟고 곧 가라앉음', { size: 11.5, weight: 650 });
      s += K.label(P2.X(213), P2.py0 + 30, '= onset 강조', { size: 11.5, weight: 650 });
      stage.setBase(s); stage.setDyn('');
    }
    stage.onPointer(function (p) {
      if (!o || !p.inside || p.x < P1.px0 || p.x > P1.px1) { stage.setDyn(''); return; }
      var T = K.theme(), ms = P1.invX(p.x), i = Math.max(0, Math.min(N - 1, Math.round(ms / 1000 * fs)));
      var s = K.line(p.x, P1.py0, p.x, P3.py1, { color: T.ink3 }), flip = p.x > P1.px1 - 120;
      [['NAP', o.nap[i], P2], ['v', o.v[i], P3]].forEach(function (q) {
        s += K.dot(p.x, q[2].Y(q[1]), T.ihc, 4);
        s += K.label(p.x + (flip ? -9 : 9), q[2].Y(q[1]) - 7, q[0] + ' = ' + q[1].toFixed(3), { size: 11.5, weight: 650, anchor: flip ? 'end' : 'start' });
      });
      s += K.label(p.x, P3.py1 - 6, ms.toFixed(1) + ' ms', { size: 11, anchor: 'middle' });
      stage.setDyn(s);
    });
    api.redraw = draw; calc(); draw();
  });

  /* ---------- how much fine structure survives the two smoothing stages ---------- */

  K.fig('sync', function (api) {
    var W = 880, H = 300, stage = api.stage(W, H), P;
    var a = I.lpfCoeff;
    function lpfDb(f) { var w = 2 * Math.PI * f / fs, re = 1 - (1 - a) * Math.cos(w), im = (1 - a) * Math.sin(w); return 2 * 10 * Math.log10(a * a / (re * re + im * im)); }
    function draw() {
      var T = K.theme(), s = '';
      P = K.plot({ w: W, h: H, m: { l: 62, r: 20, t: 34, b: 44 }, x: { min: 100, max: 10000, log: true, ticks: [100, 200, 500, 1000, 2000, 5000, 10000], label: '주파수 (Hz)', grid: true }, y: { min: -36, max: 3, ticks: [-36, -24, -12, -6, 0], label: '남는 미세 떨림 (dB)' } });
      s += P.frame + K.text(P.px0, 20, '2단 LPF(80 µs × 2)의 주파수 응답 — 파형의 잔떨림이 얼마나 남는가', { size: 12.5, weight: 650, fill: T.ink });
      s += P.fn(lpfDb, { color: T.ihc, width: 2.6 });
      s += P.vline(2000, { color: T.ink3, dash: '2 3' });
      s += K.label(P.X(2000) + 8, P.Y(lpfDb(2000)) - 8, '2 kHz: ' + lpfDb(2000).toFixed(1) + ' dB', { size: 11.5, weight: 650 });
            s += K.text(P.px0 + 12, P.py1 - 12, '저주파: 파형의 한 주기 한 주기가 그대로 전달 (위상 동기)', { size: 11 });
      s += K.text(P.px1 - 8, P.py0 + 40, '고주파: 포락선과 onset만 전달', { size: 11, anchor: 'end' });
      stage.setBase(s); stage.setDyn('');
    }
    stage.onPointer(function (p) {
      if (!P || !p.inside || !P.inside(p.x, p.y)) { stage.setDyn(''); return; }
      var f = P.invX(p.x);
      stage.setDyn(K.crosshair(P, f, [{ label: '남는 떨림', value: lpfDb(f).toFixed(1) + ' dB', color: K.theme().ihc, y: lpfDb(f) }], K.fmt.hzLong(f)));
    });
    api.redraw = draw; draw();
  });
}(typeof self !== 'undefined' ? self : this));
