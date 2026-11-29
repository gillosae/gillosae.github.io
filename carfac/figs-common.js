/* figs-common.js — one shared CARFAC design, stimuli and axis helpers for all figures. */
(function (root) {
  'use strict';
  var C = root.CARFAC, K = root.KIT;

  var D = C.design();
  var cf = C.characteristicFreqs(D);
  var fs = D.fs, n = D.nCh;

  var LAB = {
    D: D, cf: cf, fs: fs, n: n,

    // Level scale of this page: 0 dB ≙ input amplitude 1e-4, where the quiet model's
    // BM response just reaches the hair-cell threshold (same convention as book fig. 15.3).
    amp: function (dB) { return Math.pow(10, (dB - 80) / 20); },

    // Tap whose characteristic frequency is closest to f.
    chOf: function (f) {
      var best = 0, bd = 1e9;
      for (var ch = 0; ch < n; ch++) { var d = Math.abs(Math.log(cf[ch] / f)); if (d < bd) { bd = d; best = ch; } }
      return best;
    },

    tone: function (f, dB, dur, rampMs, phase) {
      var N = Math.round(dur * fs), x = new Float32Array(N), a = LAB.amp(dB), r = Math.max(1, Math.round((rampMs === undefined ? 5 : rampMs) * fs / 1000));
      for (var i = 0; i < N; i++) x[i] = a * Math.min(1, i / r) * Math.sin(2 * Math.PI * f * i / fs + (phase || 0));
      return x;
    },
    // Tone burst: silence, tone, silence (seconds), with raised-cosine ramps.
    burst: function (f, dB, pre, on, post, rampMs) {
      var N = Math.round((pre + on + post) * fs), x = new Float32Array(N), a = LAB.amp(dB);
      var n0 = Math.round(pre * fs), n1 = Math.round((pre + on) * fs), r = Math.max(1, Math.round((rampMs || 2) * fs / 1000));
      for (var i = n0; i < n1; i++) x[i] = a * K.dsp.ramp(i - n0, n1 - n0, r) * Math.sin(2 * Math.PI * f * (i - n0) / fs);
      return x;
    },
    // Sum of equal-amplitude cosines (the book's 4-tone test complex by default).
    complex: function (freqs, dB, dur, rampMs) {
      var N = Math.round(dur * fs), x = new Float32Array(N), a = LAB.amp(dB), r = Math.max(1, Math.round((rampMs === undefined ? 5 : rampMs) * fs / 1000));
      for (var i = 0; i < N; i++) {
        var s = 0;
        for (var k = 0; k < freqs.length; k++) s += Math.cos(2 * Math.PI * freqs[k] * i / fs);
        x[i] = a * Math.min(1, i / r) * s;
      }
      return x;
    },
    // Vowel-like harmonic complex: f0 with three formant bumps, rms-normalized to the level.
    vowel: function (f0, dB, dur, formants) {
      formants = formants || [[700, 130, 1], [1220, 110, 0.6], [2600, 170, 0.35]];
      var N = Math.round(dur * fs), x = new Float32Array(N), hs = [], nrm = 0, k, i;
      for (k = 1; k * f0 < 5000; k++) {
        var f = k * f0, g = 0;
        for (var j = 0; j < formants.length; j++) g += formants[j][2] / Math.sqrt(1 + 4 * Math.pow((f - formants[j][0]) / formants[j][1], 2));
        hs.push([f, g]); nrm += g * g;
      }
      nrm = Math.sqrt(nrm / 2);
      var a = LAB.amp(dB), r = Math.round(0.005 * fs);
      for (i = 0; i < N; i++) {
        var s = 0;
        for (k = 0; k < hs.length; k++) s += hs[k][1] * Math.cos(2 * Math.PI * hs[k][0] * i / fs);
        x[i] = a * Math.min(1, i / r) * s / nrm;
      }
      return x;
    },
    click: function (dB, dur, at) {
      var N = Math.round(dur * fs), x = new Float32Array(N);
      x[Math.round((at || 0.01) * fs)] = LAB.amp(dB) * 20;
      return x;
    },
    chirp: function (f0, f1, dB, dur) {
      var N = Math.round(dur * fs), x = new Float32Array(N), a = LAB.amp(dB), ph = 0, r = Math.round(0.004 * fs);
      for (var i = 0; i < N; i++) {
        var f = f0 * Math.pow(f1 / f0, i / N);
        ph += 2 * Math.PI * f / fs;
        x[i] = a * K.dsp.ramp(i, N, r) * Math.sin(ph);
      }
      return x;
    },

    // Run a fresh model on x; returns the run output plus the final state.
    run: function (x, opt) {
      var S = C.init(D, Array.isArray(x) ? x.length : 1);
      var R = C.run(D, S, x, opt);
      R.state = S;
      return R;
    },

    // Channel-axis description: tick positions (1-based channel numbers) with CF labels.
    chTicks: [1, 10, 20, 30, 40, 50, 60, 71],
    chLabel: function (ch1) { return K.fmt.hz(cf[ch1 - 1]); },

    // Second tick row under a channel axis showing each tick's CF, plus base/apex captions.
    placeAxis: function (P, o) {
      o = o || {};
      var T = K.theme(), s = '', y = P.py1 + 31;
      for (var i = 0; i < LAB.chTicks.length; i++) {
        var c = LAB.chTicks[i];
        s += K.text(P.X(c), y, LAB.chLabel(c), { anchor: 'middle', size: 10.5, fill: T.ink3, nums: true });
      }
      s += K.text(P.px0 - 8, P.py1 + 17, '채널', { anchor: 'end', size: 10.5, fill: T.ink3 });
      s += K.text(P.px0 - 8, y, 'CF(Hz)', { anchor: 'end', size: 10.5, fill: T.ink3 });
      if (o.ends !== false) {
        s += K.text(P.px0, y + 17, '◀ Base · 입구 · 고음', { size: 11, fill: T.ink2 });
        s += K.text(P.px1, y + 17, '저음 · 끝 · Apex ▶', { size: 11, fill: T.ink2, anchor: 'end' });
      }
      return s;
    },

    // Vertical channel axis labels for cochleagram panels (channel 1 at the top).
    chAxisV: function (x, y0, y1, o) {
      o = o || {};
      var T = K.theme(), s = '', ticks = o.ticks || [1, 20, 40, 60];
      for (var i = 0; i < ticks.length; i++) {
        var c = ticks[i], yy = y0 + (c - 0.5) / n * (y1 - y0);
        s += K.line(x - 4, yy, x, yy, { color: T.axis });
        s += K.text(x - 7, yy + 4, o.cf === false ? String(c) : K.fmt.hz(cf[c - 1]), { anchor: 'end', size: 10.5, nums: true });
      }
      return s;
    },

    rgb: function (c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  };

  root.LAB = LAB;
}(typeof self !== 'undefined' ? self : this));
