/* figs-4.js — §4 DOHC: block diagram, the NLF, the compression curve, distortion products. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, n = LAB.n, cf = LAB.cf, fs = LAB.fs;

  /* ---------- how the DOHC computes r ---------- */

  K.fig('ohcflow', function (api) {
    var W = 880, H = 250, stage = api.stage(W, H);
    function draw() {
      var T = K.theme(), s = '', y = 96;
      s += K.block(20, y - 26, 104, 52, 'CAR 칸의 상태 V', { key: 'car', sub: '지금 · 한 샘플 전', size: 12 });
      s += K.arrow([[124, y], [160, y]], { color: T.car, width: 1.8 });
      s += K.block(160, y - 22, 78, 44, '차이', { key: 'ohc', sub: 'V[n]−V[n−1]', subSize: 10, size: 12 });
      s += K.arrow([[238, y], [290, y]], { color: T.ohc, width: 1.8 });
      s += K.text(264, y - 9, 'v', { size: 13, italic: true, fill: T.ink, anchor: 'middle' });
      s += K.text(264, y + 20, '속도', { size: 10.5, anchor: 'middle' });
      s += K.block(290, y - 26, 150, 52, 'NLF(v)', { key: 'ohc', sub: '1 / (1 + (0.1v + 0.04)²)', subSize: 10.5 });
      s += K.arrow([[440, y], [487, y]], { color: T.ohc, width: 1.8 });
      s += K.circle(502, y, 15, { stroke: T.ohc, width: 2, fill: T.surface }) + K.text(502, y + 5, '×', { size: 16, anchor: 'middle', fill: T.ink, weight: 650 });
      s += K.arrow([[502, 196], [502, y + 16]], { color: T.agc, width: 1.8 });
      s += K.text(502, 214, '1 − b', { size: 13, italic: true, fill: T.ink, anchor: 'middle' });
      s += K.text(502, 232, 'AGC가 보내는 느린 피드백 b (0~1)', { size: 10.5, anchor: 'middle' });
      s += K.arrow([[517, y], [566, y]], { color: T.ohc, width: 1.8 });
      s += K.text(541, y - 9, '0~1', { size: 10.5, anchor: 'middle' });
      s += K.block(566, y - 22, 76, 44, '× d_{rz}', { key: 'ohc', size: 12.5 });
      s += K.text(604, y + 40, '밀어줄 수 있는 최대폭', { size: 10.5, anchor: 'middle' });
      s += K.text(604, y + 55, '≈ 0.7·(1 − r_{1})', { size: 10.5, anchor: 'middle' });
      s += K.arrow([[642, y], [687, y]], { color: T.ohc, width: 1.8 });
      s += K.circle(702, y, 15, { stroke: T.ohc, width: 2, fill: T.surface }) + K.text(702, y + 5.5, '+', { size: 17, anchor: 'middle', fill: T.ink, weight: 650 });
      s += K.arrow([[702, 30], [702, y - 16]], { color: T.ink2, width: 1.8 });
      s += K.text(702, 22, 'r_{1}: OHC가 손 뗐을 때의 반지름(수동)', { size: 10.5, anchor: 'middle' });
      s += K.arrow([[717, y], [770, y]], { color: T.ohc, width: 2.2 });
      s += K.text(743, y - 9, 'r', { size: 13, italic: true, fill: T.ink, anchor: 'middle' });
      s += K.block(770, y - 26, 92, 52, 'CAR 칸', { key: 'car', sub: '극점·영점 반지름', subSize: 10, size: 12 });
      s += K.text(398, 60, '빠를수록(양·음 어느 쪽이든) 0에 가까워지는 브레이크', { size: 10.5, anchor: 'middle' });
      s += K.text(20, 30, 'r = r_{1} + d_{rz} · (1 − b) · NLF(v)', { size: 13.5, weight: 650, fill: T.ink, mono: true });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
  });

  /* ---------- the nonlinear function and what it does within one cycle ---------- */

  K.fig('nlf', function (api) {
    var W = 880, H = 420, st = { b: 0, A: 8, off: 0.04, ph: 0 }, loop;
    var ctl = api.controls();
    ctl.slider({ id: 'A', label: '속도 진폭 (파동의 세기)', min: 0, max: 24, step: 0.5, value: st.A, fmt: function (v) { return v.toFixed(1); }, on: function (v) { st.A = v; draw(); } });
    ctl.slider({ id: 'b', label: 'AGC 피드백 b', min: 0, max: 0.9, step: 0.05, value: st.b, fmt: function (v) { return v.toFixed(2); }, on: function (v) { st.b = v; draw(); } });
    ctl.slider({ id: 'off', label: 'offset (기본 0.04, 키우면 비대칭 과장)', min: 0, max: 0.4, step: 0.01, value: st.off, fmt: function (v) { return v.toFixed(2); }, on: function (v) { st.off = v; draw(); } });
    ctl.play(function () { return loop; });
    var stage = api.stage(W, H);
    function und(v, b) { return (1 - b) * C.ohcNLF(v, 0.1, st.off); }
    function draw() {
      var T = K.theme(), s = '', k;
      var P = K.plot({ w: 430, h: 300, m: { l: 52, r: 14, t: 36, b: 44 }, x: { min: -25, max: 25, ticks: [-20, -10, 0, 10, 20], label: '국소 속도 v' }, y: { min: 0, max: 1.05, ticks: [0, 0.25, 0.5, 0.75, 1], label: '상대 undamping (밀어주는 힘)' } });
      s += P.frame + K.text(P.px0, 20, '브레이크 함수 (1 − b)·NLF(v)', { size: 12.5, weight: 650, fill: T.ink });
      var bs = [0, 0.2, 0.4, 0.6, 0.8], ord = K.ord('ohc', 5).reverse();
      bs.forEach(function (b, i) { s += P.fn(function (v) { return und(v, b); }, { color: ord[i], width: 1.2, opacity: 0.8 }); s += K.text(P.X(0) + 6, P.Y(und(0, b)) - 4, 'b=' + b, { size: 10, fill: T.ink3 }); });
      s += P.fn(function (v) { return und(v, st.b); }, { color: T.ohc, width: 2.8 });
      var vNow = st.A * Math.sin(st.ph), uNow = und(vNow, st.b);
      // range swept by the wave
      s += K.line(P.X(-st.A), P.py1 + 2, P.X(st.A), P.py1 + 2, { color: T.car, width: 4, cap: 'round' });
      s += K.line(P.X(vNow), P.py1, P.X(vNow), P.Y(uNow), { color: T.ink3, dash: '2 3' });
      s += K.dot(P.X(vNow), P.Y(uNow), T.ohc, 5.5);
      s += K.text(P.px0 + 8, P.py0 + 12, '아래 파란 띠 = 파동이 오가는', { size: 10.5 }) + K.text(P.px0 + 8, P.py0 + 27, '속도 범위 ±' + st.A.toFixed(1), { size: 10.5 });

      // right: one period of v and of the undamping
      var N = 200, ts = [], vs = [], us = [], a1c = 0, a1s = 0, a2c = 0, a2s = 0, dc = 0;
      for (k = 0; k <= N; k++) {
        var t = 2 * k / N, v = st.A * Math.sin(2 * Math.PI * t), u = und(v, st.b);
        ts.push(t); vs.push(v); us.push(u);
        if (k < N / 2) { var w = 2 * Math.PI * (2 * k / N); dc += u; a1c += u * Math.cos(w); a1s += u * Math.sin(w); a2c += u * Math.cos(2 * w); a2s += u * Math.sin(2 * w); }
      }
      var M = N / 2; dc /= M; var h1 = 2 * Math.hypot(a1c, a1s) / M, h2 = 2 * Math.hypot(a2c, a2s) / M;
      var Pv = K.plot({ w: 450, x0: 430, h: 130, m: { l: 52, r: 16, t: 36, b: 12 }, x: { min: 0, max: 2, ticks: [0, 0.5, 1, 1.5, 2], labels: false }, y: { min: -25, max: 25, ticks: [-20, 0, 20], label: '속도 v' } });
      s += Pv.frame + K.text(Pv.px0, 20, '한 주기 안에서: 파동(위) → 밀어주는 힘(아래)', { size: 12.5, weight: 650, fill: T.ink });
      s += Pv.hline(0, { color: T.ink3 }) + Pv.line(ts, vs, { color: T.car, width: 2 });
      var Pu = K.plot({ w: 450, x0: 430, y0: 122, h: 178, m: { l: 52, r: 16, t: 12, b: 44 }, x: { min: 0, max: 2, ticks: [0, 0.5, 1, 1.5, 2], label: '시간 (파동의 주기 단위)' }, y: { min: 0, max: 1.05, ticks: [0, 0.5, 1], label: 'undamping' } });
      s += Pu.frame + Pu.line(ts, us, { color: T.ohc, width: 2.4 });
      var tNow = (st.ph / (2 * Math.PI)) % 1;
      s += Pv.vline(tNow, { color: T.ink3 }) + Pu.vline(tNow, { color: T.ink3 });
      s += K.dot(Pv.X(tNow), Pv.Y(vNow), T.car, 4.5) + K.dot(Pu.X(tNow), Pu.Y(uNow), T.ohc, 4.5);

      // harmonic content of the undamping modulation
      var bx = 60, by = 334, bw = 250;
      s += K.text(bx, by - 8, '밀어주는 힘이 한 주기 동안 흔들리는 성분', { size: 12, weight: 650, fill: T.ink });
      var rows = [['평균 (이득을 정함)', dc, T.ohc], ['파동과 같은 주기 1f → 2차 왜곡(f₂−f₁)의 씨앗', h1, T.ohc], ['두 배 빠른 2f → 3차 왜곡(2f₁−f₂)의 씨앗', h2, T.ohc]];
      rows.forEach(function (r, i) {
        var yy = by + 8 + i * 24;
        s += K.rect(bx, yy, bw, 10, { r: 5, fill: T.ohc, fillOpacity: 0.14 });
        s += K.rect(bx, yy, Math.max(0, Math.min(1, r[1])) * bw, 10, { r: 5, fill: T.ohc });
        s += K.text(bx + bw + 10, yy + 9, r[1].toFixed(3), { size: 11.5, fill: T.ink, weight: 650, nums: true });
        s += K.text(bx + bw + 62, yy + 9, r[0], { size: 11 });
      });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
    loop = api.loop(function (dt) { st.ph += dt * 2 * Math.PI * 0.35; draw(); });
  });

  /* ---------- input–output curve from a stepped-level run of the full model ---------- */

  K.fig('comp', function (api) {
    var W = 880, H = 470, st = { stim: 'tone', agc: true, nlf: true, level: 60, busy: false };
    var levels = [], k;
    for (k = 0; k <= 12; k++) levels.push(k * 10);
    var ctl = api.controls();
    ctl.seg({ id: 'stim', label: '입력', value: 'tone', options: [['tone', '1 kHz 순음'], ['complex', '4음 복합음 (1.6–2.2 kHz)']], on: function (v) { st.stim = v; sweep(); } });
    ctl.check({ id: 'agc', label: 'AGC 피드백 (느린 루프)', value: true, on: function (v) { st.agc = v; sweep(); } });
    ctl.check({ id: 'nlf', label: 'NLF (순간 브레이크)', value: true, on: function (v) { st.nlf = v; sweep(); } });
    ctl.slider({ id: 'level', label: '읽어 볼 입력 레벨', min: 0, max: 120, step: 10, value: st.level, fmt: function (v) { return v + ' dB'; }, on: function (v) { st.level = v; draw(); } });
    var stage = api.stage(W, H), note = api.note(), res = null, ref = null, P, token = 0;
    var tbl = api.table(ctl, function () {
      var rows = [];
      if (res) res.forEach(function (r) { rows.push([r.level + '', r.out.toFixed(1), r.gain.toFixed(1), r.b.toFixed(2), r.und.toFixed(2), r.zeta.toFixed(3)]); });
      return { head: ['입력(dB)', 'BM 응답(dB)', '이득(dB)', 'b', '평균 undamping', 'ζ'], rows: rows };
    });

    function sweep() {
      var my = ++token, S = C.init(D, 1), out = [], i = 0;
      var freqs = st.stim === 'tone' ? [1000] : [1600, 1800, 2000, 2200];
      var chM = LAB.chOf(st.stim === 'tone' ? 1000 : 1700);
      // linear references at this place: fully active (u = 1) and passive (u = 0)
      var r1 = C.cascadeResponse(D, 1, freqs), r0 = C.cascadeResponse(D, 0, freqs), p1 = 0, p0 = 0;
      freqs.forEach(function (f, j) { p1 += Math.pow(10, r1.db[j * n + chM] / 10); p0 += Math.pow(10, r0.db[j * n + chM] / 10); });
      ref = { hi: 10 * Math.log10(p1 / freqs.length), lo: 10 * Math.log10(p0 / freqs.length), ch: chM };
      st.busy = true; res = null; draw();
      function step() {
        if (my !== token) return;
        var L = levels[i], dur = 0.3, x = st.stim === 'tone' ? LAB.tone(1000, L, dur, 3) : LAB.complex(freqs, L, dur, 3);
        var R = C.run(D, S, x, { linear: !st.nlf, openLoop: !st.agc, keep: { bm: true }, probe: [chM] });
        var N = x.length, from = N - Math.round(0.08 * fs), pr = R.probe[0], und = 0, rr = 0, bb = 0, vmax = 0, q;
        for (q = from; q < N; q++) { und += pr.undamp[q]; rr += pr.r[q]; bb += pr.b[q]; if (Math.abs(pr.v[q]) > vmax) vmax = Math.abs(pr.v[q]); }
        und /= (N - from); rr /= (N - from); bb /= (N - from);
        var inRms = LAB.amp(L) * Math.sqrt(freqs.length / 2), bmRms = C.rms(R.bm[0], from, N, n, chM);
        var gain = C.db(bmRms) - C.db(inRms);
        out.push({ level: L, out: L + gain - ref.hi, gain: gain, b: Math.max(0, bb), und: und, zeta: (1 - rr) / D.car.zrCoeffs[chM], v: vmax });
        i++;
        if (i < levels.length) { res = out; draw(); K.later(step); }
        else { res = out; st.busy = false; draw(); tbl.refresh(); }
      }
      K.later(step);
    }
    function draw() {
      var T = K.theme(), s = '';
      P = K.plot({ w: 560, h: H, m: { l: 62, r: 18, t: 30, b: 46 }, x: { min: 0, max: 120, ticks: [0, 20, 40, 60, 80, 100, 120], label: '입력 레벨 (dB, 0 dB = 모델의 문턱)', grid: true }, y: { min: -10, max: 125, ticks: [0, 20, 40, 60, 80, 100, 120], label: '기저막 응답 레벨 (dB)' } });
      s += P.frame;
      if (ref) {
        var drop = ref.hi - ref.lo;
        s += P.line([0, 125], [0, 125], { color: T.ink3, width: 1.4, dash: '2 4' });
        s += P.line([0, 135], [-drop, 135 - drop], { color: T.ink2, width: 1.8, dash: '6 4' });
        s += K.label(P.X(drop - 3), P.Y(-4), '수동 귀 (OHC 정지)', { size: 11.5 });
        s += K.label(P.X(100), P.Y(112), '조용할 때의 이득이 계속된다면', { size: 11, fill: T.ink2, anchor: 'end' });
        // the gain the OHC adds in quiet = vertical gap between the two straight lines
        s += K.arrow([[P.X(104), P.Y(104 - drop) - 3], [P.X(104), P.Y(104) + 5]], { color: T.ohc, width: 1.8 });
        s += K.label(P.X(104) - 8, P.Y(104 - drop / 2) + 4, '능동 이득 +' + drop.toFixed(0) + ' dB', { size: 11.5, weight: 650, anchor: 'end' });
      }
      if (res && res.length) {
        var xs = res.map(function (r) { return r.level; }), ys = res.map(function (r) { return r.out; });
        s += P.line(xs, ys, { color: T.car, width: 2.8 });
        res.forEach(function (r) { s += K.circle(P.X(r.level), P.Y(r.out), 3.2, { fill: T.car, stroke: T.surface, width: 1.5 }); });
        var cur = null; res.forEach(function (r) { if (r.level === st.level) cur = r; });
        if (res.length === levels.length) {
          var a = res[4], b = res[8], slope = (b.out - a.out) / (b.level - a.level);
          s += K.label(P.X(118), P.Y(9), '40→80 dB 구간 기울기 ' + slope.toFixed(2) + (slope < 0.9 ? ' (≈ ' + (1 / slope).toFixed(1) + ':1 압축)' : ' (압축 없음)'), { size: 12, weight: 650, anchor: 'end' });
        }
        if (cur) {
          s += P.vline(cur.level, { color: T.ink3 });
          s += K.dot(P.X(cur.level), P.Y(cur.out), T.car, 5.5);
          // the causal chain at this level
          var x0 = 590, y0 = 34, bw = 190;
          s += K.text(x0, y0 - 6, '입력 ' + cur.level + ' dB에서 벌어지는 일', { size: 12.5, weight: 650, fill: T.ink });
          var chain = [
            [st.agc ? '① 느린 피드백 b' : '① 느린 피드백 b (꺼 둠 → 0)', cur.b, 1, cur.b.toFixed(2), T.agc],
            ['② 밀어주는 힘 (1−b)·NLF 평균', cur.und, 1, cur.und.toFixed(2), T.ohc],
            ['③ 감쇠 ζ (0.1 → 0.35)', (cur.zeta - 0.1) / 0.25, 1, cur.zeta.toFixed(3), T.car],
            ['④ 이 자리까지의 이득', cur.gain / 60, 1, (cur.gain >= 0 ? '+' : '') + cur.gain.toFixed(1) + ' dB', T.car]
          ];
          chain.forEach(function (c, i) {
            var yy = y0 + 22 + i * 62;
            s += K.text(x0, yy, c[0], { size: 11.5, fill: T.ink });
            s += K.rect(x0, yy + 9, bw, 12, { r: 6, fill: c[4], fillOpacity: 0.14 });
            s += K.rect(x0, yy + 9, Math.max(0.01, Math.min(1, c[1])) * bw, 12, { r: 6, fill: c[4] });
            s += K.text(x0 + bw + 10, yy + 20, c[3], { size: 12.5, fill: T.ink, weight: 650, nums: true });
            if (i < 3) s += K.arrow([[x0 + 20, yy + 28], [x0 + 20, yy + 46]], { color: T.ink3, width: 1.4, head: 6 });
          });
          s += K.text(x0, y0 + 22 + 4 * 62 + 4, '소리↑ → b↑ → 힘↓ → 감쇠↑ → 이득↓', { size: 11.5, fill: T.ink, weight: 650 });
          s += K.text(x0, y0 + 22 + 4 * 62 + 24, '측정 위치: 채널 ' + (ref.ch + 1) + ' (CF ' + K.fmt.hzLong(cf[ref.ch]) + ')', { size: 10.5 });
          s += K.text(x0, y0 + 22 + 4 * 62 + 40, '속도 진폭 |v| 최대 ' + K.fmt.sig(cur.v), { size: 10.5 });
        }
      }
      var items = [{ label: 'CARFAC (지금 설정)', color: T.car, width: 2.8 }, { label: '수동 귀', color: T.ink2, dash: '6 4' }, { label: '기울기 1 기준선', color: T.ink3, dash: '2 4' }];
      s += K.legend(P.px0 + 10, P.py0 + 16, items, { dir: 'col' });
      stage.setBase(s); stage.setDyn('');
      note.textContent = st.busy ? '계산 중… 모델에 레벨을 10 dB씩 올리며 0.3초씩 들려주고 있습니다 (' + (res ? res.length : 0) + '/13).' : '레벨을 10 dB씩 계단처럼 올리며 각 단계의 마지막 80 ms에서 기저막 응답을 잰 결과입니다. 체크박스로 두 메커니즘을 하나씩 꺼 보세요.';
    }
    stage.onPointer(function (p) {
      if (!res || !P || !p.inside || !P.inside(p.x, p.y)) { stage.setDyn(''); return; }
      var L = Math.max(0, Math.min(120, Math.round(P.invX(p.x) / 10) * 10)), r = null;
      res.forEach(function (q) { if (q.level === L) r = q; });
      if (!r) { stage.setDyn(''); return; }
      stage.setDyn(K.crosshair(P, L, [{ label: 'BM 응답', value: r.out.toFixed(1) + ' dB', color: K.theme().car, y: r.out }, { label: '수동 귀', value: (L - (ref.hi - ref.lo)).toFixed(1) + ' dB', color: K.theme().ink2, dash: '6 4', y: L - (ref.hi - ref.lo) }], '입력 ' + L + ' dB'));
    });
    api.redraw = draw; draw(); sweep();
  });

  /* ---------- distortion products made by the DOHC ---------- */

  K.fig('dp', function (api) {
    var W = 880, H = 430, st = { level: 60, off: true, nlf: true, agc: true };
    var ctl = api.controls();
    ctl.slider({ id: 'level', label: '두 음의 레벨', min: 30, max: 90, step: 10, value: st.level, fmt: function (v) { return v + ' dB'; }, on: function (v) { st.level = v; calc(); draw(); } });
    ctl.check({ id: 'off', label: 'NLF 비대칭 offset = 0.04', value: true, on: function (v) { st.off = v; calc(); draw(); } });
    ctl.check({ id: 'nlf', label: 'NLF (순간 브레이크)', value: true, on: function (v) { st.nlf = v; calc(); draw(); } });
    ctl.check({ id: 'agc', label: 'AGC 피드백', value: true, on: function (v) { st.agc = v; calc(); draw(); } });
    var stage = api.stage(W, H), note = api.note(), prof = null, P;
    var F1 = 800, F2 = 1000, comps = [['f₁ = 800 Hz', F1], ['f₂ = 1000 Hz', F2], ['2f₁ − f₂ = 600 Hz (3차 왜곡)', 600], ['f₂ − f₁ = 200 Hz (2차 왜곡)', 200]];
    var tbl = api.table(ctl, function () {
      var rows = [];
      comps.forEach(function (c, j) { var ch = LAB.chOf(c[1]); rows.push([c[0], '채널 ' + (ch + 1), prof[j][ch].toFixed(1)]); });
      return { head: ['성분', '그 주파수의 자리', '그 자리에서의 크기(dB)'], rows: rows };
    });
    function calc() {
      var dur = 0.32, x = LAB.complex([F1, F2], st.level, dur, 5);
      var opt = { keep: { bm: true }, linear: !st.nlf, openLoop: !st.agc };
      if (!st.off) opt.vOffset = 0;
      var R = LAB.run(x, opt), N = x.length, M = 2048, from = N - M, win = K.dsp.hann(M), wsum = 0, i;
      for (i = 0; i < M; i++) wsum += win[i];
      prof = comps.map(function (c) {
        var w = 2 * Math.PI * c[1] / fs, out = new Float64Array(n), cs = new Float64Array(M), sn = new Float64Array(M);
        for (i = 0; i < M; i++) { cs[i] = Math.cos(w * i) * win[i]; sn[i] = Math.sin(w * i) * win[i]; }
        for (var ch = 0; ch < n; ch++) {
          var re = 0, im = 0, bm = R.bm[0];
          for (i = 0; i < M; i++) { var v = bm[(from + i) * n + ch]; re += v * cs[i]; im += v * sn[i]; }
          out[ch] = 20 * Math.log10(2 * Math.hypot(re, im) / wsum + 1e-9);
        }
        return out;
      });
    }
    function draw() {
      var T = K.theme(), s = '', xs = [], ch, j;
      for (ch = 0; ch < n; ch++) xs.push(ch + 1);
      var top = -1e9; prof.forEach(function (p) { for (ch = 0; ch < n; ch++) if (p[ch] > top) top = p[ch]; });
      top = Math.ceil(top / 10) * 10;
      P = K.plot({ w: W, h: H, m: { l: 62, r: 20, t: 44, b: 84 }, x: { min: 1, max: 71, ticks: LAB.chTicks }, y: { min: top - 80, max: top + 5, ticks: 6, label: '기저막 진동 속 그 성분의 크기 (dB)' } });
      s += P.frame + LAB.placeAxis(P);
      var styles = [{ color: T.car, width: 2.4 }, { color: T.car, width: 2.4, dash: '6 4' }, { color: T.ohc, width: 2.4 }, { color: T.ohc, width: 2.4, dash: '6 4' }];
      comps.forEach(function (c, j2) {
        s += P.line(xs, Array.from(prof[j2]), styles[j2]);
        var pc = LAB.chOf(c[1]);
        s += K.line(P.X(pc + 1), P.py1, P.X(pc + 1), P.py1 - 8, { color: styles[j2].color, width: 2.5 });
      });
      // direct labels at each component's own place
      [[2, '600 Hz 자리'], [3, '200 Hz 자리']].forEach(function (q) {
        var pc = LAB.chOf(comps[q[0]][1]), v = prof[q[0]][pc];
        if (v > top - 78) { s += K.dot(P.X(pc + 1), P.Y(v), T.ohc); s += K.label(P.X(pc + 1) + 9, P.Y(v) - 8, q[1] + ' ' + v.toFixed(0) + ' dB', { size: 11.5, weight: 650 }); }
      });
      var items = comps.map(function (c, j2) { return { label: c[0], color: styles[j2].color, dash: styles[j2].dash }; });
      s += K.legend(P.px0, 18, items);
      stage.setBase(s); stage.setDyn('');
      var q1 = prof[3][LAB.chOf(200)], c1 = prof[2][LAB.chOf(600)], p1 = Math.max(prof[0][LAB.chOf(800)], prof[1][LAB.chOf(1000)]);
      var head = '입력에는 800 Hz와 1000 Hz만 있습니다. ', msg;
      if (!st.nlf && !st.agc) msg = '두 메커니즘을 모두 끄면 CAR은 완전한 선형 필터가 되고, 넣지 않은 주파수는 나오지 않습니다.';
      else {
        head += '주음 자리에 비해 600 Hz 자리는 ' + (p1 - c1).toFixed(0) + ' dB, 200 Hz 자리는 ' + (p1 - q1).toFixed(0) + ' dB 아래입니다. ';
        if (!st.nlf) msg = 'NLF를 꺼도 왜곡이 다 사라지지는 않습니다. AGC의 가장 빠른 단(2 ms)이 내보내는 b가 소리의 박자로 조금씩 흔들리며 이득을 흔들기 때문입니다. AGC 피드백까지 끄면 사라집니다.';
        else if (!st.agc) msg = 'AGC 없이 NLF만으로도 왜곡음이 생깁니다. 이득을 순간순간 바꾸는 장치라면 무엇이든 새 주파수를 만듭니다.';
        else if (!st.off) msg = 'offset을 끄면 NLF가 좌우 대칭이 되어 2차 왜곡(200 Hz)이 줄어듭니다. 남는 몫은 AGC가 내보내는 b의 잔물결이 만드는 것입니다.';
        else msg = '이득이 신호의 박자에 맞춰 흔들리면서 새 주파수가 생겼고, 그것이 저주파 칸으로 흘러가 그 자리에서 증폭된 것입니다.';
      }
      note.textContent = head + msg;
      tbl.refresh();
    }
    stage.onPointer(function (p) {
      if (!prof || !P || !p.inside || !P.inside(p.x, p.y)) { stage.setDyn(''); return; }
      var ch = Math.max(0, Math.min(n - 1, Math.round(P.invX(p.x)) - 1)), T = K.theme();
      var rows = comps.map(function (c, j2) { return { label: c[0], value: prof[j2][ch].toFixed(1) + ' dB', color: j2 < 2 ? T.car : T.ohc, dash: j2 % 2 ? '6 4' : null, y: prof[j2][ch] }; });
      stage.setDyn(K.crosshair(P, ch + 1, rows, '채널 ' + (ch + 1) + ' · CF ' + K.fmt.hzLong(cf[ch])));
    });
    api.redraw = draw; calc(); draw();
  });
}(typeof self !== 'undefined' ? self : this));
