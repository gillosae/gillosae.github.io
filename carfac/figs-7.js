/* figs-7.js — §7 the life of one sample, the four-layer pipeline, and the stabilized auditory image. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, n = LAB.n, cf = LAB.cf, fs = LAB.fs;

  /* ---------- step the real model one sample at a time ---------- */

  K.fig('life', function (api) {
    var W = 880, H = 600, st = { ch: 40, t: 0 }, S, hist, last = null, loop, HN = 240;
    var ctl = api.controls();
    ctl.button({ id: 'one', label: '한 샘플 진행', kind: 'primary', on: function () { step(1); draw(); } });
    ctl.button({ id: 'eight', label: '8샘플 진행', on: function () { step(8); draw(); } });
    var auto = ctl.button({ id: 'auto', label: '자동 재생', on: function () { auto.setLabel(loop.toggle() ? '멈춤' : '자동 재생'); } });
    ctl.button({ id: 'reset', label: '처음부터', kind: 'ghost', on: function () { reset(); draw(); } });
    ctl.slider({ id: 'ch', label: '지켜볼 채널', min: 1, max: 71, step: 1, value: st.ch, fmt: function (v) { return v + ' (CF ' + K.fmt.hzLong(cf[v - 1]) + ')'; }, on: function (v) { st.ch = Math.round(v); reset(); draw(); } });
    var stage = api.stage(W, H);
    var sr = api.srNote();
    var amp = LAB.amp(60), buf = new Float32Array(1);

    function reset() {
      S = C.init(D, 1); st.t = 0; last = null;
      hist = { y: [], nap: [], b: [] };
      step(1);
    }
    function step(k) {
      var ch = st.ch - 1;
      for (var i = 0; i < k; i++) {
        buf[0] = amp * Math.sin(2 * Math.PI * 1000 * st.t / fs);
        var R = C.run(D, S, buf, { keep: {}, probe: [ch] }), p = R.probe[0], e = S.ears[0];
        last = { xin: buf[0], v: p.v[0], nlf: p.nlf[0], b: p.b[0], r: p.r[0], X: p.x[0], U: e.z1[ch], V: e.z2[ch], y: p.bm[0], hp: p.hp[0], g: p.cond[0], cap: e.cap[ch], nap: p.nap[0], phase: e.agc[0].phase, bNew: e.agc[0].mem[ch], updated: R.bCount > 0 };
        hist.y.push(last.y); hist.nap.push(last.nap); hist.b.push(last.b);
        if (hist.y.length > HN) { hist.y.shift(); hist.nap.shift(); hist.b.shift(); }
        st.t++;
      }
    }
    function f4(v) { var a = Math.abs(v); return a === 0 ? '0' : (a < 1e-3 ? v.toExponential(2) : v.toFixed(a < 1 ? 4 : 3)); }
    function draw() {
      var T = K.theme(), s = '', L = last, i;
      // ---- code panel ----
      var cx = 16, cw = 400, lh = 17.2, top = 46;
      var blocks = [
        { key: 'ohc', title: '① DOHC — 이번 샘플의 반지름 정하기', lines: ['v = V − V_prev              # 칸의 "속도"', 'r = r1 + d_rz·(1 − b)·NLF(v)'] },
        { key: 'car', title: '② CAR — 71칸을 차례로 통과', lines: ['for k in 0..70:', '\u00a0\u00a0U, V = r·(a0·U − c0·V) + x,  r·(c0·U + a0·V)', '\u00a0\u00a0x = y[k] = g·(x + h·V)   # 다음 칸의 입력'] },
        { key: 'ihc', title: '③ DIHC — y를 NAP로', lines: ['hp   = y − lowpass20Hz(y)', 'cond = sigmoid(hp);  out = cond·res', 'res += (1 − res)/τ_in − out/τ_out', 'nap  = LPF(LPF(out))'] },
        { key: 'agc', title: '④ AGC — 8샘플에 한 번만', lines: ['acc += nap', 'if t % 8 == 7:  b = loop_filter(acc / 8)'] }
      ];
      s += K.text(cx, 24, '매 샘플마다 도는 한 바퀴 (의사코드)', { size: 12.5, weight: 650, fill: T.ink });
      var y = top;
      blocks.forEach(function (b, bi) {
        var h = 26 + b.lines.length * lh + 8, on = bi < 3 || (L && L.updated);
        s += K.rect(cx, y, cw, h, { r: 7, fill: T[b.key], fillOpacity: on ? 0.13 : 0.05, stroke: T[b.key], width: on ? 1.6 : 1, opacity: on ? 1 : 0.7 });
        s += K.text(cx + 12, y + 18, b.title, { size: 12, weight: 650, fill: T.ink });
        b.lines.forEach(function (ln, j) { var ind = ln.charAt(0) === '\u00a0'; s += K.text(cx + (ind ? 28 : 12), y + 38 + j * lh, ind ? ln.slice(2) : ln, { size: 10.8, mono: true, fill: T.ink }); });
        y += h + 8;
      });
      // AGC cadence: which of the 8 samples are we on
      if (L) {
        var ph = L.phase === 0 ? 8 : L.phase;
        for (i = 0; i < 8; i++) s += K.circle(cx + 20 + i * 18, y + 14, 6, { fill: i < ph ? T.agc : T.surface, stroke: T.agc, width: 1.5 });
        s += K.text(cx + 170, y + 18, L.updated ? '← 8개가 찼습니다: 이번 샘플에 b 갱신!' : '← AGC 누적 ' + ph + '/8', { size: 11.5, fill: T.ink, weight: L.updated ? 650 : 400 });
      }

      // ---- live values ----
      var vx = 440, vw = 424;
      s += K.text(vx, 24, '채널 ' + st.ch + ' (CF ' + K.fmt.hzLong(cf[st.ch - 1]) + ') · t = ' + (st.t - 1) + '번째 샘플 (' + ((st.t - 1) / fs * 1000).toFixed(2) + ' ms)' + (L ? ' · 입력 x[t] = ' + f4(L.xin) : ''), { size: 12.5, weight: 650, fill: T.ink });
      var cards = L ? [
        { key: 'ohc', title: '① DOHC', rows: [['속도 v', f4(L.v)], ['NLF(v)', f4(L.nlf)], ['피드백 b', f4(L.b)], ['반지름 r', L.r.toFixed(5)]] },
        { key: 'car', title: '② CAR 칸', rows: [['들어온 x', f4(L.X)], ['상태 U', f4(L.U)], ['상태 V', f4(L.V)], ['나간 y', f4(L.y)]] },
        { key: 'ihc', title: '③ DIHC', rows: [['HPF 후 hp', f4(L.hp)], ['전도도 cond', f4(L.g)], ['수위 res', f4(L.cap)], ['NAP', f4(L.nap)]] },
        { key: 'agc', title: '④ AGC', rows: [['누적', (L.phase === 0 ? 8 : L.phase) + ' / 8'], ['최근 갱신된 b', f4(L.bNew)], ['밀어줄 여유 1−b', f4(1 - L.b)], ['다음 갱신까지', ((8 - L.phase) % 8 || 8) + ' 샘플']] }
      ] : [];
      cards.forEach(function (c, k) {
        var bx = vx + (k % 2) * (vw / 2 + 4), by = 46 + Math.floor(k / 2) * 142, bw = vw / 2 - 4, bh = 132;
        s += K.rect(bx, by, bw, bh, { r: 7, fill: T[c.key], fillOpacity: 0.1, stroke: T[c.key], width: 1.4 });
        s += K.text(bx + 12, by + 20, c.title, { size: 12, weight: 650, fill: T.ink });
        c.rows.forEach(function (r, j) {
          s += K.text(bx + 12, by + 44 + j * 21, r[0], { size: 11 });
          s += K.text(bx + bw - 12, by + 44 + j * 21, r[1], { size: 12.5, anchor: 'end', mono: true, fill: T.ink, weight: 650 });
        });
      });

      // ---- history strips ----
      var strips = [['기저막 출력 y', hist.y, T.car, true], ['NAP', hist.nap, T.ihc, false], ['피드백 b', hist.b, T.agc, false]];
      strips.forEach(function (sp, k) {
        var py = 350 + k * 82, lo = 1e9, hi = -1e9, arr = sp[1], q;
        for (q = 0; q < arr.length; q++) { if (arr[q] < lo) lo = arr[q]; if (arr[q] > hi) hi = arr[q]; }
        if (sp[3]) { hi = Math.max(Math.abs(lo), Math.abs(hi), 0.01) * 1.1; lo = -hi; } else { lo = 0; hi = Math.max(hi, 0.03) * 1.1; }
        var P = K.plot({ w: vw + 12, x0: vx - 12, y0: py - 12, h: 86, m: { l: 62, r: 6, t: 14, b: k === 2 ? 26 : 8 }, x: { min: -HN, max: 0, ticks: [-240, -160, -80, 0], labels: k === 2, fmt: function (v) { return v === 0 ? '지금' : String(v); } }, y: { min: lo, max: hi, ticks: 2, fmt: function (v) { return String(parseFloat(v.toPrecision(2))); } } });
        s += P.frame;
        var xs = []; for (q = 0; q < arr.length; q++) xs.push(q - arr.length + 1);
        s += P.line(xs, arr, { color: sp[2], width: 1.8 });
        if (arr.length) s += K.dot(P.X(0), P.Y(arr[arr.length - 1]), sp[2], 4);
        s += K.text(P.px0 + 6, P.py0 + 11, sp[0], { size: 10.5, fill: T.ink });
      });
      s += K.text(vx + vw, 596, '최근 240샘플 (약 11 ms)', { size: 10.5, anchor: 'end' });
      stage.setBase(s);
      if (L) sr.textContent = '채널 ' + st.ch + ', ' + (st.t - 1) + '번째 샘플 (' + ((st.t - 1) / fs * 1000).toFixed(2) + ' ms): 반지름 r ' + L.r.toFixed(5) + ', 피드백 b ' + f4(L.b) + ', 나간 y ' + f4(L.y) + ', NAP ' + f4(L.nap) + ', AGC 누적 ' + (L.phase === 0 ? 8 : L.phase) + '/8' + (L.updated ? ', 이번 샘플에 b 갱신.' : '.');
    }
    api.redraw = draw;
    reset(); step(47); draw();          // open a little way in, so there is something to look at
    var acc = 0;
    loop = api.loop(function (dt) { acc += dt; if (acc > 0.12) { acc = 0; step(1); draw(); } }, { autoplay: false });
  });

  /* ---------- four layers of a machine-hearing system ---------- */

  K.fig('layers', function (api) {
    var W = 880, H = 250, stage = api.stage(W, H);
    function draw() {
      var T = K.theme(), s = '', y = 60, h = 96;
      var boxes = [
        { x: 86, w: 170, t: '1. 달팽이관 모델', sub: ['CARFAC', '비선형 필터 캐스케이드'], hl: true },
        { x: 296, w: 170, t: '2. 청각 이미지', sub: ['SAI (뇌간·중뇌)', '피크에 맞춰 정렬·누적'] },
        { x: 506, w: 170, t: '3. 특징 추출', sub: ['스펙트럼·피치그램·', '희소 코드 등'] },
        { x: 716, w: 148, t: '4. 머신러닝', sub: ['분류·검색·분리…', '(대뇌 피질의 일)'] }
      ];
      s += K.text(16, y + h / 2 + 4, '소리', { size: 12.5, weight: 650, fill: T.ink });
      s += K.arrow([[48, y + h / 2], [86, y + h / 2]], { color: T.ink2, width: 1.8 });
      boxes.forEach(function (b, i) {
        s += K.rect(b.x, y, b.w, h, { r: 8, fill: b.hl ? T.car : T.ink2, fillOpacity: b.hl ? 0.13 : 0.06, stroke: b.hl ? T.car : T.axis, width: 1.5 });
        s += K.text(b.x + b.w / 2, y + 28, b.t, { size: 13, weight: 700, fill: T.ink, anchor: 'middle' });
        b.sub.forEach(function (l, j) { s += K.text(b.x + b.w / 2, y + 52 + j * 17, l, { size: 11, anchor: 'middle' }); });
        if (i < 3) s += K.arrow([[b.x + b.w, y + h / 2], [boxes[i + 1].x, y + h / 2]], { color: T.ink2, width: 1.8 });
      });
      var outs = ['71채널 NAP', '채널 × 시간차 2D 이미지', '특징 벡터'];
      outs.forEach(function (o, i) { var mx = (boxes[i].x + boxes[i].w + boxes[i + 1].x) / 2; s += K.text(mx, y + h + 22, o, { size: 10.5, anchor: 'middle' }); s += K.line(mx, y + h / 2 + 5, mx, y + h + 9, { color: T.ink3, dash: '2 3' }); });
      s += K.text(86, 30, '이 페이지가 다룬 범위', { size: 11, fill: T.ink2 }) + K.line(86, 38, 256, 38, { color: T.car, width: 2 });
      s += K.text(86, 222, '아래 계층일수록 귀를 닮았고, 위 계층일수록 응용에 맞춰 바뀝니다. 미세 시간 구조는 1 → 2 계층 사이에서 쓰입니다.', { size: 11.5 });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
  });

  /* ---------- NAP → stabilized auditory image ---------- */

  K.fig('sai', function (api) {
    var W = 880, H = 650, st = { f0: 120, kind: 'vowel', tp: 0 }, loop, nap = null, N = 0, SA = null, token = 0;
    var ctl = api.controls();
    ctl.slider({ id: 'f0', label: '소리의 음높이 f₀', min: 80, max: 320, step: 5, value: st.f0, fmt: function (v) { return v + ' Hz (주기 ' + (1000 / v).toFixed(1) + ' ms)'; }, on: function (v) { st.f0 = v; calc(); } });
    ctl.seg({ id: 'kind', label: '소리', value: 'vowel', options: [['vowel', '모음 닮은 소리'], ['flat', '배음이 고른 소리']], on: function (v) { st.kind = v; calc(); } });
    ctl.play(function () { return loop; });
    var stage = api.stage(W, H), note = api.note();
    var WIN = Math.round(0.04 * fs), NX = 280;

    function calc() {
      var my = ++token;
      K.later(function () {
        if (my !== token) return;
        var dur = 0.46;
        var x = st.kind === 'vowel' ? LAB.vowel(st.f0, 60, dur) : LAB.vowel(st.f0, 60, dur, [[2500, 1e6, 1]]);
        var R = LAB.run(x, { keep: { nap: true } });
        nap = R.nap[0]; N = x.length;
        for (var i = 0; i < nap.length; i++) if (nap[i] < 0) nap[i] = 0;
        SA = C.sai(nap, N, n, { fs: fs, triggers: 2 });
        st.tp = SA.width + SA.segment * 8;
        draw();
      });
    }
    function draw() {
      if (!SA) { stage.setBase(K.text(30, 40, '계산 중…', { size: 13 })); return; }
      var T = K.theme(), s = '', seq = K.seqRamp('ihc'), left = 70, i, ch;
      var fi = Math.max(0, Math.min(SA.frames.length - 1, Math.floor((st.tp - SA.width) / SA.segment) - 1));
      var img = SA.frames[fi], Wl = SA.W;
      // ---- NAP, the last 40 ms ----
      var y1 = 40, h1 = 150, w1 = 790, t0 = Math.max(0, Math.round(st.tp) - WIN), bin = WIN / NX, mx = 1e-6;
      for (i = t0 * n; i < (t0 + WIN) * n && i < nap.length; i++) if (nap[i] > mx) mx = nap[i];
      s += K.text(left, y1 - 12, '달팽이관 출력 NAP — 최근 40 ms. 시간이 흐르면 무늬가 왼쪽으로 계속 흘러갑니다', { size: 12.5, weight: 650, fill: T.ink });
      s += K.heatImage(left, y1, w1, h1, NX, n, function (ix, iy) {
        var a = t0 + Math.floor(ix * bin), b = t0 + Math.floor((ix + 1) * bin), best = 0;
        for (var q = a; q < b; q++) { var v = nap[q * n + iy]; if (v > best) best = v; }
        return Math.sqrt(best / mx);
      }, seq, { smooth: true });
      s += K.rect(left, y1, w1, h1, { stroke: T.axis }) + LAB.chAxisV(left, y1, y1 + h1);
      [-40, -30, -20, -10, 0].forEach(function (ms) { var px = left + (ms + 40) / 40 * w1; s += K.line(px, y1 + h1, px, y1 + h1 + 4, { color: T.axis }); s += K.text(px, y1 + h1 + 17, ms === 0 ? '지금' : ms + ' ms', { size: 10.5, anchor: 'middle', nums: true }); });
      // trigger marks of the current frame for a few channels
      var tr = SA.triggers[fi];
      for (ch = 4; ch < n; ch += 6) for (i = 0; i < SA.nTrig; i++) {
        var tt = tr.trigs[ch * SA.nTrig + i];
        if (tt >= t0 && tt < t0 + WIN) s += K.circle(left + (tt - t0) / WIN * w1, y1 + (ch + 0.5) / n * h1, 3, { stroke: T.ink, width: 1.3, fill: 'none' });
      }
      s += K.text(left + w1, y1 - 12, '○ = 트리거로 뽑힌 피크', { size: 10.5, anchor: 'end' });

      // ---- SAI frame ----
      var y2 = 262, h2 = 150, w2 = 620, mx2 = 1e-6;
      for (i = 0; i < img.length; i++) if (img[i] > mx2) mx2 = img[i];
      var binL = Wl / NX;
      s += K.text(left, y2 - 12, 'SAI 한 프레임 — 채널마다 피크를 시간차 0에 맞춰 겹쳐 그린 그림. 거의 멈춰 보입니다', { size: 12.5, weight: 650, fill: T.ink });
      s += K.heatImage(left, y2, w2, h2, NX, n, function (ix, iy) {
        var a = Math.floor(ix * binL), b = Math.max(a + 1, Math.floor((ix + 1) * binL)), best = 0;
        for (var q = a; q < b; q++) { var v = img[iy * Wl + q]; if (v > best) best = v; }
        return Math.sqrt(best / mx2);
      }, seq, { smooth: true });
      s += K.rect(left, y2, w2, h2, { stroke: T.axis }) + LAB.chAxisV(left, y2, y2 + h2);
      function lagX(ms) { return left + (ms * fs / 1000 + SA.width - 1) / Wl * w2; }
      // row average = spectrum-like profile
      var prof = [], pm = 1e-9;
      for (ch = 0; ch < n; ch++) { var m = 0; for (i = 0; i < Wl; i++) m += img[ch * Wl + i]; m /= Wl; prof.push(m); if (m > pm) pm = m; }
      var rx = left + w2 + 22, rw = 148, dP = '';
      for (ch = 0; ch < n; ch++) dP += (ch ? 'L' : 'M') + K.num(rx + prof[ch] / pm * rw * 0.92) + ' ' + K.num(y2 + (ch + 0.5) / n * h2);
      s += K.line(rx, y2, rx, y2 + h2, { color: T.axis }) + K.path(dP + 'L' + K.num(rx) + ' ' + K.num(y2 + h2) + 'L' + K.num(rx) + ' ' + K.num(y2) + 'Z', { fill: T.ihc, fillOpacity: 0.14 }) + K.path(dP, { color: T.ihc, width: 2 });
      s += K.text(rx, y2 + h2 + 17, '가로 평균 = 스펙트럼(음색)', { size: 10.5 });
      // column average = pitch cue
      var y3 = 440, h3 = 150, col = [], lags = [], cm = 1e-9;
      for (i = 0; i < Wl; i++) { var a2 = 0; for (ch = 0; ch < n; ch++) a2 += img[ch * Wl + i]; col.push(a2 / n); lags.push((i - (SA.width - 1)) / fs * 1000); }
      // period = the shortest lag (2.6…13.5 ms) whose peak comes within 80% of the tallest one (avoids picking 2T, 3T…)
      var bestI = 0, bestV = -1, lo = Math.round(SA.width - 1 - 0.0135 * fs), hi2 = Math.round(SA.width - 1 - 0.0026 * fs), top = 0;
      for (i = lo; i < hi2; i++) if (col[i] > top) top = col[i];
      for (i = hi2 - 1; i > lo; i--) if (col[i] >= 0.8 * top && col[i] >= col[i - 1] && col[i] >= col[i + 1]) { bestI = i; bestV = col[i]; break; }
      if (bestV < 0) for (i = lo; i < hi2; i++) if (col[i] > bestV) { bestV = col[i]; bestI = i; }
      for (i = 0; i < Wl; i++) if (col[i] > cm) cm = col[i];
      var Tms = -lags[bestI];
      var P = K.plot({ w: left + w2 + 16, y0: y3 - 14, h: h3 + 60, m: { l: left, r: 16, t: 14, b: 46 }, x: { min: lags[0], max: lags[Wl - 1], ticks: [-25, -20, -15, -10, -5, 0], label: '트리거 기준 시간차 τ (ms)', fmt: String }, y: { min: 0, max: cm * 1.12, ticks: 2, labels: false, label: '세로 평균' } });
      s += P.frame + P.area(lags, col, 0, { color: T.ihc, opacity: 0.14 }) + P.line(lags, col, { color: T.ihc, width: 2 });
      for (var k = 1; k * Tms < 25.5; k++) {
        var lx = lagX(-k * Tms);
        s += K.line(lx, y2, lx, P.py1, { color: T.ink, width: 1, dash: '3 3', opacity: 0.7 });
        s += K.label(lx, y2 + h2 + 17, k === 1 ? 'T' : k + 'T', { size: 11, anchor: 'middle', weight: 650 });
      }
      s += K.dot(P.X(-Tms), P.Y(bestV), T.ihc);
      s += K.label(P.X(-Tms) + 9, P.Y(bestV) - 8, '간격 T = ' + Tms.toFixed(2) + ' ms → ' + (1000 / Tms).toFixed(0) + ' Hz', { size: 12, weight: 650 });
      s += K.text(rx, y3 + 56, '← 세로 평균: 봉우리 사이', { size: 10.5 }) + K.text(rx, y3 + 72, '간격이 곧 음높이의 주기 T', { size: 10.5 });
      s += K.text(rx, y3 + 100, 'SAI 프레임 ' + (fi + 1) + ' / ' + SA.frames.length, { size: 10.5, fill: T.ink3 });
      stage.setBase(s);
      note.textContent = '세로 평균에서 읽은 주기 ' + Tms.toFixed(2) + ' ms는 ' + (1000 / Tms).toFixed(0) + ' Hz — 슬라이더의 f₀ ' + st.f0 + ' Hz와 비교해 보세요. 위 그림(NAP)은 계속 흐르지만 가운데 그림(SAI)은 같은 자리에 머뭅니다.';
    }
    api.redraw = draw;
    draw(); calc();
    var acc = 0;
    loop = api.loop(function (dt) {
      if (!SA) return;
      acc += dt;
      if (acc < 0.07) return;
      st.tp += acc * fs * 0.03;      // slow motion: 30 ms of sound per second
      acc = 0;
      var end = SA.width + SA.segment * SA.frames.length;
      if (st.tp >= end) st.tp = SA.width + SA.segment * 8;
      draw();
    });
  });
}(typeof self !== 'undefined' ? self : this));
