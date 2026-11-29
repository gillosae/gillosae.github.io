/* figs-2.js — §2 CAR: parallel vs cascade, frequency maps, one stage, the cumulative cascade. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB;
  var D = LAB.D, n = LAB.n, cf = LAB.cf, fs = LAB.fs;

  /* ---------- parallel filterbank vs filter cascade ---------- */

  K.fig('parcas', function (api) {
    var W = 880, H = 300, stage = api.stage(W, H);
    function draw() {
      var T = K.theme(), s = '', i;
      // left: parallel
      s += K.text(30, 28, '병렬 필터뱅크', { size: 13.5, weight: 700, fill: T.ink });
      s += K.text(30, 46, '소리를 채널 수만큼 복사해서 따로따로 거른다', { size: 11.5 });
      var ys = [96, 160, 224], names = ['고음', '중음', '저음'];
      s += K.text(30, 164, 'x(t)', { size: 13, italic: true, fill: T.ink, weight: 650 });
      s += K.line(64, 160, 96, 160, { color: T.ink2, width: 1.7 });
      s += K.line(96, ys[0], 96, ys[2], { color: T.ink2, width: 1.7 });
      for (i = 0; i < 3; i++) {
        s += K.arrow([[96, ys[i]], [138, ys[i]]], { color: T.ink2, width: 1.7, flow: 1, dash: '5 3' });
        s += K.block(138, ys[i] - 24, 150, 48, names[i] + ' 채널 필터', { color: T.ink2, fillOpacity: 0.06, sub: '고차 필터 한 덩어리', size: 12.5 });
        s += K.arrow([[288, ys[i]], [330, ys[i]]], { color: T.ink2, width: 1.7 });
        s += K.text(336, ys[i] + 4, 'y_{' + (i + 1) + '}', { size: 13, italic: true, fill: T.ink });
      }
      s += K.text(30, 282, '채널마다 무거운 필터가 통째로 필요', { size: 11.5 });

      s += K.line(400, 20, 400, 286, { color: T.grid });

      // right: cascade
      s += K.text(430, 28, 'CAR: 필터 캐스케이드', { size: 13.5, weight: 700, fill: T.ink });
      s += K.text(430, 46, '미끄럼틀 하나에 구멍(탭)을 뚫어 흘려보낸다', { size: 11.5 });
      var xs = [516, 644, 772], y = 104;
      s += K.text(430, y - 12, 'x(t)', { size: 13, italic: true, fill: T.ink, weight: 650 });
      s += K.arrow([[430, y], [xs[0] - 46, y]], { color: T.car, width: 1.9, flow: 1, dash: '5 3' });
      for (i = 0; i < 3; i++) {
        s += K.block(xs[i] - 46, y - 24, 92, 48, 'H_{' + (i + 1) + '}', { key: 'car', sub: names[i] + ' · 2차' });
        if (i < 2) s += K.arrow([[xs[i] + 46, y], [xs[i + 1] - 46, y]], { color: T.car, width: 1.9, flow: 1, dash: '5 3' });
        var tx = xs[i] + 56;
        s += K.arrow([[tx, y], [tx, 186]], { color: T.car, width: 1.7 });
        s += K.circle(tx, y, 3, { fill: T.car });
        s += K.text(tx, 206, 'y_{' + (i + 1) + '}', { size: 13, italic: true, fill: T.ink, anchor: 'middle' });
      }
      s += K.line(xs[2] + 46, y, xs[2] + 56, y, { color: T.car, width: 1.9 });
      s += K.text(xs[0] + 56, 230, '= H_{1}·x', { size: 11.5, anchor: 'middle', mono: true });
      s += K.text(xs[1] + 56, 230, '= H_{2}·H_{1}·x', { size: 11.5, anchor: 'middle', mono: true });
      s += K.text(868, 230, '= H_{3}·H_{2}·H_{1}·x', { size: 11.5, anchor: 'end', mono: true });
      s += K.text(430, 264, '각 칸은 가벼운 2차 필터 하나. 탭 k의 응답은 앞 칸들이 모두 곱해진 것 —', { size: 11.5 });
      s += K.text(430, 282, 'CARFAC의 탭 40은 2차 필터 40개의 곱, 즉 80차 필터와 같습니다.', { size: 11.5 });
      stage.setBase(s);
    }
    api.redraw = draw; draw();
  });

  /* ---------- mel vs Greenwood: where do equal steps land? ---------- */

  K.fig('scales', function (api) {
    var W = 880, H = 400, st = { brk: 700 };
    var F0 = D.poleFreqs[n - 1], F1 = D.poleFreqs[0];
    var ctl = api.controls();
    var sl = ctl.slider({ id: 'brk', label: '꺾임 주파수 f_break', min: 50, max: 1500, log: true, value: st.brk, fmt: function (v) { return Math.round(v) + ' Hz'; }, on: function (v) { st.brk = v; draw(); } });
    ctl.seg({ id: 'preset', label: '불러오기', value: 700, options: [[700, 'Mel (700)'], [228.8, 'ERB (228.8)'], [165.4, 'Greenwood (165.4)']], on: function (v) { st.brk = v; sl.set(v, true); draw(); } });
    var stage = api.stage(W, H);
    var note = api.note();
    var octs = [31.25, 62.5, 125, 250, 500, 1000, 2000, 4000, 8000];

    function pos(f, brk) { return (C.warp(f, brk) - C.warp(F0, brk)) / (C.warp(F1, brk) - C.warp(F0, brk)); }
    function below(brk, lim) {  // how many of 71 equal steps fall below lim Hz
      var c = 0;
      for (var i = 0; i < n; i++) { var f = C.unwarp(C.warp(F0, brk) + (C.warp(F1, brk) - C.warp(F0, brk)) * i / (n - 1), brk); if (f < lim) c++; }
      return c;
    }
    function strip(y, brk, title, key) {
      var T = K.theme(), s = '', x0 = 70, x1 = W - 26, w = x1 - x0, i, h = 46;
      s += K.text(x0, y - 10, title, { size: 12.5, weight: 650, fill: T.ink });
      s += K.rect(x0, y, w, h, { fill: T.surface2 });
      // alternate octave bands
      for (i = 0; i < octs.length - 1; i++) {
        var a = Math.max(0, pos(octs[i], brk)), b = Math.min(1, pos(octs[i + 1], brk));
        if (b <= 0 || a >= 1) continue;
        if (i % 2 === 0) s += K.rect(x0 + a * w, y, (b - a) * w, h, { fill: T[key], fillOpacity: 0.16 });
      }
      // 71 equal steps
      for (i = 0; i < n; i++) { var px = x0 + w * i / (n - 1); s += K.line(px, y + h - 12, px, y + h, { color: T[key], width: 1.4 }); }
      // octave labels
      var lastX = -99;
      for (i = octs.length - 1; i >= 0; i--) {
        var p = pos(octs[i], brk);
        if (p < -0.001 || p > 1.001) continue;
        s += K.line(x0 + p * w, y, x0 + p * w, y + h - 14, { color: T.ink3 });
        if (Math.abs(x0 + p * w - lastX) < 24) continue;
        lastX = x0 + p * w;
        s += K.text(lastX, y + h + 15, K.fmt.hz(octs[i]), { anchor: 'middle', size: 11, nums: true });
      }
      s += K.rect(x0, y, w, h, { stroke: T.axis });
      return s;
    }
    function draw() {
      var T = K.theme(), s = '';
      s += strip(44, st.brk, '조절 중인 눈금 — f_break = ' + Math.round(st.brk) + ' Hz', 'ohc');
      s += strip(144, 165.4, 'Greenwood 지도 — f_break = 165.4 Hz (CARFAC이 쓰는 달팽이관 위치 지도)', 'car');
      s += K.text(70, 228, '눈금 아래 짧은 선 71개 = 이 눈금 위에 같은 간격으로 놓은 필터 칸. 색 띠 하나 = 한 옥타브(31 Hz부터 번갈아 칠함).', { size: 11 });
      // curve panel
      var P = K.plot({ w: W, y0: 240, h: 160, m: { l: 70, r: 26, t: 16, b: 40 }, x: { min: 30, max: 9400, log: true, ticks: [31.25, 62.5, 125, 250, 500, 1000, 2000, 4000, 8000], label: '주파수 (Hz)' }, y: { min: 0, max: 1, ticks: [0, 0.5, 1], label: '눈금 위 위치', fmt: function (v) { return v === 0 ? '저음 끝' : v === 1 ? '고음 끝' : '중간'; } } });
      s += P.frame;
      s += P.fn(function (f) { return pos(f, 165.4); }, { color: T.car });
      s += P.fn(function (f) { return pos(f, st.brk); }, { color: T.ohc });
      s += P.vline(st.brk, { color: T.ohc, dash: '3 3' });
      s += P.vline(165.4, { color: T.car, dash: '3 3' });
      s += K.legend(P.px0 + 12, P.py0 + 14, [{ label: '조절 중인 눈금', color: T.ohc }, { label: 'Greenwood', color: T.car }], { dir: 'col' });
      stage.setBase(s);
      var a = below(st.brk, 500), b = below(165.4, 500);
      note.textContent = '71칸 중 500 Hz 아래에 놓이는 칸: f_break ' + Math.round(st.brk) + ' Hz → ' + a + '칸, Greenwood → ' + b + '칸. 꺾임 주파수가 높을수록(Mel) 저음 쪽 칸이 줄어 저음 해상도가 뭉개집니다.';
    }
    api.redraw = draw; draw();
  });

  /* ---------- one asymmetric resonator stage ---------- */

  K.fig('stage', function (api) {
    var W = 880, H = 360, ch = 36, st = { u: 1, hover: null };
    var ctl = api.controls();
    ctl.slider({ id: 'u', label: 'OHC가 밀어주는 정도 (1 = 조용, 0 = 큰 소리)', min: 0, max: 1, step: 0.01, value: 1, fmt: function (v) { return v.toFixed(2) + ' → ζ ' + C.zetaAt(D, ch, v).toFixed(2); }, on: function (v) { st.u = v; draw(); } });
    var ck = ctl.check({ id: 'pole', label: '영점 없는 공진기(극점만)와 비교', value: false, on: function (v) { st.cmp = v; draw(); } });
    var stage = api.stage(W, H), P, fp = D.poleFreqs[ch];
    var tbl = api.table(ctl, function () {
      var rows = [], rel = [0.25, 0.5, 0.8, 1, 1.2, 1.41, 2, 3];
      rel.forEach(function (r) { rows.push([r.toFixed(2), gain(r * fp, st.u).toFixed(1), gain(r * fp, 1).toFixed(1), gain(r * fp, 0).toFixed(1)]); });
      return { head: ['f / f_pole', '현재 이득(dB)', '조용할 때(dB)', '큰 소리(dB)'], rows: rows };
    });

    function gain(f, u) { var Hc = C.stageH(D, ch, u, 2 * Math.PI * f / fs); return 10 * Math.log10(Hc[0] * Hc[0] + Hc[1] * Hc[1]); }
    function poleOnly(f, u) {
      var car = D.car, r = car.r1[ch] + car.zr[ch] * u, a0 = car.a0[ch], w = 2 * Math.PI * f / fs;
      var dr = Math.cos(2 * w) - 2 * a0 * r * Math.cos(w) + r * r, di = Math.sin(2 * w) - 2 * a0 * r * Math.sin(w);
      var k = 1 - 2 * a0 * r + r * r;
      return 10 * Math.log10(k * k / (dr * dr + di * di));
    }
    function draw() {
      var T = K.theme(), s = '';
      P = K.plot({ w: W, h: H, m: { l: 58, r: 20, t: 20, b: 44 }, x: { min: 0.2 * fp, max: 4 * fp, log: true, ticks: [0.25 * fp, 0.5 * fp, fp, 1.414 * fp, 2 * fp, 4 * fp], fmt: function (v) { var r = v / fp; return (Math.abs(r - 1.414) < 0.01 ? '√2' : (r < 1 ? r.toFixed(2).replace(/0$/, '') : String(Math.round(r)))) + '×'; }, label: '주파수 (이 칸의 극점 주파수 f_pole = ' + K.fmt.hzLong(fp) + ' 의 배수)' }, y: { min: -20, max: 12, ticks: [-18, -12, -6, 0, 6, 12], label: '이득 (dB)' } });
      s += P.frame + P.hline(0, { color: T.ink3 });
      var ord = K.ord('car', 3), refs = [[0, '큰 소리 ζ 0.35'], [0.5, '중간'], [1, '조용 ζ 0.11']];
      refs.forEach(function (r, i) { s += P.fn(function (f) { return gain(f, r[0]); }, { color: ord[i], width: 1.2, opacity: 0.75 }); });
      if (st.cmp) s += P.fn(function (f) { return poleOnly(f, st.u); }, { color: T.ink2, width: 1.8, dash: '5 4' });
      s += P.fn(function (f) { return gain(f, st.u); }, { color: T.car, width: 2.8, n: 400 });
      // annotations on the live curve
      var pk = -99, pf = fp, nt = 99, nf = fp, k;
      for (k = 0; k <= 600; k++) { var f = fp * (0.3 + 3 * k / 600), g = gain(f, st.u); if (g > pk) { pk = g; pf = f; } if (f > fp && g < nt) { nt = g; nf = f; } }
      s += K.dot(P.X(pf), P.Y(pk), T.car);
      s += K.label(P.X(pf) - 10, P.Y(pk) - 10, '극점 = 텐트 기둥: +' + pk.toFixed(1) + ' dB', { anchor: 'end', size: 12, weight: 650 });
      s += K.dot(P.X(nf), P.Y(nt), T.car);
      s += K.label(P.X(nf) + 10, P.Y(nt) + 16, '영점 = 말뚝: ' + nt.toFixed(1) + ' dB', { size: 12, weight: 650 });
      s += K.label(P.px0 + 10, P.Y(0) + 19, '저주파는 0 dB — 뒤 칸으로 그대로 통과', { size: 11.5 });
      var items = [{ label: '지금', color: T.car, width: 2.8 }, { label: '조용', color: ord[2] }, { label: '중간', color: ord[1] }, { label: '큰 소리', color: ord[0] }];
      if (st.cmp) items.push({ label: '극점만(영점 없음)', color: T.ink2, dash: '5 4' });
      s += K.legend(P.px1 - K.legendW(items) - 4, P.py0 + 12, items);
      stage.setBase(s);
      stage.setDyn('');
      tbl.refresh();
    }
    stage.onPointer(function (p) {
      if (!P || !p.inside || !P.inside(p.x, p.y)) { stage.setDyn(''); return; }
      var f = P.invX(p.x), rows = [{ label: '지금', value: gain(f, st.u).toFixed(1) + ' dB', color: K.theme().car, y: gain(f, st.u) }];
      if (st.cmp) rows.push({ label: '극점만', value: poleOnly(f, st.u).toFixed(1) + ' dB', color: K.theme().ink2, dash: '5 4', y: poleOnly(f, st.u) });
      stage.setDyn(K.crosshair(P, f, rows, (f / fp).toFixed(2) + ' × f_pole = ' + K.fmt.hzLong(f)));
    });
    api.redraw = draw; draw();
  });

  /* ---------- the cascade: stage responses multiply ---------- */

  K.fig('cascade', function (api) {
    var W = 880, H = 430, st = { tap: 40, u: 1 };
    var ctl = api.controls();
    ctl.slider({ id: 'tap', label: '들여다볼 탭', min: 1, max: 71, step: 1, value: st.tap, fmt: function (v) { return '채널 ' + v + ' (CF ' + K.fmt.hzLong(cf[v - 1]) + ')'; }, on: function (v) { st.tap = Math.round(v); draw(); } });
    ctl.slider({ id: 'u', label: 'OHC가 밀어주는 정도', min: 0, max: 1, step: 0.01, value: 1, fmt: function (v) { return v.toFixed(2) + ' → ζ ' + C.zetaAt(D, 36, v).toFixed(2); }, on: function (v) { st.u = v; calc(); draw(); } });
    var stage = api.stage(W, H), P, NF = 360, freqs = [], R = null, k;
    for (k = 0; k < NF; k++) freqs.push(20 * Math.pow(11000 / 20, k / (NF - 1)));
    var tbl = api.table(ctl, function () {
      var rows = [];
      for (var c = 4; c < n; c += 5) {
        var best = -1e9, bf = 0;
        for (var i = 0; i < NF; i++) { var v = R.db[i * n + c]; if (v > best) { best = v; bf = freqs[i]; } }
        rows.push([String(c + 1), K.fmt.hzLong(bf), best.toFixed(1)]);
      }
      return { head: ['탭(채널)', '봉우리 주파수', '봉우리 이득(dB)'], rows: rows };
    });
    function calc() { R = C.cascadeResponse(D, st.u, freqs); }
    function col(c) { var out = new Array(NF); for (var i = 0; i < NF; i++) out[i] = R.db[i * n + c]; return out; }
    function draw() {
      var T = K.theme(), s = '', tap = st.tap - 1, c, i;
      P = K.plot({ w: W, h: H, m: { l: 58, r: 20, t: 22, b: 44 }, x: { min: 20, max: 11000, log: true, ticks: [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000], label: '주파수 (Hz)' }, y: { min: -40, max: 70, ticks: [-40, -20, 0, 20, 40, 60], label: '입력에서 그 탭까지의 이득 (dB)' } });
      s += P.frame + P.hline(0, { color: T.ink3 });
      for (c = 0; c < n; c++) if (c !== tap) s += P.line(freqs, col(c), { color: T.car, width: (c + 1) % 10 === 0 ? 1.1 : 0.6, opacity: (c + 1) % 10 === 0 ? 0.5 : 0.22 });
      // the individual stages that feed the selected tap (last 10)
      var ord = T.ink2;
      for (c = Math.max(0, tap - 9); c <= tap; c++) {
        var ys = [];
        for (i = 0; i < NF; i++) { var Hc = C.stageH(D, c, st.u, 2 * Math.PI * freqs[i] / fs); ys.push(10 * Math.log10(Hc[0] * Hc[0] + Hc[1] * Hc[1])); }
        s += P.line(freqs, ys, { color: ord, width: 1.1, opacity: 0.85 });
      }
      var y = col(tap), best = -1e9, bi = 0;
      for (i = 0; i < NF; i++) if (y[i] > best) { best = y[i]; bi = i; }
      s += P.line(freqs, y, { color: T.car, width: 2.8 });
      s += K.dot(P.X(freqs[bi]), P.Y(best), T.car);
      s += K.label(P.X(freqs[bi]) + 10, P.Y(best) - 6, '탭 ' + st.tap + ': ' + (best >= 0 ? '+' : '') + best.toFixed(0) + ' dB @ ' + K.fmt.hzLong(freqs[bi]), { size: 12, weight: 650 });
      var items = [{ label: '탭 ' + st.tap + '까지 누적', color: T.car, width: 2.8 }, { label: '그 앞 10칸 각각의 응답', color: ord, width: 1.4 }, { label: '다른 탭들(10번째마다 진하게)', color: T.car, width: 1 }];
      s += K.legend(P.px0 + 10, P.py0 + 14, items, { dir: 'col' });
      stage.setBase(s); stage.setDyn('');
      tbl.refresh();
    }
    stage.onPointer(function (p) {
      if (!P || !p.inside || !P.inside(p.x, p.y)) { stage.setDyn(''); return; }
      var f = P.invX(p.x), i = Math.max(0, Math.min(NF - 1, Math.round(Math.log(f / 20) / Math.log(11000 / 20) * (NF - 1))));
      var v = R.db[i * n + st.tap - 1];
      stage.setDyn(K.crosshair(P, freqs[i], [{ label: '탭 ' + st.tap + ' 누적 이득', value: v.toFixed(1) + ' dB', color: K.theme().car, y: v }], K.fmt.hzLong(freqs[i])));
    });
    api.redraw = draw; calc(); draw();
  });
}(typeof self !== 'undefined' ? self : this));
