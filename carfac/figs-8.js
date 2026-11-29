/* figs-8.js — the overview at the top of the page, and the anatomy panels that sit beside each part. */
(function (root) {
  'use strict';
  var K = root.KIT, C = root.CARFAC, LAB = root.LAB, A = root.ANAT;
  var n = LAB.n, cf = LAB.cf, fs = LAB.fs;

  /* ---------- overview: x(t) → the cochlea → BM and NAP ---------- */

  K.fig('overview', function (api) {
    var W = 880, H = 452, st = { stim: 'chirp', tp: 0.42 }, loop, x, N, R, NX = 240, eB, eN, mB, mN, sp, nerveD;
    var ctl = api.controls();
    ctl.seg({ id: 'stim', label: '넣어 볼 소리', value: 'chirp', options: [['chirp', '낮은 음 → 높은 음'], ['vowel', '모음 닮은 소리'], ['burst', '1 kHz 톤'], ['click', '클릭']], on: function (v) { st.stim = v; compute(); base(); dyn(); } });
    ctl.play(function () { return loop; });
    var stage = api.stage(W, H);
    var WX = 20, WW = 150, WY = 176, WH = 96;                // waveform box
    var HX = 600, HW = 264, BY = 64, NY = 266, HH = 132;     // BM and NAP images

    function compute() {
      var dur = 0.2, L = 60;
      if (st.stim === 'chirp') x = LAB.chirp(150, 6000, L, dur);
      else if (st.stim === 'vowel') x = LAB.vowel(120, L, dur);
      else if (st.stim === 'burst') x = LAB.burst(1000, L, 0.03, 0.11, 0.06, 3);
      else x = LAB.click(L, dur, 0.03);
      R = LAB.run(x, { keep: { bm: true, nap: true } });
      N = x.length;
      eB = new Float32Array(NX * n); eN = new Float32Array(NX * n); mB = 1e-9; mN = 1e-9;
      var bm = R.bm[0], nap = R.nap[0], half = 13;
      for (var ix = 0; ix < NX; ix++) {
        var c0 = Math.round((ix + 0.5) * N / NX), a = Math.max(0, c0 - half), b = Math.min(N, c0 + half);
        for (var ch = 0; ch < n; ch++) {
          var m1 = 0, m2 = 0;
          for (var q = a; q < b; q++) { var v = bm[q * n + ch]; if (v < 0) v = -v; if (v > m1) m1 = v; var w = nap[q * n + ch]; if (w > m2) m2 = w; }
          eB[ix * n + ch] = m1; eN[ix * n + ch] = m2;
          if (m1 > mB) mB = m1; if (m2 > mN) mN = m2;
        }
      }
    }
    function base() {
      var T = K.theme(), s = '', i;
      // ① the sound
      s += K.text(WX, 116, '① 소리 파형', { size: 13, weight: 700, fill: T.ink }) + K.text(WX + 76, 116, 'x(t)', { size: 13, italic: true, fill: T.ink, weight: 650 });
      s += K.text(WX, 134, '공기 압력의 떨림', { size: 11 });
      s += K.rect(WX, WY, WW, WH, { r: 6, fill: T.surface2, fillOpacity: 0.6 });
      var mx = 1e-12; for (i = 0; i < N; i++) if (Math.abs(x[i]) > mx) mx = Math.abs(x[i]);
      var d = '';
      for (i = 0; i < WW; i++) {
        var a = Math.floor(i * N / WW), b = Math.floor((i + 1) * N / WW), lo = 1e9, hi = -1e9;
        for (var j = a; j < b; j++) { if (x[j] < lo) lo = x[j]; if (x[j] > hi) hi = x[j]; }
        d += 'M' + K.num(WX + i + 0.5) + ' ' + K.num(WY + WH / 2 - hi / mx * WH * 0.44) + 'L' + K.num(WX + i + 0.5) + ' ' + K.num(WY + WH / 2 - lo / mx * WH * 0.44 + 0.8);
      }
      s += K.path(d, { color: T.ink2, width: 1.1, cap: 'butt' });
      s += K.text(WX, WY + WH + 16, '0', { size: 10.5, nums: true }) + K.text(WX + WW, WY + WH + 16, '200 ms', { size: 10.5, anchor: 'end', nums: true });

      // ② the cochlea, with the middle ear in front of it
      sp = A.spiral(400, 236, 112, null, { dots: false });
      var me = A.middleEar(sp.pt.base[0], sp.pt.base[1], 0.6);
      s += K.text(400, 62, '② 달팽이관 — CARFAC이 흉내 내는 곳', { size: 13, weight: 700, fill: T.ink, anchor: 'middle' });
      s += K.text(400, 80, '점 = CARFAC의 탭 71개. 클수록 그 자리의 기저막이 크게 흔들리는 중', { size: 11, anchor: 'middle' });
      s += K.arrow([[WX + WW + 6, WY + WH / 2 - 4], [me.pt.canal[0] - 4, me.pt.canal[1]]], { color: T.ink2, width: 1.8 });
      s += me.svg + sp.svg;
      s += K.label(me.pt.ossicles[0] - 6, me.pt.ossicles[1] - 14, '고막 · 이소골', { size: 10.5, anchor: 'middle', fill: T.ink2 });
      var pb = sp.pt.base, pa = sp.pt.apex;
      s += K.label(pb[0] - 30, pb[1] + 34, 'Base · 고음', { size: 11, anchor: 'middle', weight: 650 });
      s += K.label(sp.pt.center[0] - 40, sp.pt.center[1] + 34, 'Apex · 저음', { size: 11, anchor: 'middle', weight: 650 });
      // auditory nerve leaving through the core of the spiral
      nerveD = 'M ' + K.num(sp.pt.center[0] + 2) + ' ' + K.num(sp.pt.center[1] + 4) + ' C 410 330 470 ' + (NY + HH / 2 + 34) + ' ' + (HX - 48) + ' ' + (NY + HH / 2 + 30);
      s += K.path(nerveD, { color: T.surface, width: 12, cap: 'round' }) + K.path(nerveD, { color: T.ihc, width: 6, opacity: 0.22, cap: 'round' });
      s += K.label(484, NY + HH / 2 + 54, '청신경 → 뇌', { size: 11, weight: 650, anchor: 'middle' });

      // ③ ④ the two outputs
      var seqC = K.seqRamp('car'), seqN = K.seqRamp('ihc');
      s += K.text(HX, BY - 26, '③ 기저막의 진동 — BM', { size: 13, weight: 700, fill: T.ink });
      s += K.text(HX, BY - 9, '71개 자리가 각각 얼마나 흔들리나', { size: 11 });
      s += K.heatImage(HX, BY, HW, HH, NX, n, function (ix, iy) { return Math.sqrt(eB[ix * n + iy] / mB); }, seqC, { smooth: true });
      s += K.rect(HX, BY, HW, HH, { stroke: T.axis });
      s += K.text(HX, NY - 26, '④ 청신경의 발화 패턴 — NAP', { size: 13, weight: 700, fill: T.ink });
      s += K.text(HX, NY - 9, '각 자리에서 뇌로 보내는 신호의 세기', { size: 11 });
      s += K.heatImage(HX, NY, HW, HH, NX, n, function (ix, iy) { return Math.sqrt(eN[ix * n + iy] / mN); }, seqN, { smooth: true });
      s += K.rect(HX, NY, HW, HH, { stroke: T.axis });
      [BY, NY].forEach(function (y0) {
        s += K.text(HX - 6, y0 + 10, '고음', { size: 10, anchor: 'end' }) + K.text(HX - 6, y0 + HH - 3, '저음', { size: 10, anchor: 'end' });
      });
      s += K.text(HX, NY + HH + 16, '0', { size: 10.5, nums: true }) + K.text(HX + HW, NY + HH + 16, '200 ms', { size: 10.5, anchor: 'end', nums: true }) + K.text(HX + HW / 2, NY + HH + 16, '시간', { size: 10.5, anchor: 'middle' });
      // arrows from the anatomy to the outputs
      var pr = sp.at(9.5);
      s += K.arrow([[pr[0] + 10, pr[1] - 4], [HX - 48, BY + HH / 2 + 8], [HX - 30, BY + HH / 2 + 8]], { color: T.car, width: 2 });
      s += K.label(pr[0] + 16, pr[1] + 20, '기저막', { size: 11, weight: 650 });
      s += K.arrow([[HX - 46, NY + HH / 2 + 30], [HX - 30, NY + HH / 2 + 30]], { color: T.ihc, width: 2 });
      stage.setBase(s);
    }
    function dyn() {
      var T = K.theme(), s = '', col = Math.max(0, Math.min(NX - 1, Math.floor(st.tp * NX))), vals = new Float32Array(n), act = 0, ch;
      for (ch = 0; ch < n; ch++) { vals[ch] = Math.sqrt(eB[col * n + ch] / mB); act += eN[col * n + ch]; }
      act = Math.min(1, Math.sqrt(act / n / mN) * 1.6);
      s += K.path(nerveD, { color: T.ihc, width: 6, opacity: 0.08 + 0.92 * act, cap: 'round' });
      s += sp.dots(vals);
      var px = WX + st.tp * WW, hx = HX + st.tp * HW;
      s += K.line(px, WY - 4, px, WY + WH + 4, { color: T.ink, width: 1.4 });
      s += K.line(hx, BY - 3, hx, BY + HH + 3, { color: T.ink, width: 1.4 }) + K.line(hx, NY - 3, hx, NY + HH + 3, { color: T.ink, width: 1.4 });
      s += K.label(px, WY - 9, (st.tp * 200).toFixed(0) + ' ms', { size: 10.5, anchor: 'middle', nums: true });
      stage.setDyn(s);
    }
    api.redraw = function () { base(); dyn(); };
    compute(); base(); dyn();
    loop = api.loop(function (dt) { st.tp += dt / 8; if (st.tp >= 1) st.tp = 0; dyn(); });
  });

  /* ---------- which part of the real ear is which part of the model ---------- */

  K.fig('anat-map', function (api) {
    var W = 880, H = 400, st = { sel: 'all' };
    var ctl = api.controls();
    ctl.seg({ id: 'sel', label: '부품을 고르면 실제 귀의 해당 부위가 강조됩니다', value: 'all', options: [['all', '전체'], ['car', '① CAR'], ['ohc', '② DOHC'], ['ihc', '③ DIHC'], ['agc', '④ AGC']], on: function (v) { st.sel = v; draw(); } });
    var stage = api.stage(W, H), note = api.note();
    var HL = { all: null, car: { bm: 1 }, ohc: { ohc: 1 }, ihc: { ihc: 1, aff: 1 }, agc: { eff: 1, effx: 1 } };
    var TXT = {
      all: '색은 모델의 부품 색과 같습니다. 파랑 = CAR, 주황 = DOHC, 청록 = DIHC, 회색 = AGC.',
      car: '① CAR ↔ 기저막과 그 위아래를 채운 림프액. 소리의 진행파가 실제로 지나가는 길입니다. 달팽이관 길이 35 mm를 약 0.4 mm씩 끊은 것이 CAR의 한 칸입니다.',
      ohc: '② DOHC ↔ 세 줄로 늘어선 외유모세포. 섬모가 꺾이는 것을 느끼고 몸통 길이를 바꿔 기저막의 움직임을 밀어 줍니다. 바닥에는 뇌간에서 온 원심성 신경이 붙어 있습니다.',
      ihc: '③ DIHC ↔ 한 줄짜리 내유모세포와, 거기서 나선신경절을 거쳐 뇌로 가는 구심성 섬유(청신경). 귀가 뇌로 보내는 신호는 사실상 여기서 나갑니다.',
      agc: '④ AGC ↔ 내유모세포 → 청신경 → 뇌간(와우핵 → 상올리브) → 원심성(MOC) 섬유 → 외유모세포로 되돌아오는 고리, 그리고 코르티 기관 안의 더 빠른 국소 회로.'
    };
    function draw() {
      var T = K.theme(), s = '', hl = HL[st.sel];
      s += K.text(24, 26, '달팽이관 한 자리의 단면 — 코르티 기관', { size: 12.5, weight: 650, fill: T.ink });
      var c = A.corti(24, 60, 1.0, hl);
      s += K.text(210, 90, '중간계 (내림프)', { size: 10.5, fill: T.ink3, anchor: 'middle' });
      s += K.text(250, 316, '고실계 (외림프)', { size: 10.5, fill: T.ink3, anchor: 'middle' });
      s += c.svg;
      s += A.callout(c.pt.tm[0] + 40, c.pt.tm[1] + 2, 388, 118, '덮개막', { anchor: 'start' });
      s += A.callout(c.pt.ihc[0], c.pt.ihc[1] - 6, 96, 138, '내유모세포', { anchor: 'end', weight: 650, sub: '한 줄' });
      s += A.callout(c.pt.ohc3[0] + 4, c.pt.ohc3[1], 372, 190, '외유모세포', { anchor: 'start', weight: 650, sub: '세 줄' });
      s += A.callout(c.pt.bm[0] + 20, c.pt.bm[1] + 2, 388, 300, '기저막', { anchor: 'start', weight: 650, below: true });
      s += A.callout(c.pt.aff[0], c.pt.aff[1], 30, 330, '구심성 섬유 → 뇌', { anchor: 'start', below: true });
      s += A.callout(c.pt.eff[0] + 14, c.pt.eff[1] - 1, 150, 352, '원심성 섬유 ← 뇌간', { anchor: 'start', below: true });
      s += A.callout(c.pt.tunnel[0], c.pt.tunnel[1], 196, 330, '코르티 터널', { anchor: 'start', below: true, size: 10.5 });

      s += K.line(448, 20, 448, 380, { color: T.grid });
      s += K.text(468, 26, '두 귀와 뇌간 — 되먹임 고리', { size: 12.5, weight: 650, fill: T.ink });
      var b = A.brainstem(462, 36, 0.96, hl);
      s += b.svg;
      [['cnL', '와우핵'], ['cnR', '와우핵'], ['soL', '상올리브'], ['soR', '상올리브']].forEach(function (q) { s += K.text(b.pt[q[0]][0], b.pt[q[0]][1] + 4, q[1], { size: 10.5, anchor: 'middle', fill: T.ink }); });
      s += K.text(b.pt.cochL[0], b.pt.cochL[1] + 42, '왼쪽 달팽이관', { size: 10.5, anchor: 'middle' }) + K.text(b.pt.cochR[0], b.pt.cochR[1] + 42, '오른쪽 달팽이관', { size: 10.5, anchor: 'middle' });
      s += K.text(b.F.x(210), b.F.y(54), '정중선', { size: 10, anchor: 'middle', fill: T.ink3 });
      s += K.legend(b.F.x(60), b.F.y(318), [{ label: '구심성 (귀 → 뇌)', color: T.ihc }, { label: '원심성 (뇌간 → 왼쪽 귀)', color: T.agc }], { size: 10.5 });
      stage.setBase(s);
      note.textContent = TXT[st.sel];
    }
    api.redraw = draw; draw();
  });

  /* ---------- side panels: where in the ear is this part? ---------- */

  function panel(id, H, draw) {
    K.fig(id, function (api) {
      var stage = api.stage(440, H, { minWidth: 330 });
      function d() { stage.setBase(draw(K.theme())); }
      api.redraw = d; d();
    });
  }

  // §2 — the cascade is the length of the cochlea
  panel('anat-car-len', 218, function (T) {
    var u = A.uncoiled(18, 30, 1.0, { bm: 1, fluid: 1 }, { wave: { peakMm: A.mmFromBase(1000), amp: 17 }, taps: true }), s = u.svg;
    s += A.callout(u.pt.oval[0] - 2, u.pt.oval[1], 16, 22, '등자뼈가 난원창을 민다', { anchor: 'start' });
    s += A.callout(u.pt.round[0], u.pt.round[1] + 4, 16, 184, '정원창', { anchor: 'start' });
    s += A.callout(u.pt.heli[0], u.pt.heli[1], 426, 22, '와우공', { anchor: 'end' });
    s += K.text(u.pt.sv[0] + 110, u.pt.sv[1] + 6, '전정계', { size: 10.5, fill: T.ink3, anchor: 'middle' }) + K.text(u.pt.st[0] + 110, u.pt.st[1] + 4, '고실계', { size: 10.5, fill: T.ink3, anchor: 'middle' });
    s += K.label(u.X(A.mmFromBase(1000)) - 14, u.yMid - 26, '진행파 →', { size: 11, weight: 650, anchor: 'end' });
    s += K.text(u.X(6), 206, 'Base · 고음', { size: 11, fill: T.ink, weight: 650, anchor: 'middle' }) + K.text(u.pt.apex[0] - 8, 206, 'Apex · 저음', { size: 11, fill: T.ink, weight: 650, anchor: 'end' });
    return s;
  });

  // §2 — the frequency map on the coiled cochlea
  panel('anat-car-map', 300, function (T) {
    var sp = A.spiral(232, 158, 126, { bm: 1 }, { octaves: [8000, 4000, 2000, 1000, 500, 250, 125] });
    var me = A.middleEar(sp.pt.base[0], sp.pt.base[1], 0.58), s = me.svg + sp.svg;
    s += K.label(sp.pt.base[0] - 30, sp.pt.base[1] + 30, 'Base', { size: 11, weight: 650, anchor: 'middle' });
    s += K.label(sp.pt.apex[0] + 4, sp.pt.apex[1] + 20, 'Apex', { size: 11, weight: 650, anchor: 'middle' });
    s += K.text(14, 22, '기저막: 입구는 좁고 뻣뻣 → 안쪽은 넓고 낭창', { size: 11 });
    return s;
  });

  // §2 — what the pole and the zero stand for, along the membrane
  panel('anat-car-seg', 200, function (T) {
    var pk = A.mmFromBase(1000), u = A.uncoiled(18, 22, 1.0, { bm: 1, fluid: 1 }, { wave: { peakMm: pk, amp: 17 } }), s = u.svg, y = 164;
    var z = [[0, pk - 5.5, T.ink3, '그대로 통과 (0 dB)'], [pk - 5.5, pk + 0.3, T.car, '증폭'], [pk + 0.3, pk + 3.2, T.ink, '급감쇠']];
    z.forEach(function (q) {
      s += K.line(u.X(q[0]) + 2, y, u.X(q[1]) - 2, y, { color: q[2], width: 4, cap: 'round' });
      s += K.text((u.X(q[0]) + u.X(q[1])) / 2, y + 17, q[3], { size: 10.5, anchor: 'middle', fill: T.ink });
    });
    s += K.label(u.X(pk), u.yMid - 30, '1 kHz의 자리', { size: 11, weight: 650, anchor: 'middle' });
    return s;
  });

  // §3 — the local resonator
  panel('anat-stage', 274, function (T) {
    var c = A.corti(20, -2, 1.0, { bm: 1 }), s = c.svg, bx = c.pt.bm[0] - 20, by = c.pt.bm[1];
    s += K.arrow([[bx, by + 14], [bx, by + 42]], { color: T.car, width: 2 }) + K.arrow([[bx, by - 12], [bx, by - 40]], { color: T.car, width: 2 });
    s += A.callout(c.pt.bm[0] - 70, c.pt.bm[1] + 6, 200, 262, '기저막', { anchor: 'end', weight: 650 });
    s += K.text(14, 22, '한 칸 = 달팽이관을 약 0.4 mm 두께로 썬 한 조각', { size: 11, fill: T.ink, weight: 650 });
    return s;
  });

  // §4 — outer hair cells
  panel('anat-ohc', 274, function (T) {
    var c = A.corti(20, -2, 1.0, { ohc: 1, eff: 1 }), s = c.svg;
    [c.pt.ohc1, c.pt.ohc, c.pt.ohc3].forEach(function (p) { s += K.arrow([[p[0], p[1] - 6], [p[0], p[1] - 20]], { color: T.ohc, width: 1.6, head: 5 }) + K.arrow([[p[0], p[1] + 6], [p[0], p[1] + 20]], { color: T.ohc, width: 1.6, head: 5 }); });
    s += A.callout(c.pt.ohc3[0] + 9, c.pt.ohc3[1] - 6, 426, 150, '외유모세포', { anchor: 'end', weight: 650, sub: '세 줄' });
    s += A.callout(c.pt.bundleO[0] + 30, c.pt.bundleO[1] - 4, 426, 40, '덮개막에 닿은 섬모', { anchor: 'end' });
    s += A.callout(c.pt.effEnd[0], c.pt.effEnd[1] + 2, 250, 262, '뇌간에서 온 원심성(MOC) 종말', { anchor: 'start' });
    return s;
  });

  // §4 — where NLF, the motor and b live inside one outer hair cell
  panel('anat-ohc-nlf', 300, function (T) {
    var h = A.hairCell(40, 34, 1.0, 'ohc', null), s = h.svg;
    s += A.callout(h.pt.bundle[0] + 2, h.pt.bundle[1] + 6, 214, 62, '① 섬모 다발', { anchor: 'start', weight: 650 });
    s += K.text(214, 78, '꺾임 → 이온 전류. 많이 꺾이면', { size: 10.5 }) + K.text(214, 93, '포화하는 S자 곡선', { size: 10.5 }) + K.text(214, 108, '→ 그 기울기가 NLF(v)', { size: 10.5, fill: T.ink, weight: 650 });
    s += A.callout(h.pt.body[0], h.pt.body[1] + 10, 214, 162, '② 몸통의 모터 (prestin)', { anchor: 'start', weight: 650 });
    s += K.text(214, 178, '전압 → 길이 변화', { size: 10.5 }) + K.text(214, 193, '→ 기저막을 밀어 주는 힘', { size: 10.5, fill: T.ink, weight: 650 });
    s += A.callout(h.pt.syn[0] + 2, h.pt.syn[1] + 2, 214, 248, '③ 바닥의 원심성 시냅스', { anchor: 'start', weight: 650 });
    s += K.text(214, 264, '뇌간의 지시로 모터를 약하게', { size: 10.5 }) + K.text(214, 279, '→ (1 − b)', { size: 10.5, fill: T.ink, weight: 650 });
    s += K.text(14, 22, '덮개막', { size: 10.5, fill: T.ink3 });
    return s;
  });

  // §4 — distortion products travel toward the apex
  panel('anat-dp', 218, function (T) {
    var f = [[1000, T.car, 'f₂ 1000'], [800, T.car, 'f₁ 800'], [600, T.ohc, '600'], [200, T.ohc, '200 Hz']];
    var u = A.uncoiled(18, 30, 1.0, { bm: 1, fluid: 1 }, { marks: f.map(function (q) { return { mm: A.mmFromBase(q[0]), color: q[1], len: 26 }; }) }), s = u.svg;
    s += K.label(u.X(A.mmFromBase(1000)) - 4, u.yMid - 32, f[0][2], { size: 10.5, anchor: 'end', weight: 650 });
    s += K.label(u.X(A.mmFromBase(800)) + 4, u.yMid - 32, f[1][2], { size: 10.5, anchor: 'start', weight: 650 });
    s += K.label(u.X(A.mmFromBase(600)), u.yMid + 42, f[2][2], { size: 10.5, anchor: 'middle', weight: 650 });
    s += K.label(u.X(A.mmFromBase(200)), u.yMid + 42, f[3][2], { size: 10.5, anchor: 'middle', weight: 650 });
    s += K.arrow([[u.X(A.mmFromBase(900)), u.yMid + 62], [u.X(A.mmFromBase(200)) + 4, u.yMid + 62]], { color: T.ohc, width: 2 });
    s += K.text(u.X(6), 206, 'Base', { size: 11, fill: T.ink, weight: 650, anchor: 'middle' }) + K.text(u.pt.apex[0] - 8, 206, 'Apex', { size: 11, fill: T.ink, weight: 650, anchor: 'end' });
    return s;
  });

  // §5 — inner hair cells
  panel('anat-ihc', 274, function (T) {
    var c = A.corti(20, -2, 1.0, { ihc: 1, aff: 1 }), s = c.svg;
    s += A.callout(c.pt.ihc[0] + 8, c.pt.ihc[1] - 2, 214, 262, '내유모세포', { anchor: 'start', weight: 650 });
    s += K.label(214 + K.textW('내유모세포', 11) * 1.06 + 6, 262, '(한 줄)', { size: 10.5, fill: T.ink2 });
    s += A.callout(c.pt.bundleI[0] + 2, c.pt.bundleI[1] - 2, 16, 40, '섬모 다발', { anchor: 'start' });
    s += A.callout(c.pt.aff[0], c.pt.aff[1], 16, 262, '구심성 섬유 → 청신경', { anchor: 'start' });
    return s;
  });

  // §5 — the four DIHC steps on one inner hair cell
  panel('anat-ihc-steps', 318, function (T) {
    var h = A.hairCell(34, 62, 1.0, 'ihc', null), s = h.svg;
    var u = A.uncoiled(236, 4, 0.48, null, {});
    s += u.svg + K.circle(u.pt.heli[0] - 4, u.pt.heli[1], 9, { stroke: T.ink, width: 1.6 });
    s += K.text(236, 92, '① 와우공: 초저주파의 압력이', { size: 10.5, fill: T.ink, weight: 650 }) + K.text(236, 107, '빠져나가는 구멍 → 20 Hz 고역통과', { size: 10.5 });
    s += A.callout(h.pt.bundle[0] + 2, h.pt.bundle[1] + 6, 212, 142, '② 섬모 끝의 통로 (MET)', { anchor: 'start', weight: 650 });
    s += K.text(212, 158, '한쪽으로 기울 때만 열림 → 시그모이드', { size: 10.5 });
    s += A.callout(h.pt.body[0] - 4, h.pt.body[1] + 8, 212, 202, '③ 세포 안의 여유분', { anchor: 'start', weight: 650 });
    s += K.text(212, 218, '전위·신경전달물질: 쓰면 닳고', { size: 10.5 }) + K.text(212, 233, '천천히 다시 참 → 저장소', { size: 10.5 });
    s += A.callout(h.pt.syn[0] + 2, h.pt.syn[1] + 2, 212, 276, '④ 시냅스 → 청신경 섬유', { anchor: 'start', weight: 650 });
    s += K.text(212, 292, '전달이 빠른 떨림을 못 따라감 → 2단 LPF', { size: 10.5 });
    s += K.text(14, 50, '덮개막', { size: 10.5, fill: T.ink3 });
    return s;
  });

  // §6 — the efferent loop
  panel('anat-agc', 296, function (T) {
    var b = A.brainstem(10, 4, 1.0, { aff: 1, eff: 1, effx: 1 }), s = b.svg;
    [['cnL', '와우핵'], ['cnR', '와우핵'], ['soL', '상올리브'], ['soR', '상올리브']].forEach(function (q) { s += K.text(b.pt[q[0]][0], b.pt[q[0]][1] + 4, q[1], { size: 10.5, anchor: 'middle', fill: T.ink }); });
    s += K.text(b.pt.cochL[0] + 4, b.pt.cochL[1] + 42, '왼쪽 귀', { size: 10.5, anchor: 'middle' }) + K.text(b.pt.cochR[0] - 4, b.pt.cochR[1] + 42, '오른쪽 귀', { size: 10.5, anchor: 'middle' });
    s += K.label(b.pt.crossed[0], b.pt.crossed[1] - 14, '원심성 (MOC) 섬유', { size: 10.5, weight: 650, anchor: 'middle' });
    s += K.label(b.F.x(250), b.F.y(212), '청신경', { size: 10.5, weight: 650 });
    return s;
  });

  // §6 — efferents land basal to the place that drove them
  panel('anat-agc-space', 208, function (T) {
    var pk = A.mmFromBase(1000), u = A.uncoiled(18, 34, 1.0, { bm: 1, fluid: 1 }, {}), s = u.svg, x = u.X(pk), k;
    // efferent endings land 0.5 … 3.2 mm toward the base of the place that drove them (about half an octave)
    s += K.arrow([[x, u.yMid - 6], [x, 18]], { color: T.ihc, width: 2 });
    s += K.label(x + 6, 24, '이 자리의 신호가 뇌간으로', { size: 10.5, weight: 650 });
    for (k = 0; k < 4; k++) { var xe = u.X(pk - 0.5 - k * 0.9); s += K.arrow([[xe - 26, 20], [xe, u.yMid - 7]], { color: T.agc, width: 1.8, head: 6, opacity: 1 - k * 0.17 }); }
    s += K.label(u.X(pk - 3.4) - 34, 24, '되먹임은 입구 쪽으로 퍼져 도착', { size: 10.5, weight: 650, anchor: 'end' });
    s += K.arrow([[u.X(8), u.yMid + 26], [u.X(18), u.yMid + 26]], { color: T.car, width: 1.8 });
    s += K.text(u.X(13), u.yMid + 42, '진행파 방향', { size: 10.5, anchor: 'middle' });
    s += K.text(u.pt.base[0], 196, 'Base', { size: 11, fill: T.ink, weight: 650, anchor: 'middle' }) + K.text(u.pt.apex[0] - 8, 196, 'Apex', { size: 11, fill: T.ink, weight: 650, anchor: 'end' });
    return s;
  });

  // §6 — both ears
  panel('anat-agc-bin', 296, function (T) {
    var b = A.brainstem(10, 4, 1.0, { eff: 1, effx: 1 }), s = b.svg;
    [['cnL', '와우핵'], ['cnR', '와우핵'], ['soL', '상올리브'], ['soR', '상올리브']].forEach(function (q) { s += K.text(b.pt[q[0]][0], b.pt[q[0]][1] + 4, q[1], { size: 10.5, anchor: 'middle', fill: T.ink }); });
    s += K.text(b.pt.cochL[0] + 4, b.pt.cochL[1] + 42, '왼쪽 귀', { size: 10.5, anchor: 'middle' }) + K.text(b.pt.cochR[0] - 4, b.pt.cochR[1] + 42, '오른쪽 귀', { size: 10.5, anchor: 'middle' });
    s += K.legend(b.F.x(150), b.F.y(238), [{ label: '왼쪽 귀의 소리가 만든 되먹임', color: T.agc, width: 2.4 }, { label: '오른쪽 귀의 소리가 만든 되먹임', color: T.agc, dash: '5 3', width: 2.4 }], { dir: 'col', size: 10.5 });
    return s;
  });

  // §7 — beyond the cochlea
  panel('anat-brain', 296, function (T) {
    var b = A.brainstem(10, 4, 1.0, { aff: 1 }, { up: true }), s = b.svg;
    [['cnL', '와우핵'], ['cnR', '와우핵'], ['soL', '상올리브'], ['soR', '상올리브'], ['icL', '하구'], ['icR', '하구']].forEach(function (q) { s += K.text(b.pt[q[0]][0], b.pt[q[0]][1] + 4, q[1], { size: 10.5, anchor: 'middle', fill: T.ink }); });
    s += K.text(b.pt.cochL[0] + 4, b.pt.cochL[1] + 42, '달팽이관', { size: 10.5, anchor: 'middle', fill: T.ink, weight: 650 }) + K.text(b.pt.cochR[0] - 4, b.pt.cochR[1] + 42, '달팽이관', { size: 10.5, anchor: 'middle', fill: T.ink, weight: 650 });
    s += K.label(b.F.x(336), b.F.y(50), '→ 시상 → 청각피질', { size: 10.5, weight: 650 });
    s += K.label(b.F.x(20), b.F.y(50), '중뇌', { size: 10.5 }) + K.label(b.F.x(20), b.F.y(146), '뇌간', { size: 10.5 });
    return s;
  });
}(typeof self !== 'undefined' ? self : this));
