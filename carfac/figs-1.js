/* figs-1.js — hero traveling wave, the system map, and the "one sound, three views" figure. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, n = LAB.n, cf = LAB.cf;

  /* ---------- traveling wave along the cascade (analytic, linear at a fixed undamping) ---------- */

  function waveFig(api, hero) {
    var W = 880, H = hero ? 270 : 470, SUB = 8;
    var st = { f: 1000, u: 1, phase: 0 };
    var stage, P, P2 = null, db = new Float64Array(n), ph = new Float64Array(n), peak = 0, peakDb = 0;
    var loop;

    if (!hero) {
      var ctl = api.controls();
      ctl.slider({ id: 'f', label: '입력 주파수', min: 60, max: 8000, log: true, value: st.f, fmt: K.fmt.hzLong, on: function (v) { st.f = v; compute(); draw(); } });
      ctl.seg({ id: 'u', label: '소리 크기 (= OHC가 밀어주는 정도)', value: 1, options: [[1, '아주 작게'], [0.5, '중간'], [0, '아주 크게']], on: function (v) { st.u = v; compute(); draw(); } });
      ctl.play(function () { return loop; });
    }
    stage = api.stage(W, H);
    if (hero) api.controls().play(function () { return loop; });

    function compute() {
      var R = C.cascadeResponse(D, st.u, [st.f]), mx = -1e9;
      for (var ch = 0; ch < n; ch++) {
        db[ch] = R.db[ch]; ph[ch] = R.phase[ch];
        if (db[ch] > mx) { mx = db[ch]; peak = ch; }
      }
      peakDb = mx;
    }
    function base() {
      var hTop = hero ? H : 300;
      P = K.plot({
        w: W, h: hTop, m: { l: 66, r: 22, t: hero ? 44 : 34, b: hero ? 76 : 30 },
        x: { min: 1, max: 71, ticks: LAB.chTicks, labels: hero },
        y: { min: -1.18, max: 1.18, ticks: [-1, 0, 1], label: '기저막 변위(정규화)', fmt: function (v) { return v === 0 ? '0' : (v > 0 ? '+' : '−') + '최대'; } }
      });
      var s = P.frame;
      if (hero) s += LAB.placeAxis(P);
      else {
        P2 = K.plot({
          w: W, y0: 280, h: 190, m: { l: 66, r: 22, t: 26, b: 76 },
          x: { min: 1, max: 71, ticks: LAB.chTicks },
          y: { min: -60, max: 70, ticks: [-60, -30, 0, 30, 60], label: '입력 대비 이득 (dB)', fmt: function (v) { return (v > 0 ? '+' : '') + v; } }
        });
        s += P2.frame + LAB.placeAxis(P2);
        s += K.text(P2.px0, P2.py0 - 9, '같은 순간, 각 탭까지 누적된 이득', { size: 12, weight: 650, fill: K.theme().ink });
      }
      stage.setBase(s);
    }
    function draw() {
      var T = K.theme(), xs = [], up = [], lo = [], y = [], tx = [], ty = [], ch, k;
      for (ch = 0; ch < n; ch++) {
        var last = ch === n - 1;
        for (k = 0; k < (last ? 1 : SUB); k++) {
          var f = k / SUB, d = last ? db[ch] : db[ch] + (db[ch + 1] - db[ch]) * f, p = last ? ph[ch] : ph[ch] + (ph[ch + 1] - ph[ch]) * f;
          var a = Math.pow(10, (d - peakDb) / 20);
          xs.push(ch + 1 + f); up.push(a); lo.push(-a); y.push(a * Math.cos(st.phase + p));
          if (k === 0) { tx.push(ch + 1); ty.push(a * Math.cos(st.phase + p)); }
        }
      }
      var dEnv = P.d(xs, up) + P.d(xs.slice().reverse(), lo.slice().reverse()).replace('M', 'L') + 'Z';
      var s = '<g clip-path="url(#' + P.clip + ')">' + K.path(dEnv, { fill: T.car, fillOpacity: 0.1 }) + '</g>';
      s += P.line(xs, up, { color: T.car, width: 1, opacity: 0.45 }) + P.line(xs, lo, { color: T.car, width: 1, opacity: 0.45 });
      s += P.line(xs, y, { color: T.car, width: 2.4 });
      var dots = '';
      for (ch = 0; ch < n; ch++) if (Math.abs(ty[ch]) > 0.012) dots += K.circle(P.X(tx[ch]), P.Y(ty[ch]), 2.4, { fill: T.car, stroke: T.surface, width: 1 });
      s += dots;
      var px = P.X(peak + 1);
      s += K.line(px, P.py0 + 14, px, (P2 || P).py1, { color: T.ink3, dash: '2 3' });
      var txt = '봉우리: 채널 ' + (peak + 1) + ' · CF ' + K.fmt.hzLong(cf[peak]);
      var tw = K.textW(txt, 12), txx = Math.max(P.px0 + tw / 2 + 4, Math.min(P.px1 - tw / 2 - 4, px));
      s += K.label(txx, P.py0 + 9, txt, { anchor: 'middle', size: 12, weight: 650 });
      var pdb = Math.round(peakDb) || 0, pTxt = (pdb >= 0 ? '+' : '−') + Math.abs(pdb) + ' dB';
      var head = '입력 ' + K.fmt.hzLong(st.f) + ' 순음  ·  봉우리 이득 ' + pTxt;
      s += K.text(P.px0, hero ? 22 : 18, head, { size: hero ? 13.5 : 12.5, fill: T.ink, weight: 650, nums: true });
      if (P2) {
        var cx = [], cd = [];
        for (ch = 0; ch < n; ch++) { cx.push(ch + 1); cd.push(Math.max(db[ch], -200)); }
        s += P2.hline(0, { color: T.ink3 });
        s += P2.area(cx, cd, 0, { color: T.car, opacity: 0.1 }) + P2.line(cx, cd, { color: T.car, width: 2.2 });
        s += K.dot(P2.X(peak + 1), P2.Y(peakDb), T.car, 4.5);
        s += K.label(P2.X(peak + 1) + 10, P2.Y(peakDb) - 6, pTxt, { size: 11.5, weight: 650 });
        s += K.text(P2.px0 + 8, P2.Y(0) - 6, '앞쪽 칸: 이득 0 dB로 그냥 통과', { size: 11 });
        if (peak < 58) s += K.text(P2.px1 - 6, P2.py1 - 8, '봉우리 뒤: 급경사 절벽', { size: 11, anchor: 'end' });
      }
      stage.setDyn(s);
    }
    api.redraw = function () { base(); draw(); };
    compute(); base(); draw();
    loop = api.loop(function (dt, t) {
      st.phase += dt * 2 * Math.PI * 1.15;
      if (hero) { st.f = 180 * Math.pow(36, 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 18)); compute(); }
      draw();
    });
  }
  K.fig('hero', function (api) { waveFig(api, true); });
  K.fig('wave', function (api) { waveFig(api, false); });

  /* ---------- the system map: four modules, two loops ---------- */

  K.fig('map', function (api) {
    var W = 880, H = 440, st = { hl: 'all' };
    var ctl = api.controls();
    ctl.seg({ id: 'hl', label: '강조해서 보기', value: 'all', options: [['all', '전체'], ['fast', '빠른 루프 (파동)'], ['slow', '느린 루프 (볼륨)']], on: function (v) { st.hl = v; draw(); } });
    var stage = api.stage(W, H);

    function draw() {
      var T = K.theme(), s = '', hl = st.hl;
      var dim = 0.22;
      function op(groups) { return (hl === 'all' || groups.indexOf(hl) >= 0) ? 1 : dim; }
      function flow(groups) { return hl !== 'all' && groups.indexOf(hl) >= 0; }
      function arr(pts, groups, color, extra) {
        var o = Object.assign({ color: color, opacity: op(groups), width: 1.7 }, extra || {});
        if (flow(groups)) { o.dash = '5 3'; o.flow = 1; o.width = 2.2; }
        return K.arrow(pts, o);
      }
      var cols = [{ x: 190, i: '1', f: K.fmt.hzLong(D.poleFreqs[0]) }, { x: 400, i: '2', f: K.fmt.hzLong(D.poleFreqs[1]) }, { x: 700, i: '71', f: K.fmt.hzLong(D.poleFreqs[n - 1]) }];

      // lanes
      s += K.rect(92, 46, 748, 72, { r: 10, fill: T.car, fillOpacity: 0.06, opacity: op(['fast', 'slow']) });
      s += K.text(100, 38, '① CAR — 직렬 공진기 71칸 (Base·고음 → Apex·저음)', { size: 12.5, weight: 650, fill: T.ink, opacity: op(['fast', 'slow']) });
      s += K.rect(92, 338, 748, 58, { r: 10, fill: T.agc, fillOpacity: 0.1, stroke: T.agc, width: 1.5, opacity: op(['slow']) });
      s += K.text(466, 362, '④ AGC 루프 필터', { anchor: 'middle', size: 13, weight: 650, fill: T.ink, opacity: op(['slow']) });
      s += K.text(466, 381, '시간 4단 평활(2·8·32·128 ms)  ⇄  옆 채널 결합  ⇄  양귀 결합', { anchor: 'middle', size: 11, opacity: op(['slow']) });

      // input and stage-to-stage arrows
      s += K.text(18, 68, '소리 x(t)', { size: 12, weight: 650, fill: T.ink });
      s += arr([[18, 82], [cols[0].x - 66, 82]], ['fast', 'slow'], T.ink2);
      s += arr([[cols[0].x + 66, 82], [cols[1].x - 66, 82]], ['fast', 'slow'], T.car);
      s += arr([[cols[1].x + 66, 82], [524, 82]], ['fast', 'slow'], T.car);
      s += K.text(550, 87, '· · ·', { anchor: 'middle', size: 16, weight: 700, fill: T.ink2 });
      s += arr([[576, 82], [cols[2].x - 66, 82]], ['fast', 'slow'], T.car);
      s += K.text(578, 180, '· · ·', { anchor: 'middle', size: 16, weight: 700, fill: T.ink3 });

      cols.forEach(function (c, k) {
        var x = c.x;
        // CAR stage
        s += K.block(x - 66, 60, 132, 44, 'H_{' + c.i + '}', { key: 'car', sub: '극점 ' + c.f, opacity: op(['fast', 'slow']) });
        // DOHC and the fast loop
        s += K.block(x - 96, 152, 92, 44, '② DOHC', { key: 'ohc', sub: '외유모세포', opacity: op(['fast', 'slow']) });
        s += arr([[x - 68, 104], [x - 68, 152]], ['fast'], T.car);
        s += K.text(x - 75, 132, 'v', { anchor: 'end', size: 12, italic: true, fill: T.ink, opacity: op(['fast']) });
        s += arr([[x - 32, 152], [x - 32, 104]], ['fast', 'slow'], T.ohc);
        s += K.text(x - 25, 132, 'r', { size: 12, italic: true, fill: T.ink, opacity: op(['fast', 'slow']) });
        // tap → DIHC
        s += arr([[x + 44, 104], [x + 44, 238]], ['slow'], T.car);
        s += K.text(x + 51, 150, 'y_{' + c.i + '}', { size: 12, italic: true, fill: T.ink, opacity: op(['slow']) });
        s += K.arrow([[x + 44, 216], [x + 84, 216]], { color: T.car, width: 1.4, opacity: hl === 'all' ? 1 : dim });
        s += K.text(x + 88, 220, 'BM 출력', { size: 10.5, opacity: hl === 'all' ? 1 : dim });
        s += K.block(x - 2, 238, 92, 44, '③ DIHC', { key: 'ihc', sub: '내유모세포', opacity: op(['slow']) });
        s += K.arrow([[x + 90, 260], [x + 112, 260]], { color: T.ihc, width: 1.4, opacity: hl === 'all' ? 1 : dim });
        s += K.text(x + 116, 264, 'NAP_{' + c.i + '}', { size: 10.5, opacity: hl === 'all' ? 1 : dim });
        // DIHC → AGC → DOHC: the slow loop
        s += arr([[x + 44, 282], [x + 44, 338]], ['slow'], T.ihc);
        s += arr([[x - 50, 338], [x - 50, 196]], ['slow'], T.agc);
        s += K.text(x - 57, 318, 'b_{' + c.i + '}', { anchor: 'end', size: 12, italic: true, fill: T.ink, opacity: op(['slow']) });
      });

      // loop captions
      if (hl === 'fast') s += K.text(466, 424, '빠른 루프: 매 샘플마다 — 칸의 속도 v가 커지면 DOHC가 그 자리에서 반지름 r을 줄입니다.', { anchor: 'middle', size: 12, fill: T.ink });
      else if (hl === 'slow') s += K.text(466, 424, '느린 루프: 2~128 ms — DIHC가 잰 평균 세기를 AGC가 모아 b로 돌려주면, DOHC가 덜 밀어줍니다.', { anchor: 'middle', size: 12, fill: T.ink });
      else s += K.text(466, 424, '출력은 두 가지: 압축된 기저막 진동 y_{i} (BM)  ·  청신경 발화율 추정 NAP_{i}', { anchor: 'middle', size: 12, fill: T.ink });
      stage.setBase(s);
    }
    api.redraw = draw;
    draw();
  });

  /* ---------- one sound through the whole model: input, BM, NAP, AGC ---------- */

  function ioFig(api, lab) {
    var W = 880, H = lab ? 640 : 600;
    var st = { stim: 'burst', level: 60, linear: false, openLoop: false, noOffset: false, noSpatial: false, hover: null };
    var ctl = api.controls();
    ctl.seg({ id: 'stim', label: '입력 소리', value: st.stim, options: [['click', '클릭'], ['burst', '1 kHz 톤버스트'], ['complex', '4음 복합음'], ['vowel', '모음 닮은 소리'], ['chirp', '처프']], on: function (v) { st.stim = v; compute(); draw(); } });
    ctl.slider({ id: 'level', label: '입력 레벨', min: 0, max: 100, step: 5, value: st.level, fmt: function (v) { return v + ' dB'; }, on: function (v) { st.level = v; compute(); draw(); } });
    if (lab) {
      ctl.check({ id: 'nlf', label: 'DOHC 순간 비선형(NLF)', value: true, on: function (v) { st.linear = !v; compute(); draw(); } });
      ctl.check({ id: 'agc', label: 'AGC 피드백', value: true, on: function (v) { st.openLoop = !v; compute(); draw(); } });
      ctl.check({ id: 'off', label: 'NLF 비대칭(offset)', value: true, on: function (v) { st.noOffset = !v; compute(); draw(); } });
      ctl.check({ id: 'sp', label: 'AGC 옆 채널 결합', value: true, on: function (v) { st.noSpatial = !v; compute(); draw(); } });
    }
    var stage = api.stage(W, H);
    var note = api.note();
    var dur = 0.2, N = Math.round(dur * LAB.fs), R = null, x = null, geom = null;

    function stim() {
      var L = st.level;
      if (st.stim === 'click') return LAB.click(L, dur, 0.012);
      if (st.stim === 'burst') return LAB.burst(1000, L, 0.02, 0.09, 0.09, 3);
      if (st.stim === 'complex') return LAB.complex([1600, 1800, 2000, 2200], L - 6, dur, 5);
      if (st.stim === 'vowel') return LAB.vowel(120, L, dur);
      return LAB.chirp(200, 6000, L, dur);
    }
    function compute() {
      x = stim();
      var opt = { keep: { bm: true, nap: true, b: true }, linear: st.linear, openLoop: st.openLoop, noSpatial: st.noSpatial };
      if (st.noOffset) opt.vOffset = 0;
      R = LAB.run(x, opt);
    }
    function draw() {
      var T = K.theme(), s = '', left = 70, right = W - 24, pw = right - left;
      var nx = 430, bin = N / nx, i, ch;
      var yIn = 26, hIn = 62, yBM = 126, hBM = 150, yNAP = 314, hNAP = 150, yB = 502, hB = 62;
      geom = { left: left, right: right, yBM: yBM, hBM: hBM, yNAP: yNAP, hNAP: hNAP, yB: yB, hB: hB };

      // input waveform
      var mx = 1e-12; for (i = 0; i < N; i++) if (Math.abs(x[i]) > mx) mx = Math.abs(x[i]);
      var xs = [], hi = [], lo = [];
      for (i = 0; i < nx; i++) {
        var a = Math.floor(i * bin), b = Math.floor((i + 1) * bin), mn = 1e9, mxx = -1e9;
        for (var j = a; j < b; j++) { if (x[j] < mn) mn = x[j]; if (x[j] > mxx) mxx = x[j]; }
        xs.push(left + (i + 0.5) / nx * pw); hi.push(yIn + hIn / 2 - mxx / mx * hIn * 0.46); lo.push(yIn + hIn / 2 - mn / mx * hIn * 0.46);
      }
      var dW = '';
      for (i = 0; i < nx; i++) dW += 'M' + K.num(xs[i]) + ' ' + K.num(hi[i]) + 'L' + K.num(xs[i]) + ' ' + K.num(lo[i] + 0.8);
      s += K.text(left, yIn - 8, '입력 파형 x(t)', { size: 12, weight: 650, fill: T.ink });
      s += K.line(left, yIn + hIn / 2, right, yIn + hIn / 2, { color: T.grid });
      s += K.path(dW, { color: T.ink2, width: 1.3, cap: 'butt' });

      // BM and NAP: envelope per pixel column (sliding max ≥ one period of 1 kHz), √-compressed for display
      var bm = R.bm[0], nap = R.nap[0], bmMax = 1e-12, napMax = 1e-6, half = 13;
      for (i = 0; i < bm.length; i++) { var v = Math.abs(bm[i]); if (v > bmMax) bmMax = v; if (nap[i] > napMax) napMax = nap[i]; }
      var seqC = K.seqRamp('car'), seqN = K.seqRamp('ihc'), seqB = K.seqRamp('agc');
      function envAt(arr, ix, iy, abs) {
        var c0 = Math.round((ix + 0.5) * bin), a2 = Math.max(0, c0 - half), b2 = Math.min(N, c0 + half), best = 0;
        for (var q = a2; q < b2; q++) { var vv = arr[q * n + iy]; if (abs && vv < 0) vv = -vv; if (vv > best) best = vv; }
        return best;
      }
      s += K.text(left, yBM - 8, '① + ② 기저막 출력 |y| — 71개 탭이 언제 얼마나 흔들리나', { size: 12, weight: 650, fill: T.ink });
      s += K.heatImage(left, yBM, pw, hBM, nx, n, function (ix, iy) { return Math.sqrt(envAt(bm, ix, iy, true) / bmMax); }, seqC, { smooth: true });
      s += K.rect(left, yBM, pw, hBM, { stroke: T.axis });
      s += LAB.chAxisV(left, yBM, yBM + hBM);

      s += K.text(left, yNAP - 8, '③ NAP — 내유모세포가 내보내는 발화율 패턴', { size: 12, weight: 650, fill: T.ink });
      s += K.heatImage(left, yNAP, pw, hNAP, nx, n, function (ix, iy) { return Math.sqrt(envAt(nap, ix, iy, false) / napMax); }, seqN, { smooth: true });
      s += K.rect(left, yNAP, pw, hNAP, { stroke: T.axis });
      s += LAB.chAxisV(left, yNAP, yNAP + hNAP);

      // AGC feedback b(t, ch)
      var bb = R.b[0], nb = R.bCount, bMax = 0;
      for (i = 0; i < nb * n; i++) if (bb[i] > bMax) bMax = bb[i];
      var nxb = Math.min(nb, nx);
      s += K.text(left, yB - 8, '④ AGC가 DOHC로 돌려보내는 b (0 = 최대로 밀어줌, 1 = 손 뗌) — 최댓값 ' + bMax.toFixed(2), { size: 12, weight: 650, fill: T.ink });
      s += K.heatImage(left, yB, pw, hB, nxb, n, function (ix, iy) {
        var q = Math.min(nb - 1, Math.floor(ix * nb / nxb));
        return bb[q * n + iy];
      }, seqB, { smooth: true });
      s += K.rect(left, yB, pw, hB, { stroke: T.axis });
      s += LAB.chAxisV(left, yB, yB + hB, { ticks: [1, 36, 71] });
      s += K.text(18, yBM + hBM / 2, 'CF (Hz)', { size: 10.5, anchor: 'middle', rotate: -90 });
      s += K.text(18, yNAP + hNAP / 2, 'CF (Hz)', { size: 10.5, anchor: 'middle', rotate: -90 });

      // shared time axis
      var yAx = yB + hB;
      for (var ms = 0; ms <= 200; ms += 25) {
        var px = left + ms / 200 * pw;
        s += K.line(px, yAx, px, yAx + 4, { color: T.axis });
        s += K.text(px, yAx + 17, String(ms), { anchor: 'middle', size: 11, nums: true });
      }
      s += K.text((left + right) / 2, yAx + 34, '시간 (ms)', { anchor: 'middle', size: 11.5 });
      s += K.scaleLegend(right - 172, yBM - 20, 60, seqC, 0, 1, null) + K.text(right - 106, yBM - 12, '0 → 최대 (√ 눈금)', { size: 10.5 });
      stage.setBase(s);
      stage.setDyn('');
      var gainTxt = 'BM 최대 진폭 ' + K.fmt.sig(bmMax) + ' · NAP 최대 ' + K.fmt.sig(napMax) + ' · b 최대 ' + bMax.toFixed(2);
      note.textContent = '지금 설정의 요약: ' + gainTxt + '. 그림 위에 마우스를 올리면 해당 채널·시각의 값을 읽을 수 있습니다.';
    }
    stage.onPointer(function (p) {
      if (!geom || !p.inside || p.x < geom.left || p.x > geom.right) { stage.setDyn(''); return; }
      var T = K.theme(), panel = null;
      if (p.y >= geom.yBM && p.y <= geom.yBM + geom.hBM) panel = ['bm', geom.yBM, geom.hBM];
      else if (p.y >= geom.yNAP && p.y <= geom.yNAP + geom.hNAP) panel = ['nap', geom.yNAP, geom.hNAP];
      else if (p.y >= geom.yB && p.y <= geom.yB + geom.hB) panel = ['b', geom.yB, geom.hB];
      if (!panel) { stage.setDyn(''); return; }
      var ch = Math.max(0, Math.min(n - 1, Math.floor((p.y - panel[1]) / panel[2] * n)));
      var t = Math.max(0, Math.min(N - 1, Math.round((p.x - geom.left) / (geom.right - geom.left) * N)));
      var val = panel[0] === 'bm' ? R.bm[0][t * n + ch] : (panel[0] === 'nap' ? R.nap[0][t * n + ch] : R.b[0][Math.min(R.bCount - 1, Math.floor(t / R.bStep)) * n + ch]);
      var txt = '채널 ' + (ch + 1) + ' · CF ' + K.fmt.hzLong(cf[ch]) + ' · t = ' + (t / LAB.fs * 1000).toFixed(1) + ' ms · ' + (panel[0] === 'bm' ? 'y' : panel[0] === 'nap' ? 'NAP' : 'b') + ' = ' + K.fmt.sig(val);
      var s = K.line(p.x, 26, p.x, geom.yB + geom.hB, { color: T.ink3 });
      s += K.line(geom.left, p.y, geom.right, p.y, { color: T.ink3 });
      var tw = K.textW(txt, 11.5) + 16, bx = Math.min(geom.right - tw, Math.max(geom.left, p.x + 10)), by = Math.max(30, p.y - 30);
      s += K.rect(bx, by, tw, 22, { r: 5, fill: T.surface, stroke: T.axis, opacity: 0.97 });
      s += K.text(bx + 8, by + 15, txt, { size: 11.5, fill: T.ink, nums: true });
      stage.setDyn(s);
    });
    api.redraw = draw;
    compute(); draw();
  }
  K.fig('io', function (api) { ioFig(api, false); });
  K.fig('lab', function (api) { ioFig(api, true); });
}(typeof self !== 'undefined' ? self : this));
