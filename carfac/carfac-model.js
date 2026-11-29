/* CARFAC — Cascade of Asymmetric Resonators with Fast-Acting Compression.
 *
 * A plain-JavaScript port of the digital cochlear model described in
 * R. F. Lyon, "Human and Machine Hearing" (2017), chapters 15–19, following
 * the structure of the open-source Matlab/C++ implementation:
 *
 *   CAR   cascade of two-pole–two-zero coupled-form stages      (ch. 16)
 *   DOHC  digital outer hair cell: r = r1 + drz·(1−b)·NLF(v)    (ch. 17)
 *   DIHC  digital inner hair cell: HPF → sigmoid → reservoir → 2×LPF (ch. 18)
 *   AGC   4-stage, spatially coupled, decimated loop filter     (ch. 19)
 *
 * No dependencies. Works in a browser (window.CARFAC) and in Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CARFAC = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PI = Math.PI;

  var DEFAULTS = {
    fs: 22050,
    car: {
      velocityScale: 0.1,           // NLF "scale"  (book eq. in §17.2)
      vOffset: 0.04,                // NLF "offset" — the asymmetry that makes QDTs
      minZeta: 0.10,                // damping in quiet (fully undamped by the OHC)
      maxZeta: 0.35,                // passive damping (OHC gives up)
      firstPoleTheta: 0.85 * PI,    // highest pole angle, rad/sample
      zeroRatio: Math.SQRT2,        // zero ≈ half an octave above the pole
      highFDampingCompression: 0.5,
      erbPerStep: 0.5,              // channel spacing in ERBs
      minPoleHz: 30,
      erbBreakFreq: 165.3,          // Greenwood map break frequency
      erbQ: 1000 / (24.7 * 4.37)
    },
    agc: {
      nStages: 4,
      timeConstants: [0.002, 0.008, 0.032, 0.128],
      stageGain: 2,
      decimation: [8, 2, 2, 2],
      agc1Scales: [1.0, 1.0 * Math.SQRT2, 2.0, 2.0 * Math.SQRT2],
      agc2Scales: [1.65, 1.65 * Math.SQRT2, 3.3, 3.3 * Math.SQRT2],
      mixCoeff: 0.5
    },
    ihc: {
      tauLpf: 0.00008,              // 80 µs, applied twice
      tauOut: 0.0005,               // reservoir discharge time at full conductance
      tauIn: 0.010,                 // reservoir recharge time
      acCornerHz: 20
    }
  };

  function merge(base, over) {
    var out = {}, k;
    for (k in base) out[k] = Array.isArray(base[k]) ? base[k].slice() : base[k];
    if (over) for (k in over) if (over[k] !== undefined) out[k] = Array.isArray(over[k]) ? over[k].slice() : over[k];
    return out;
  }

  /* ---------- frequency scales ---------- */

  function erbHz(cf, breakFreq, q) { return (breakFreq + cf) / q; }

  // Generic auditory scale: A·log(f/f_break + 1). 700 → mel, 228.8 → ERB-rate, 165.4 → Greenwood.
  function warp(f, fBreak) { return Math.log(f / fBreak + 1); }
  function unwarp(w, fBreak) { return fBreak * (Math.exp(w) - 1); }

  /* ---------- nonlinearities ---------- */

  // DOHC: NLF(v) = 1 / (1 + (v·scale + offset)²)
  function ohcNLF(v, scale, offset) {
    var t = v * scale + offset;
    return 1 / (1 + t * t);
  }

  // DIHC: u = HWR(x + 0.175);  g = u³ / (u³ + u² + 0.1)
  function detect(x) {
    var u = x + 0.175;
    if (u <= 0) return 0;
    var u2 = u * u, u3 = u2 * u;
    return u3 / (u3 + u2 + 0.1);
  }

  /* ---------- design ---------- */

  function stageG(car, ch, undamping) {
    var r = car.r1[ch] + car.zr[ch] * undamping;
    var a0 = car.a0[ch], c0 = car.c0[ch], h = car.h[ch];
    return (1 - 2 * r * a0 + r * r) / (1 - 2 * r * a0 + h * r * c0 + r * r);
  }

  function designFIR(nTaps, variance, meanDelay, nIter) {
    meanDelay /= nIter; variance /= nIter;
    var a, b;
    if (nTaps === 3) {
      a = (variance + meanDelay * meanDelay - meanDelay) / 2;
      b = (variance + meanDelay * meanDelay + meanDelay) / 2;
      return { fir: [a, 1 - a - b, b], ok: (1 - a - b) >= 0.2 };
    }
    a = ((variance + meanDelay * meanDelay) * 2 / 5 - meanDelay * 2 / 3) / 2;
    b = ((variance + meanDelay * meanDelay) * 2 / 5 + meanDelay * 2 / 3) / 2;
    return { fir: [a / 2, 1 - a - b, b / 2], ok: (1 - a - b) >= 0.1 };
  }

  function design(opts) {
    opts = opts || {};
    var fs = opts.fs || DEFAULTS.fs;
    var C = merge(DEFAULTS.car, opts.car);
    var A = merge(DEFAULTS.agc, opts.agc);
    var I = merge(DEFAULTS.ihc, opts.ihc);

    // Pole frequencies: equal steps on the Greenwood/ERB map, from the top down.
    var freqs = [], poleHz = C.firstPoleTheta * fs / (2 * PI);
    while (poleHz > C.minPoleHz) {
      freqs.push(poleHz);
      poleHz -= C.erbPerStep * erbHz(poleHz, C.erbBreakFreq, C.erbQ);
    }
    var n = freqs.length, ch;

    var car = {
      nCh: n,
      velocityScale: C.velocityScale,
      vOffset: C.vOffset,
      theta: new Float64Array(n),
      a0: new Float64Array(n), c0: new Float64Array(n), h: new Float64Array(n),
      r1: new Float64Array(n), zr: new Float64Array(n), g0: new Float64Array(n),
      zrCoeffs: new Float64Array(n), minZetas: new Float64Array(n)
    };
    var f = C.zeroRatio * C.zeroRatio - 1;      // h = f·c0; f = 1 puts the zero ½ octave up
    var ff = C.highFDampingCompression;
    for (ch = 0; ch < n; ch++) {
      var theta = freqs[ch] * 2 * PI / fs;
      var x = theta / PI;
      var zrc = PI * (x - ff * x * x * x);
      var minZ = C.minZeta + 0.25 * (erbHz(freqs[ch], C.erbBreakFreq, C.erbQ) / freqs[ch] - C.minZeta);
      car.theta[ch] = theta;
      car.a0[ch] = Math.cos(theta);
      car.c0[ch] = Math.sin(theta);
      car.h[ch] = Math.sin(theta) * f;
      car.zrCoeffs[ch] = zrc;
      car.minZetas[ch] = minZ;
      car.r1[ch] = 1 - zrc * C.maxZeta;                 // radius at maximum damping (passive)
      car.zr[ch] = zrc * (C.maxZeta - minZ);            // d_rz: how far the OHC can push r outward
    }
    for (ch = 0; ch < n; ch++) car.g0[ch] = stageG(car, ch, 1);

    // AGC loop filter.
    var agc = [], decim = 1, totalDC = 0, s;
    for (s = 0; s < A.nStages; s++) {
      var tau = A.timeConstants[s];
      decim *= A.decimation[s];
      var ntimes = tau * (fs / decim);
      var delay = (A.agc2Scales[s] - A.agc1Scales[s]) / ntimes;
      var spreadSq = (A.agc1Scales[s] * A.agc1Scales[s] + A.agc2Scales[s] * A.agc2Scales[s]) / ntimes;
      var nTaps = 0, nIter = 1, fir = null;
      for (;;) {
        if (nTaps === 0) nTaps = 3; else if (nTaps === 3) nTaps = 5; else nIter++;
        if (nIter > 16) throw new Error('CARFAC: AGC spatial FIR design failed');
        fir = designFIR(nTaps, spreadSq, delay, nIter);
        if (fir.ok) break;
      }
      totalDC += Math.pow(A.stageGain, s);
      agc.push({
        tau: tau,
        decimation: A.decimation[s],
        netDecimation: decim,
        epsilon: 1 - Math.exp(-decim / (tau * fs)),
        stageGain: A.stageGain,
        fir: fir.fir, nTaps: nTaps, nIter: nIter,
        spreadSq: spreadSq, delay: delay,
        mix: s === 0 ? 0 : A.mixCoeff / (tau * (fs / decim))
      });
    }
    var detectScale = 1 / totalDC;

    // IHC (book formulation: v = 1−q, y = g·v, q ← q + a(c·y − q), c = τ_in/τ_out = 20).
    var inRate = 1 / (I.tauIn * fs);
    var outRate = 1 / (I.tauOut * fs);
    var cRatio = I.tauIn / I.tauOut;
    var gRest = detect(0);
    var restCap = 1 / (1 + cRatio * gRest);
    var restOut = gRest * restCap;                 // y in quiet ("spontaneous rate")
    var satOut = 1 / (2 + cRatio);                 // mean y for a saturated 50%-duty input
    var ihc = {
      acCoeff: 2 * PI * I.acCornerHz / fs,
      lpfCoeff: 1 - Math.exp(-1 / (I.tauLpf * fs)),
      inRate: inRate, outRate: outRate, c: cRatio,
      restCap: restCap, restOut: restOut, satOut: satOut,
      outputGain: 1 / (satOut - restOut)           // maps rest → 0, saturated mean → 1
    };

    return {
      fs: fs, nCh: n, poleFreqs: Float64Array.from(freqs),
      car: car, agc: agc, ihc: ihc, detectScale: detectScale,
      params: { car: C, agc: A, ihc: I }
    };
  }

  /* ---------- state ---------- */

  function initEar(D) {
    var n = D.nCh, i, s;
    var e = {
      z1: new Float64Array(n), z2: new Float64Array(n), zA: new Float64Array(n),
      zB: new Float64Array(n), dzB: new Float64Array(n),
      zY: new Float64Array(n), g: new Float64Array(n), dg: new Float64Array(n),
      ac: new Float64Array(n), cap: new Float64Array(n),
      lpf1: new Float64Array(n), lpf2: new Float64Array(n),
      nap: new Float64Array(n),        // normalized NAP (rest = 0, saturated mean = 1)
      detect: new Float64Array(n),     // scaled NAP fed to the AGC
      agc: []
    };
    for (i = 0; i < n; i++) {
      e.zB[i] = D.car.zr[i];           // quiet: full undamping
      e.g[i] = D.car.g0[i];
      e.cap[i] = D.ihc.restCap;
      e.lpf1[i] = D.ihc.restOut;
      e.lpf2[i] = D.ihc.restOut;
    }
    for (s = 0; s < D.agc.length; s++) {
      e.agc.push({ mem: new Float64Array(n), accum: new Float64Array(n), inBuf: new Float64Array(n), tmp: new Float64Array(n), phase: 0 });
    }
    return e;
  }

  function init(D, nEars) {
    var ears = [];
    for (var i = 0; i < (nEars || 1); i++) ears.push(initEar(D));
    return { ears: ears, t: 0 };
  }

  // Hold every stage at a fixed relative undamping u (0 = passive … 1 = quiet).
  function setUndamping(D, S, u) {
    for (var e = 0; e < S.ears.length; e++) {
      var ear = S.ears[e];
      for (var ch = 0; ch < D.nCh; ch++) {
        var uu = (typeof u === 'number') ? u : u[ch];
        ear.zB[ch] = D.car.zr[ch] * uu;
        ear.dzB[ch] = 0;
        ear.g[ch] = stageG(D.car, ch, uu);
        ear.dg[ch] = 0;
      }
    }
  }

  /* ---------- per-sample steps ---------- */

  function spatialSmooth(C, mem, tmp, n) {
    var f0 = C.fir[0], f1 = C.fir[1], f2 = C.fir[2], it, i;
    for (it = 0; it < C.nIter; it++) {
      if (C.nTaps === 3) {
        for (i = 0; i < n; i++) {
          tmp[i] = f0 * mem[i > 0 ? i - 1 : 0] + f1 * mem[i] + f2 * mem[i < n - 1 ? i + 1 : n - 1];
        }
      } else {
        for (i = 0; i < n; i++) {
          var l1 = mem[i > 0 ? i - 1 : 0], l2 = mem[i > 1 ? i - 2 : (i > 0 ? 1 : 0)];
          var r1 = mem[i < n - 1 ? i + 1 : n - 1], r2 = mem[i < n - 2 ? i + 2 : (i < n - 1 ? n - 2 : n - 1)];
          tmp[i] = f0 * (l2 + l1) + f1 * mem[i] + f2 * (r1 + r2);
        }
      }
      for (i = 0; i < n; i++) mem[i] = tmp[i];
    }
  }

  // One decimating stage of the AGC loop filter. Returns true when it updated.
  function agcRecurse(D, ear, stage, input, flags) {
    var C = D.agc[stage], S = ear.agc[stage], n = D.nCh, i;
    S.phase = (S.phase + 1) % C.decimation;
    var acc = S.accum;
    for (i = 0; i < n; i++) acc[i] += input[i];
    if (S.phase !== 0) return false;

    var x = S.inBuf, inv = 1 / C.decimation;
    for (i = 0; i < n; i++) { x[i] = acc[i] * inv; acc[i] = 0; }
    if (stage < D.agc.length - 1) {
      agcRecurse(D, ear, stage + 1, x, flags);
      var next = ear.agc[stage + 1].mem, gn = C.stageGain;
      for (i = 0; i < n; i++) x[i] += gn * next[i];
    }
    var mem = S.mem, eps = C.epsilon;
    for (i = 0; i < n; i++) mem[i] += eps * (x[i] - mem[i]);
    if (!flags.noSpatial) spatialSmooth(C, mem, S.tmp, n);
    return true;
  }

  function crossCouple(D, ears, mixScale) {
    var nE = ears.length, n = D.nCh, s, e, i;
    for (s = 0; s < D.agc.length; s++) {
      if (ears[0].agc[s].phase > 0) break;
      var mix = D.agc[s].mix * mixScale;
      if (mix <= 0) continue;
      for (i = 0; i < n; i++) {
        var mean = 0;
        for (e = 0; e < nE; e++) mean += ears[e].agc[s].mem[i];
        mean /= nE;
        for (e = 0; e < nE; e++) ears[e].agc[s].mem[i] += mix * (mean - ears[e].agc[s].mem[i]);
      }
    }
  }

  function closeLoop(D, ear, flags) {
    var n = D.nCh, car = D.car, b = ear.agc[0].mem, inv = 1 / D.agc[0].decimation, ch;
    for (ch = 0; ch < n; ch++) {
      var u = 1 - b[ch];
      ear.dzB[ch] = (car.zr[ch] * u - ear.zB[ch]) * inv;
      if (!flags.fixedG) ear.dg[ch] = (stageG(car, ch, u) - ear.g[ch]) * inv;
    }
  }

  /* run(D, S, input, opt)
   *   input   Float32Array|Float64Array (one ear) or an array of them (one per ear)
   *   opt.linear     true → NLF ≡ 1 (no instantaneous OHC nonlinearity)
   *   opt.openLoop   true → AGC runs but is not fed back to the OHCs
   *   opt.vOffset    override the NLF offset (0 removes the asymmetry)
   *   opt.noSpatial  true → no cross-channel AGC coupling
   *   opt.mixScale   binaural coupling scale (1 = default 0.5 of the mean, 0 = none)
   *   opt.fixedG     true → keep g at its quiet value (shows DC-gain drift)
   *   opt.keep       {bm, nap, b} booleans: which full outputs to keep (ear 0, or all ears with opt.allEars)
   *   opt.probe      channel indices whose internal variables are recorded every sample
   *   opt.agcProbe   channel whose four AGC stage states are recorded at every AGC update
   */
  function run(D, S, input, opt) {
    opt = opt || {};
    var inputs = Array.isArray(input) ? input : [input];
    var nE = S.ears.length, nT = inputs[0].length, n = D.nCh;
    var keep = opt.keep || { bm: true, nap: true };
    var car = D.car, ihc = D.ihc;
    var a0 = car.a0, c0 = car.c0, hh = car.h, r1 = car.r1;
    var scale = car.velocityScale, offset = (opt.vOffset !== undefined) ? opt.vOffset : car.vOffset;
    var linear = !!opt.linear, openLoop = !!opt.openLoop;
    var flags = { noSpatial: !!opt.noSpatial, fixedG: !!opt.fixedG };
    var mixScale = (opt.mixScale !== undefined) ? opt.mixScale : 1;
    var acCoeff = ihc.acCoeff, lpfCoeff = ihc.lpfCoeff, inRate = ihc.inRate, outRate = ihc.outRate;
    var restOut = ihc.restOut, outGain = ihc.outputGain, detScale = D.detectScale;
    var decim1 = D.agc[0].decimation;
    var nKeepE = opt.allEars ? nE : 1;

    var out = { n: nT, nCh: n, nEars: nE, fs: D.fs, bm: [], nap: [], b: [], bTimes: null, probe: null };
    var e, ch, t, k;
    for (e = 0; e < nKeepE; e++) {
      out.bm.push(keep.bm ? new Float32Array(nT * n) : null);
      out.nap.push(keep.nap ? new Float32Array(nT * n) : null);
      out.b.push(keep.b ? new Float32Array(Math.ceil(nT / decim1) * n) : null);
    }
    var probes = opt.probe || null, P = null;
    if (probes) {
      P = [];
      for (k = 0; k < probes.length; k++) {
        P.push({
          ch: probes[k],
          v: new Float32Array(nT), nlf: new Float32Array(nT), r: new Float32Array(nT),
          undamp: new Float32Array(nT), b: new Float32Array(nT),
          x: new Float32Array(nT), bm: new Float32Array(nT),
          hp: new Float32Array(nT), cond: new Float32Array(nT), cap: new Float32Array(nT),
          y: new Float32Array(nT), nap: new Float32Array(nT)
        });
      }
      out.probe = P;
    }
    var bCount = 0;
    var agcProbe = (opt.agcProbe === undefined) ? -1 : opt.agcProbe, nS = D.agc.length;
    if (agcProbe >= 0) out.agcTrace = new Float32Array(Math.ceil(nT / decim1) * nS);

    for (t = 0; t < nT; t++) {
      var updated = false;
      for (e = 0; e < nE; e++) {
        var ear = S.ears[e];
        var z1 = ear.z1, z2 = ear.z2, zA = ear.zA, zB = ear.zB, dzB = ear.dzB, zY = ear.zY, g = ear.g, dg = ear.dg;
        var ac = ear.ac, cap = ear.cap, lpf1 = ear.lpf1, lpf2 = ear.lpf2, nap = ear.nap, det = ear.detect;
        var inOut = inputs[e < inputs.length ? e : 0][t];
        var bmOut = e < nKeepE ? out.bm[e] : null, napOut = e < nKeepE ? out.nap[e] : null;
        var base = t * n;

        for (ch = 0; ch < n; ch++) {
          /* ---- DOHC: choose the radius for this sample ---- */
          var gi = g[ch] + dg[ch]; g[ch] = gi;                 // interpolated DC-gain correction
          var zb = zB[ch] + dzB[ch]; zB[ch] = zb;              // interpolated d_rz·(1−b)
          var v = z2[ch] - zA[ch];                             // "velocity": change of V over one sample
          var nlf = 1;
          if (!linear) { var tt = v * scale + offset; nlf = 1 / (1 + tt * tt); }
          var r = r1[ch] + zb * nlf;                           // r = r1 + d_rz (1−b) NLF(v)
          zA[ch] = z2[ch];

          /* ---- CAR: rotate and shrink the state, then ripple the signal ---- */
          var p1 = z1[ch], p2 = z2[ch];
          var n1 = r * (a0[ch] * p1 - c0[ch] * p2) + inOut;    // U (input enters here)
          var n2 = r * (c0[ch] * p1 + a0[ch] * p2);            // V
          z1[ch] = n1; z2[ch] = n2;
          var xin = inOut;
          inOut = gi * (inOut + hh[ch] * n2);                  // Y = g (X + h·V) → next stage
          zY[ch] = inOut;
          if (bmOut) bmOut[base + ch] = inOut;

          /* ---- DIHC ---- */
          var hp = inOut - ac[ch];                             // 20 Hz highpass
          ac[ch] += acCoeff * hp;
          var u = hp + 0.175, cond = 0;
          if (u > 0) { var u2 = u * u, u3 = u2 * u; cond = u3 / (u3 + u2 + 0.1); }
          var cv = cap[ch];
          var y = cond * cv;                                   // y = g·v
          cap[ch] = cv - y * outRate + (1 - cv) * inRate;      // reservoir: fast out, slow in
          var l1 = lpf1[ch] + lpfCoeff * (y - lpf1[ch]); lpf1[ch] = l1;
          var l2 = lpf2[ch] + lpfCoeff * (l1 - lpf2[ch]); lpf2[ch] = l2;
          var nn = (l2 - restOut) * outGain;                   // normalized NAP
          nap[ch] = nn;
          det[ch] = nn * detScale;
          if (napOut) napOut[base + ch] = nn;

          if (P && e === 0) {
            for (k = 0; k < P.length; k++) {
              if (P[k].ch === ch) {
                var pk = P[k];
                pk.v[t] = v; pk.nlf[t] = nlf; pk.r[t] = r;
                pk.undamp[t] = car.zr[ch] > 0 ? zb * nlf / car.zr[ch] : 0;
                pk.b[t] = 1 - zb / car.zr[ch];
                pk.x[t] = xin; pk.bm[t] = inOut; pk.hp[t] = hp; pk.cond[t] = cond;
                pk.cap[t] = cv; pk.y[t] = y; pk.nap[t] = l2;
              }
            }
          }
        }

        /* ---- AGC loop filter (decimated) ---- */
        if (agcRecurse(D, ear, 0, det, flags)) updated = true;
      }

      if (updated) {
        if (nE > 1) crossCouple(D, S.ears, mixScale);
        for (e = 0; e < nE; e++) {
          if (!openLoop) closeLoop(D, S.ears[e], flags);
          if (e < nKeepE && out.b[e]) {
            var bm0 = S.ears[e].agc[0].mem, bo = out.b[e], off = bCount * n;
            for (ch = 0; ch < n; ch++) bo[off + ch] = bm0[ch];
          }
        }
        if (agcProbe >= 0) for (k = 0; k < nS; k++) out.agcTrace[bCount * nS + k] = S.ears[0].agc[k].mem[agcProbe];
        bCount++;
      }
    }
    S.t += nT;
    out.bCount = bCount;
    out.bStep = decim1;
    return out;
  }

  // Drive the AGC loop filter alone with a constant NAP pattern (normalized units) for nSamples.
  // Returns the four stage states; stage 0 is the feedback b.
  function agcSteady(D, pattern, nSamples, opt) {
    var ear = initEar(D), n = D.nCh, det = new Float64Array(n), flags = { noSpatial: !!(opt && opt.noSpatial) }, i;
    for (i = 0; i < n; i++) det[i] = pattern[i] * D.detectScale;
    for (i = 0; i < nSamples; i++) agcRecurse(D, ear, 0, det, flags);
    return ear.agc.map(function (a) { return Float64Array.from(a.mem); });
  }

  /* ---------- linear analysis (fixed undamping) ---------- */

  // H(e^{jw}) of one stage: g·(z² + (−2a0 + h c0) r z + r²) / (z² − 2 a0 r z + r²)
  function stageH(D, ch, u, w, gOverride) {
    var car = D.car;
    var r = car.r1[ch] + car.zr[ch] * u;
    var g = (gOverride !== undefined) ? gOverride : stageG(car, ch, u);
    var a0 = car.a0[ch], c0 = car.c0[ch], h = car.h[ch];
    var cw = Math.cos(w), sw = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    var bn = (-2 * a0 + h * c0) * r, bd = -2 * a0 * r, rr = r * r;
    var nr = c2 + bn * cw + rr, ni = s2 + bn * sw;
    var dr = c2 + bd * cw + rr, di = s2 + bd * sw;
    var den = dr * dr + di * di;
    return [g * (nr * dr + ni * di) / den, g * (ni * dr - nr * di) / den];
  }

  // Cumulative response from the input to every tap. u: number or per-channel array.
  // Returns {db, phase}: Float32Array(nF × nCh), row-major by frequency.
  function cascadeResponse(D, u, freqs, opt) {
    var n = D.nCh, nF = freqs.length, fixedG = opt && opt.fixedG;
    var db = new Float32Array(nF * n), ph = new Float32Array(nF * n);
    for (var i = 0; i < nF; i++) {
      var w = 2 * PI * freqs[i] / D.fs, re = 1, im = 0, acc = 0, last = 0;
      for (var ch = 0; ch < n; ch++) {
        var uu = (typeof u === 'number') ? u : u[ch];
        var H = stageH(D, ch, uu, w, fixedG ? D.car.g0[ch] : undefined);
        var nr = re * H[0] - im * H[1], ni = re * H[1] + im * H[0];
        re = nr; im = ni;
        var a = Math.atan2(H[1], H[0]);
        acc += a; last = a;
        db[i * n + ch] = 10 * Math.log10(re * re + im * im + 1e-300);
        ph[i * n + ch] = acc;
      }
    }
    return { db: db, phase: ph, nF: nF, nCh: n };
  }

  // Pole and zero positions of one stage at relative undamping u.
  function poleZero(D, ch, u) {
    var car = D.car, r = car.r1[ch] + car.zr[ch] * u;
    var thR = car.theta[ch];
    var cz = car.a0[ch] - car.h[ch] * car.c0[ch] / 2;
    var thZ = Math.acos(Math.max(-1, Math.min(1, cz)));
    return { r: r, thetaPole: thR, thetaZero: thZ,
      pole: [r * Math.cos(thR), r * Math.sin(thR)], zero: [r * Math.cos(thZ), r * Math.sin(thZ)] };
  }

  // Effective damping factor ζ of a stage at undamping u (ζ ≈ (1 − r)/θ', using the model's own compression).
  function zetaAt(D, ch, u) {
    var car = D.car;
    return (1 - (car.r1[ch] + car.zr[ch] * u)) / car.zrCoeffs[ch];
  }

  // Characteristic frequency of each tap: peak of the cascade response in quiet (u = 1).
  function characteristicFreqs(D) {
    var n = D.nCh, cf = new Float64Array(n);
    for (var ch = 0; ch < n; ch++) {
      var fp = D.poleFreqs[ch], best = -1e9, bestF = fp;
      for (var k = 0; k <= 120; k++) {
        var f = fp * (0.6 + 0.5 * k / 120);
        var w = 2 * PI * f / D.fs, re = 1, im = 0;
        for (var j = 0; j <= ch; j++) {
          var H = stageH(D, j, 1, w);
          var nr = re * H[0] - im * H[1]; im = re * H[1] + im * H[0]; re = nr;
        }
        var m = re * re + im * im;
        if (m > best) { best = m; bestF = f; }
      }
      cf[ch] = bestF;
    }
    return cf;
  }

  /* ---------- stabilized auditory image (triggered temporal integration, ch. 21) ---------- */

  // nap: Float32Array(nT × nCh). Returns frames of an SAI movie.
  //   opt.width     number of lags (samples) kept to the left of the trigger
  //   opt.future    lags kept to the right of the trigger
  //   opt.segment   samples per frame (20 ms by default)
  //   opt.triggers  trigger events per frame and channel
  function sai(nap, nT, nCh, opt) {
    opt = opt || {};
    var fs = opt.fs || DEFAULTS.fs;
    var seg = opt.segment || Math.round(0.020 * fs);
    var width = opt.width || Math.round(0.025 * fs);
    var future = opt.future || Math.round(0.002 * fs);
    var nTrig = opt.triggers || 2;
    var W = width + future;
    var img = new Float32Array(nCh * W);
    var frames = [], trigFrames = [];
    var win = Math.floor(seg / nTrig);
    for (var start = width; start + seg + future <= nT; start += seg) {
      var trigs = new Int32Array(nCh * nTrig);
      for (var ch = 0; ch < nCh; ch++) {
        for (var k = 0; k < nTrig; k++) {
          var w0 = start + k * win, best = -1e9, bt = w0;
          for (var t = w0; t < w0 + win; t++) {
            var val = nap[t * nCh + ch];
            if (val > best) { best = val; bt = t; }
          }
          trigs[ch * nTrig + k] = bt;
          var peak = best > 0 ? best : 0;
          var alpha = peak / (1 + peak);            // book §21.7: α = f/(1+f)
          if (alpha < 0.02) alpha = 0.02;
          var row = ch * W;
          for (var j = 0; j < W; j++) {
            var src = bt - width + 1 + j;           // lag = j − (width − 1); 0 at the trigger
            img[row + j] += alpha * (nap[src * nCh + ch] - img[row + j]);
          }
        }
      }
      frames.push(new Float32Array(img));
      trigFrames.push({ start: start, trigs: trigs });
    }
    return { frames: frames, triggers: trigFrames, width: width, future: future, W: W, segment: seg, nCh: nCh, nTrig: nTrig, fs: fs };
  }

  /* ---------- small signal helpers ---------- */

  function rms(arr, from, to, stride, offset) {
    var s = 0, c = 0;
    for (var i = from; i < to; i++) { var v = arr[i * stride + offset]; s += v * v; c++; }
    return Math.sqrt(s / Math.max(1, c));
  }

  function db(x) { return 20 * Math.log10(Math.max(x, 1e-12)); }

  return {
    DEFAULTS: DEFAULTS,
    design: design, init: init, run: run, setUndamping: setUndamping, agcSteady: agcSteady,
    stageG: stageG, stageH: stageH, cascadeResponse: cascadeResponse,
    poleZero: poleZero, zetaAt: zetaAt, characteristicFreqs: characteristicFreqs,
    ohcNLF: ohcNLF, detect: detect, erbHz: erbHz, warp: warp, unwarp: unwarp,
    sai: sai, rms: rms, db: db
  };
}));
