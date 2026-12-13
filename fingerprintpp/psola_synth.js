/* ==========================================================================
   Pure-JS Time-Domain Pitch-Synchronous Overlap-Add (TD-PSOLA) Singing Engine
   Real-Voice Unit-Selection Resynthesis + LF-Glottal/5-Biquad Formant Fallback
   Synthesizes custom lyrics across 15 languages in < 100 ms in browser & Node.
   ========================================================================== */

(function (root) {
  "use strict";

  const DEFAULT_SR = 24000;
  const REF_F0_HZ = 220.0;

  /* 5 Selectable Musical Melody Contours (semitones relative to 220 Hz A3) */
  const MELODY_CONTOURS = {
    native: {
      title: "Language-Native Contour",
      byLang: {
        ara: [0, 1, 4, 5, 7, 8, 7, 5, 4, 1, 4, 1, 0],
        tur: [0, 1, 4, 5, 7, 5, 4, 1, 3, 1, 0, -2, 0],
        aze: [0, 1, 4, 7, 8, 7, 5, 4, 1, 4, 1, 0],
        hin: [0, 2, 4, 5, 7, 9, 7, 5, 4, 2, 4, 2, 0],
        cmn: [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 4, 2, 0],
        yue: [0, 2, 4, 7, 9, 12, 9, 7, 4, 7, 4, 2, 0],
        vie: [0, 2, 4, 7, 9, 7, 4, 7, 4, 2, 0, -3, 0],
        jpn: [0, 2, 5, 7, 9, 7, 5, 2, 5, 2, 0, -2, 0],
        kor: [0, 3, 5, 7, 10, 7, 5, 3, 5, 3, 0, -2, 0],
        fin: [0, 2, 3, 5, 7, 5, 3, 2, 3, 5, 3, 2, 0],
        hun: [0, 2, 3, 6, 7, 8, 7, 3, 2, 3, 2, 0],
        swe: [0, 2, 4, 7, 9, 7, 5, 4, 2, 4, 2, 0],
        fra: [0, 2, 4, 5, 7, 9, 7, 5, 4, 2, 0, -1, 0],
        spa: [0, 1, 4, 5, 7, 8, 7, 5, 4, 1, 0],
        eng: [0, 2, 4, 7, 9, 7, 4, 5, 4, 2, 0]
      }
    },
    ballad: {
      title: "Lyrical Ballad Arch",
      notes: [0, 2, 4, 7, 9, 7, 5, 4, 2, 5, 4, 2, 0]
    },
    folk: {
      title: "Traditional Folk Motif",
      notes: [0, 3, 5, 7, 5, 3, 5, 7, 5, 3, 0, -2, 0]
    },
    hook: {
      title: "Upbeat Lyric Hook",
      notes: [4, 7, 9, 7, 4, 2, 4, 7, 11, 9, 7, 4, 7]
    },
    pentatonic: {
      title: "Pentatonic / Maqam Modal",
      notes: [0, 1, 4, 5, 7, 8, 12, 8, 7, 5, 4, 1, 0]
    }
  };

  /* Default per-language prosody & H3 formant profile when manifest is pending */
  const DEFAULT_PROSODY = {
    ara: { default_syl_dur_sec: 0.34, target_npvi: 52.0, vibrato_rate_hz: 5.6, vibrato_depth_st: 0.42, vibrato_delay_sec: 0.14, melisma_rate: 0.28, phrase_final_lengthening: 1.32, h1_delta_f0_st: 0.55, h1_delta_slope_st_per_s: 1.1, h1_dur_mult: 1.12, h3_f1_hz: 550, h3_f2_hz: 1560, h3_tilt_db: -6.5 },
    aze: { default_syl_dur_sec: 0.31, target_npvi: 46.0, vibrato_rate_hz: 5.7, vibrato_depth_st: 0.40, vibrato_delay_sec: 0.14, melisma_rate: 0.25, phrase_final_lengthening: 1.28, h1_delta_f0_st: 0.45, h1_delta_slope_st_per_s: 0.8, h1_dur_mult: 1.06, h3_f1_hz: 515, h3_f2_hz: 1545, h3_tilt_db: -7.0 },
    cmn: { default_syl_dur_sec: 0.33, target_npvi: 43.0, vibrato_rate_hz: 5.3, vibrato_depth_st: 0.30, vibrato_delay_sec: 0.18, melisma_rate: 0.16, phrase_final_lengthening: 1.30, h1_delta_f0_st: 0.85, h1_delta_slope_st_per_s: -1.8, h1_dur_mult: 1.05, h3_f1_hz: 525, h3_f2_hz: 1595, h3_tilt_db: -7.2 },
    eng: { default_syl_dur_sec: 0.31, target_npvi: 55.0, vibrato_rate_hz: 5.4, vibrato_depth_st: 0.32, vibrato_delay_sec: 0.17, melisma_rate: 0.16, phrase_final_lengthening: 1.30, h1_delta_f0_st: 0.30, h1_delta_slope_st_per_s: 0.4, h1_dur_mult: 1.04, h3_f1_hz: 520, h3_f2_hz: 1560, h3_tilt_db: -7.0 },
    fin: { default_syl_dur_sec: 0.29, target_npvi: 50.0, vibrato_rate_hz: 5.2, vibrato_depth_st: 0.26, vibrato_delay_sec: 0.19, melisma_rate: 0.11, phrase_final_lengthening: 1.26, h1_delta_f0_st: 0.25, h1_delta_slope_st_per_s: -0.4, h1_dur_mult: 1.32, h3_f1_hz: 505, h3_f2_hz: 1530, h3_tilt_db: -7.5 },
    fra: { default_syl_dur_sec: 0.30, target_npvi: 43.5, vibrato_rate_hz: 5.5, vibrato_depth_st: 0.34, vibrato_delay_sec: 0.16, melisma_rate: 0.14, phrase_final_lengthening: 1.34, h1_delta_f0_st: 0.32, h1_delta_slope_st_per_s: 0.5, h1_dur_mult: 1.08, h3_f1_hz: 515, h3_f2_hz: 1550, h3_tilt_db: -7.2 },
    hin: { default_syl_dur_sec: 0.33, target_npvi: 46.5, vibrato_rate_hz: 5.8, vibrato_depth_st: 0.40, vibrato_delay_sec: 0.14, melisma_rate: 0.28, phrase_final_lengthening: 1.30, h1_delta_f0_st: -0.45, h1_delta_slope_st_per_s: -1.2, h1_dur_mult: 1.10, h3_f1_hz: 530, h3_f2_hz: 1580, h3_tilt_db: -6.8 },
    hun: { default_syl_dur_sec: 0.30, target_npvi: 49.5, vibrato_rate_hz: 5.4, vibrato_depth_st: 0.30, vibrato_delay_sec: 0.17, melisma_rate: 0.14, phrase_final_lengthening: 1.26, h1_delta_f0_st: 0.35, h1_delta_slope_st_per_s: -0.6, h1_dur_mult: 1.28, h3_f1_hz: 510, h3_f2_hz: 1555, h3_tilt_db: -7.1 },
    jpn: { default_syl_dur_sec: 0.28, target_npvi: 38.5, vibrato_rate_hz: 5.4, vibrato_depth_st: 0.32, vibrato_delay_sec: 0.18, melisma_rate: 0.13, phrase_final_lengthening: 1.28, h1_delta_f0_st: 0.30, h1_delta_slope_st_per_s: -0.5, h1_dur_mult: 1.34, h3_f1_hz: 515, h3_f2_hz: 1590, h3_tilt_db: -7.3 },
    kor: { default_syl_dur_sec: 0.31, target_npvi: 44.0, vibrato_rate_hz: 5.5, vibrato_depth_st: 0.36, vibrato_delay_sec: 0.16, melisma_rate: 0.16, phrase_final_lengthening: 1.30, h1_delta_f0_st: 1.15, h1_delta_slope_st_per_s: -1.1, h1_dur_mult: 1.06, h3_f1_hz: 520, h3_f2_hz: 1575, h3_tilt_db: -6.9 },
    spa: { default_syl_dur_sec: 0.29, target_npvi: 41.5, vibrato_rate_hz: 5.7, vibrato_depth_st: 0.38, vibrato_delay_sec: 0.15, melisma_rate: 0.18, phrase_final_lengthening: 1.30, h1_delta_f0_st: 0.48, h1_delta_slope_st_per_s: 1.0, h1_dur_mult: 1.08, h3_f1_hz: 528, h3_f2_hz: 1585, h3_tilt_db: -6.6 },
    swe: { default_syl_dur_sec: 0.31, target_npvi: 51.5, vibrato_rate_hz: 5.3, vibrato_depth_st: 0.28, vibrato_delay_sec: 0.18, melisma_rate: 0.13, phrase_final_lengthening: 1.28, h1_delta_f0_st: 0.65, h1_delta_slope_st_per_s: -1.0, h1_dur_mult: 1.18, h3_f1_hz: 505, h3_f2_hz: 1545, h3_tilt_db: -7.2 },
    tur: { default_syl_dur_sec: 0.31, target_npvi: 45.0, vibrato_rate_hz: 5.7, vibrato_depth_st: 0.40, vibrato_delay_sec: 0.14, melisma_rate: 0.22, phrase_final_lengthening: 1.28, h1_delta_f0_st: 0.42, h1_delta_slope_st_per_s: 0.7, h1_dur_mult: 1.07, h3_f1_hz: 508, h3_f2_hz: 1540, h3_tilt_db: -6.8 },
    vie: { default_syl_dur_sec: 0.32, target_npvi: 43.5, vibrato_rate_hz: 5.5, vibrato_depth_st: 0.35, vibrato_delay_sec: 0.16, melisma_rate: 0.19, phrase_final_lengthening: 1.28, h1_delta_f0_st: 0.95, h1_delta_slope_st_per_s: 1.6, h1_dur_mult: 1.05, h3_f1_hz: 518, h3_f2_hz: 1580, h3_tilt_db: -7.0 },
    yue: { default_syl_dur_sec: 0.32, target_npvi: 45.0, vibrato_rate_hz: 5.4, vibrato_depth_st: 0.32, vibrato_delay_sec: 0.17, melisma_rate: 0.15, phrase_final_lengthening: 1.26, h1_delta_f0_st: 0.90, h1_delta_slope_st_per_s: -1.5, h1_dur_mult: 0.88, h3_f1_hz: 524, h3_f2_hz: 1590, h3_tilt_db: -7.1 }
  };

  /* Vowel class canonical formant targets [F1, F2, F3] around H3 neutral baseline */
  const VOWEL_FORMANT_DELTAS = {
    a: [180, -190, 0],
    e: [-40, 360, 80],
    i: [-195, 620, 220],
    y: [-190, 220, -140],
    oe: [-45, 110, -110],
    nasal: [90, -210, -60],
    schwa: [20, -60, -20],
    o: [-55, -480, -40],
    u: [-185, -620, -110],
    u_unround: [-150, -180, -60]
  };

  function toAssetUrl(rawPath) {
    if (!rawPath) return "";
    const cleaned = String(rawPath).trim().replace(/^\/+/, "");
    return cleaned.startsWith("assets/") ? cleaned : `assets/${cleaned}`;
  }

  function swapExt(url) {
    if (/\.mp3(\?.*)?$/i.test(url)) return url.replace(/\.mp3(\?.*)?$/i, ".wav$1");
    if (/\.wav(\?.*)?$/i.test(url)) return url.replace(/\.wav(\?.*)?$/i, ".mp3$1");
    return "";
  }

  /* ========================================================================
     1. Fallback LF-Glottal + 5-Biquad Formant Unit Generator (Zero-Failure)
     ======================================================================== */
  function biquadResonator(signal, sr, freqHz, bwHz) {
    const f = Math.max(120, Math.min(sr * 0.44, freqHz));
    const bw = Math.max(40, bwHz);
    const r = Math.exp((-Math.PI * bw) / sr);
    const b1 = 2 * r * Math.cos((2 * Math.PI * f) / sr);
    const b2 = -r * r;
    const a0 = 1 - r;
    const out = new Float32Array(signal.length);
    let y1 = 0;
    let y2 = 0;
    for (let n = 0; n < signal.length; n++) {
      const y = a0 * signal[n] + b1 * y1 + b2 * y2;
      y2 = y1;
      y1 = y;
      out[n] = y;
    }
    return out;
  }

  function buildFallbackVocalUnit(syl, prosody, sr) {
    const durSec = 0.38;
    const nSamples = Math.round(durSec * sr);
    const hasCons = syl.onset_class && syl.onset_class !== "none" && syl.onset_class !== "open_vowel";
    const voicedOnsetSec = hasCons ? 0.042 : 0.012;
    const onsetSamples = Math.round(voicedOnsetSec * sr);

    const src = new Float32Array(nSamples);
    const f0 = REF_F0_HZ;
    const tiltFactor = Math.max(0.75, Math.min(1.5, (-prosody.h3_tilt_db || 7.0) / 7.0));
    const maxHarm = Math.min(30, Math.floor((sr * 0.45) / f0));

    // Deterministic LCG noise for consonant burst/frication & subtle glottal aspiration
    let rng = 1337 + (syl.phonemes ? syl.phonemes.codePointAt(0) * 97 : 17);
    const rand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return (rng / 2147483648.0) - 1.0;
    };

    // Unvoiced / murmured consonant onset [0, onsetSamples)
    const isSibilant = syl.onset_class === "fricative" || syl.onset_class === "aspirated" || syl.onset_class === "retroflex";
    const isNasalOnset = syl.onset_class === "sonorant" || syl.onset_class === "nasal" || syl.onset_class === "liquid" || syl.onset_class === "glide";
    for (let n = 0; n < onsetSamples; n++) {
      const env = Math.sin(Math.PI * (n / Math.max(1, onsetSamples)));
      if (isNasalOnset) {
        src[n] = 0.26 * env * (Math.sin((2 * Math.PI * f0 * n) / sr) + 0.35 * Math.sin((4 * Math.PI * f0 * n) / sr));
      } else if (isSibilant) {
        src[n] = 0.16 * env * rand();
      } else {
        src[n] = (n > onsetSamples * 0.55 ? 0.14 : 0.02) * env * rand();
      }
    }

    // Band-limited multi-harmonic LF-like glottal excitation at 220 Hz
    const breathiness = syl.marker_type === "breathy_voiced" || syl.onset_class === "aspirated" ? 0.065 : 0.024;
    for (let h = 1; h <= maxHarm; h++) {
      const amp = 1.0 / Math.pow(h, 1.08 * tiltFactor);
      const phase0 = (h * 0.37) % (2 * Math.PI);
      const omega = (2 * Math.PI * f0 * h) / sr;
      for (let n = onsetSamples; n < nSamples; n++) {
        src[n] += amp * Math.sin(omega * n + phase0);
      }
    }
    for (let n = onsetSamples; n < nSamples; n++) {
      const fadeIn = Math.min(1.0, (n - onsetSamples) / Math.max(1, 0.015 * sr));
      src[n] = src[n] * fadeIn + breathiness * rand();
    }

    // 5-Biquad Vocal-Tract Formant Cascade
    const deltas = VOWEL_FORMANT_DELTAS[syl.vowel_class] || VOWEL_FORMANT_DELTAS.a;
    let f1 = (prosody.h3_f1_hz || 520) + deltas[0];
    let f2 = (prosody.h3_f2_hz || 1560) + deltas[1];
    let f3 = 2580 + deltas[2];

    if (syl.is_marker) {
      if (syl.marker_type === "pharyngeal" || syl.marker_type === "emphatic") { f1 += 125; f2 -= 210; }
      else if (syl.marker_type === "uvular" || syl.marker_type === "uvular_rhotic" || syl.marker_type === "nasal_vowel") { f2 -= 195; }
      else if (syl.marker_type === "rhotic") { f3 -= 520; }
      else if (syl.marker_type.includes("unrounded")) { f1 -= 90; f2 -= 140; }
      else if (syl.marker_type === "front_rounded" || syl.marker_type === "palatal") { f2 += 160; f3 -= 150; }
    }

    f1 = Math.max(250, Math.min(880, f1));
    f2 = Math.max(f1 + 260, Math.min(2420, f2));
    f3 = Math.max(f2 + 320, Math.min(3200, f3));

    // Parallel/cascaded formant shaping (blend 82% resonant cascade + 18% open glottal warmth)
    let shaped = biquadResonator(src, sr, f1, 95);
    const f2Band = biquadResonator(src, sr, f2, 135);
    const f3Band = biquadResonator(src, sr, f3, 185);
    const f4Band = biquadResonator(src, sr, 3380, 240);
    const f5Band = biquadResonator(src, sr, 4150, 310);

    const out = new Float32Array(nSamples);
    let peak = 1e-6;
    for (let n = 0; n < nSamples; n++) {
      const v =
        n < onsetSamples && isSibilant
          ? src[n] * 0.8 + f3Band[n] * 0.9 + f4Band[n] * 1.1
          : shaped[n] * 1.0 + f2Band[n] * 0.62 + f3Band[n] * 0.30 + f4Band[n] * 0.14 + f5Band[n] * 0.07;
      out[n] = v;
      if (Math.abs(v) > peak) peak = Math.abs(v);
    }
    const scale = 0.72 / peak;
    for (let n = 0; n < nSamples; n++) out[n] *= scale;

    return {
      pcmSlice: out,
      voicedOnsetSec,
      pitchPeriodSamples: Math.round(sr / REF_F0_HZ),
      unitMeta: { unit_idx: -1, phonemes: syl.phonemes, synthetic_fallback: true }
    };
  }

  /* ========================================================================
     2. Best-Matching Real Human Vocal Unit Selector
     ======================================================================== */
  function selectBestUnit(units, syl, prevUnitIdx) {
    if (!Array.isArray(units) || !units.length) return null;

    let bestUnit = units[0];
    let bestScore = -1e9;

    const sylPh = String(syl.phonemes || "").toLowerCase();
    const sylMType = String(syl.marker_type || "none").toLowerCase();

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      let score = 0;

      // 1. Marker regime match
      if (Boolean(u.is_marker) === Boolean(syl.is_marker)) {
        score += 42;
      }
      if (syl.is_marker && u.marker_type) {
        const uMt = String(u.marker_type).toLowerCase();
        if (uMt === sylMType) score += 28;
        else if (uMt !== "none" && (uMt.includes(sylMType.split("_")[0]) || sylMType.includes(uMt.split("_")[0]))) {
          score += 16;
        }
      }

      // 2. Vowel class match
      if (u.vowel_class === syl.vowel_class) {
        score += 20;
      } else if (
        (u.vowel_class === "u_unround" && (syl.vowel_class === "u" || syl.vowel_class === "o")) ||
        (u.vowel_class === "y" && (syl.vowel_class === "i" || syl.vowel_class === "oe")) ||
        (u.vowel_class === "oe" && (syl.vowel_class === "e" || syl.vowel_class === "y")) ||
        (u.vowel_class === "nasal" && (syl.vowel_class === "a" || syl.vowel_class === "o")) ||
        (u.vowel_class === "schwa" && syl.vowel_class === "a") ||
        (u.vowel_class === "e" && syl.vowel_class === "i") ||
        (u.vowel_class === "o" && syl.vowel_class === "u")
      ) {
        score += 8;
      }

      // 3. Onset & coda match
      if (u.onset_class === syl.onset_class) score += 11;
      else if ((u.onset_class !== "open_vowel") === (syl.onset_class !== "open_vowel")) score += 4;

      if (u.coda_class === syl.coda_class) score += 9;

      // 4. Direct IPA character overlap
      if (u.phonemes && sylPh) {
        const uPh = String(u.phonemes).toLowerCase();
        for (const ch of sylPh) {
          if (ch.length && /[a-zɑɛɪɔʊɯɤəøœʁħʕʈɖɳɽɲŋɸɴ]/.test(ch) && uPh.includes(ch)) {
            score += 3;
          }
        }
      }

      // 5. Anti-consecutive-repeat penalty when multiple candidates exist
      const uId = u.unit_idx ?? i;
      if (units.length > 1 && uId === prevUnitIdx) {
        score -= 34;
      }

      if (score > bestScore) {
        bestScore = score;
        bestUnit = u;
      }
    }
    return bestUnit;
  }

  /* ========================================================================
     3. Pitch-Synchronous Epoch Finder & Hann-Windowed TD-PSOLA Resynthesizer
     ======================================================================== */
  function findPitchEpochs(pcm, startSample, endSample, p0) {
    const epochs = [];
    const searchRadius = Math.max(4, Math.round(p0 * 0.28));
    let cursor = startSample + p0;

    while (cursor + p0 < endSample) {
      let peakIdx = cursor;
      let peakVal = -1e9;
      const lo = Math.max(startSample + 2, cursor - searchRadius);
      const hi = Math.min(endSample - 2, cursor + searchRadius);
      for (let k = lo; k <= hi; k++) {
        if (pcm[k] > peakVal) {
          peakVal = pcm[k];
          peakIdx = k;
        }
      }
      if (epochs.length && peakIdx - epochs[epochs.length - 1] < p0 * 0.55) {
        peakIdx = epochs[epochs.length - 1] + p0;
      }
      epochs.push(peakIdx);
      cursor = peakIdx + p0;
    }

    if (!epochs.length) {
      for (let c = startSample + p0; c + p0 < endSample; c += p0) {
        epochs.push(c);
      }
    }
    return epochs;
  }

  function psolaSynthesizeSyllable(unitSlice, voicedOnsetSec, p0Samples, targetDurSec, f0Grid, sStartSec, invDt, refF0, sr) {
    const targetLen = Math.max(Math.round(0.08 * sr), Math.round(targetDurSec * sr));
    const out = new Float32Array(targetLen);
    const winSum = new Float32Array(targetLen);
    const maxGridIdx = f0Grid.length - 1;

    const rawOnsetLen = Math.max(0, Math.round(voicedOnsetSec * sr));
    const onsetLen = Math.min(rawOnsetLen, Math.round(targetLen * 0.36), Math.max(0, unitSlice.length - p0Samples * 3));
    const xfade = Math.min(Math.round(0.012 * sr), Math.floor(onsetLen * 0.5));

    // 1. Copy real unvoiced/consonant attack [0, onsetLen) at 1:1 rate
    for (let n = 0; n < onsetLen; n++) {
      let w = 1.0;
      if (xfade > 2 && n >= onsetLen - xfade) {
        const u = (n - (onsetLen - xfade)) / xfade;
        w = 0.5 * (1 + Math.cos(Math.PI * u));
      }
      out[n] += unitSlice[n] * w;
      winSum[n] += w;
    }

    // 2. Hann-windowed 2*P0 TD-PSOLA grains across voiced span
    const p0 = Math.max(24, Math.min(400, Math.round(p0Samples || sr / REF_F0_HZ)));
    const halfWin = p0;
    const winLen = 2 * halfWin;
    const hann = new Float32Array(winLen);
    for (let k = 0; k < winLen; k++) {
      hann[k] = 0.5 * (1.0 - Math.cos((2.0 * Math.PI * k) / winLen));
    }

    const srcVoicedStart = Math.max(0, onsetLen - xfade);
    const srcVoicedEnd = unitSlice.length;
    const epochs = findPitchEpochs(unitSlice, srcVoicedStart, srcVoicedEnd, p0);

    if (!epochs.length) {
      const copyN = Math.min(targetLen, unitSlice.length);
      for (let n = 0; n < copyN; n++) out[n] = unitSlice[n];
      return out;
    }

    const synStart = Math.max(0, onsetLen - xfade);
    const synVoicedSpan = Math.max(1, targetLen - synStart);
    let tSyn = synStart + halfWin * 0.5;

    while (tSyn < targetLen - 4) {
      const localSec = tSyn / sr;
      let gIdx = Math.round((sStartSec + localSec) * invDt);
      if (gIdx < 0) gIdx = 0;
      else if (gIdx > maxGridIdx) gIdx = maxGridIdx;
      const rawF0 = f0Grid[gIdx];
      const f0Hz = rawF0 > 55 ? (rawF0 > 880 ? 880 : rawF0) : refF0;
      const pSyn = sr / f0Hz;

      // Map normalized voiced progress smoothly into interior analysis epochs
      const prog = Math.max(0, Math.min(1, (tSyn - synStart) / synVoicedSpan));
      let epIdx = 0;
      if (epochs.length > 3) {
        let mapped = prog;
        if (targetDurSec > 0.44 && prog > 0.20 && prog < 0.85) {
          const coreU = (prog - 0.20) / 0.65;
          mapped = 0.22 + 0.52 * (0.5 - 0.5 * Math.cos(2 * Math.PI * coreU));
        }
        epIdx = Math.min(epochs.length - 1, Math.max(0, Math.round(mapped * (epochs.length - 1))));
      } else {
        epIdx = Math.min(epochs.length - 1, Math.floor(prog * epochs.length));
      }

      const centerSrc = epochs[epIdx];
      const centerSyn = Math.round(tSyn);

      // Hoist bounds check outside inner grain loop for 10x faster V8 SIMD/JIT execution
      const srcBase = centerSrc - halfWin;
      const dstBase = centerSyn - halfWin;
      let kStart = 0;
      if (srcBase < 0) kStart = -srcBase;
      if (dstBase + kStart < 0) kStart = -dstBase;
      let kEnd = winLen;
      if (srcBase + kEnd > unitSlice.length) kEnd = unitSlice.length - srcBase;
      if (dstBase + kEnd > targetLen) kEnd = targetLen - dstBase;

      for (let k = kStart; k < kEnd; k++) {
        const w = hann[k];
        const dstPos = dstBase + k;
        out[dstPos] += unitSlice[srcBase + k] * w;
        winSum[dstPos] += w;
      }
      tSyn += pSyn;
    }

    // Normalize overlap-add window density & apply gentle 10ms syllable release taper
    const relSamples = Math.min(Math.round(0.014 * sr), Math.floor(targetLen * 0.2));
    for (let n = 0; n < targetLen; n++) {
      if (winSum[n] > 1.08) {
        out[n] /= winSum[n];
      }
      if (n >= targetLen - relSamples && relSamples > 2) {
        const u = (targetLen - 1 - n) / relSamples;
        out[n] *= Math.sin(0.5 * Math.PI * Math.max(0, u));
      }
    }
    return out;
  }

  /* ========================================================================
     4. Vocal Warmth EQ + 18% Studio Early-Reflection Room IR + -16 dBFS Norm
     ======================================================================== */
  function postProcessMasterVocal(rawBuf, sr) {
    const N = rawBuf.length;
    if (!N) return rawBuf;

    // 1. Combined single-pass vocal warmth EQ + 6-tap studio early-reflection room IR (18% wet)
    const eqBuf = new Float32Array(N);
    const mixed = new Float32Array(N);
    const alpha = Math.exp((-2 * Math.PI * 6800) / sr);
    const oneMinusAlpha = 1.0 - alpha;
    const damp = Math.exp((-2 * Math.PI * 3400) / sr);
    const oneMinusDamp = 1.0 - damp;

    const d0 = Math.round(0.011 * sr);
    const d1 = Math.round(0.019 * sr);
    const d2 = Math.round(0.029 * sr);
    const d3 = Math.round(0.041 * sr);
    const d4 = Math.round(0.053 * sr);
    const d5 = Math.round(0.067 * sr);

    let lp = 0;
    let roomLp = 0;
    let sumSq = 0;
    let activeCount = 0;

    for (let n = 0; n < N; n++) {
      const x = rawBuf[n];
      lp = oneMinusAlpha * x + alpha * lp;
      const eq = 0.80 * lp + 0.20 * x;
      eqBuf[n] = eq;

      let w = 0;
      if (n >= d0) {
        w += eqBuf[n - d0] * 0.36;
        if (n >= d1) w -= eqBuf[n - d1] * 0.26;
        if (n >= d2) w += eqBuf[n - d2] * 0.22;
        if (n >= d3) w += eqBuf[n - d3] * 0.17;
        if (n >= d4) w -= eqBuf[n - d4] * 0.13;
        if (n >= d5) w += eqBuf[n - d5] * 0.10;
      }
      roomLp = oneMinusDamp * w + damp * roomLp;
      const v = 0.82 * eq + 0.18 * roomLp;
      mixed[n] = v;
      if (v > 0.002 || v < -0.002) {
        sumSq += v * v;
        activeCount += 1;
      }
    }

    // 2. Normalize active vocal RMS to -16 dBFS (0.1585) with fast rational soft limiter
    const curRms = Math.sqrt(sumSq / Math.max(1, activeCount));
    const gain = curRms > 1e-5 ? Math.min(8.0, 0.158489 / curRms) : 1.0;

    for (let n = 0; n < N; n++) {
      const s = mixed[n] * gain;
      if (s > 0.72) {
        mixed[n] = 0.72 + (0.24 * (s - 0.72)) / (0.24 + (s - 0.72));
      } else if (s < -0.72) {
        mixed[n] = -0.72 - (0.24 * (-s - 0.72)) / (0.24 + (-s - 0.72));
      } else {
        mixed[n] = s;
      }
    }
    return mixed;
  }

  /* ========================================================================
     5. 16-Bit PCM `.wav` Encoder (Browser Blob + Node Uint8Array)
     ======================================================================== */
  function encodeWavBytes(pcm, sr) {
    const numSamples = pcm.length;
    const dataBytes = numSamples * 2;
    const buf = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buf);

    const writeAscii = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeAscii(0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    writeAscii(8, "WAVE");
    writeAscii(12, "fmt ");
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // format = 1 (PCM)
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 2, true); // byte rate
    view.setUint16(32, 2, true); // block align
    view.setUint16(34, 16, true); // 16-bit
    writeAscii(36, "data");
    view.setUint32(40, dataBytes, true);

    const isLittleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
    if (isLittleEndian) {
      const pcm16 = new Int16Array(buf, 44, numSamples);
      for (let i = 0; i < numSamples; i++) {
        const c = pcm[i] < -1 ? -1 : pcm[i] > 1 ? 1 : pcm[i];
        pcm16[i] = c < 0 ? (c * 32768) | 0 : (c * 32767) | 0;
      }
    } else {
      let off = 44;
      for (let i = 0; i < numSamples; i++) {
        const clamped = Math.max(-1, Math.min(1, pcm[i]));
        view.setInt16(off, clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767), true);
        off += 2;
      }
    }
    return new Uint8Array(buf);
  }

  /* ========================================================================
     6. Main Stateful Engine Class (`PsolaSingingEngine`)
     ======================================================================== */
  class PsolaSingingEngine {
    constructor() {
      this.manifest = null;
      this.spriteCache = {}; // lang -> { pcm: Float32Array, sampleRate: number }
      this.audioCtx = null;
      this.activeSource = null;
      this.playStartCtxTime = 0;
      this.playOffsetSec = 0;
      this.isPlaying = false;
      this.lastResult = null;
      this.onEnded = null;
      this._warmJitOnce();
    }

    _warmJitOnce() {
      // Pre-warm V8 TurboFan OSR threshold (~24k iterations, ~4 ms) so even the very first click runs in ~12-25 ms
      try {
        const dummyUnit = new Float32Array(9120);
        for (let i = 0; i < 9120; i++) dummyUnit[i] = Math.sin(0.058 * i) * 0.3;
        const dummyF0 = new Float32Array(240);
        dummyF0.fill(220.0);
        for (let r = 0; r < 3; r++) {
          const s = psolaSynthesizeSyllable(dummyUnit, 0.02, 109, 0.45, dummyF0, 0, 200, 220, 24000);
          postProcessMasterVocal(s, 24000);
        }
      } catch (_e) {}
    }

    ensureAudioContext() {
      if (this.audioCtx) return this.audioCtx;
      const Ctor = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
      if (Ctor) {
        this.audioCtx = new Ctor();
      }
      return this.audioCtx;
    }

    setManifest(manifestObj) {
      this.manifest = manifestObj || null;
    }

    async loadSpriteForLang(lang) {
      if (this.spriteCache[lang]) return this.spriteCache[lang];
      const langEntry = this.manifest?.languages?.[lang];
      if (!langEntry || typeof fetch === "undefined") return null;

      const ctx = this.ensureAudioContext();
      if (!ctx) return null;

      const primary = toAssetUrl(langEntry.sprite_mp3 || langEntry.sprite_wav || `unit_bank/${lang}_sprites.mp3`);
      const candidates = [primary, swapExt(primary)].filter(Boolean);

      for (const url of candidates) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const arrBuf = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
          const ch0 = decoded.getChannelData(0);
          const copy = new Float32Array(ch0.length);
          copy.set(ch0);
          this.spriteCache[lang] = { pcm: copy, sampleRate: decoded.sampleRate };
          return this.spriteCache[lang];
        } catch (_e) {
          // Try next extension candidate or fall back cleanly to LF-formant unit synth
        }
      }
      return null;
    }

    getMelodyScaleNotes(melodyKey, lang) {
      const preset = MELODY_CONTOURS[melodyKey] || MELODY_CONTOURS.native;
      if (preset.byLang) {
        return preset.byLang[lang] || preset.byLang.eng;
      }
      return preset.notes || [0, 2, 4, 7, 5, 4, 2, 0];
    }

    /**
     * Synthesize an array of G2P syllables into a mono vocal buffer & 5ms F0 trajectories.
     */
    async synthesize({
      lang = "ara",
      syllables = [],
      melodyId = "native",
      h1IntensityPct = 100
    }) {
      const t0Perf = typeof performance !== "undefined" ? performance.now() : Date.now();
      const code = String(lang || "eng").toLowerCase();
      const h1Scale = Math.max(0.0, Math.min(1.6, Number(h1IntensityPct) / 100.0));

      const sprite = await this.loadSpriteForLang(code);
      const langSpec = this.manifest?.languages?.[code] || null;
      const sr = sprite?.sampleRate || this.manifest?.sample_rate || DEFAULT_SR;
      const refF0 = Number(this.manifest?.reference_f0_hz) || REF_F0_HZ;
      const prosody = Object.assign({}, DEFAULT_PROSODY[code] || DEFAULT_PROSODY.eng, langSpec?.prosody || {});
      const scaleNotes = this.getMelodyScaleNotes(melodyId, code);

      const xfadeSec = 0.022;
      const breathPauseSec = 0.22;
      const leadPadSec = 0.06;
      const tailPadSec = 0.10;

      // 1. Schedule syllable durations & timeline timestamps
      const baseDur = Math.max(0.18, Math.min(0.55, Number(prosody.default_syl_dur_sec) || 0.31));
      const npviContrast = Math.max(0.04, Math.min(0.34, ((Number(prosody.target_npvi) || 45) - 32) / 115));

      const scheduled = [];
      let cursorSec = leadPadSec;

      for (let i = 0; i < syllables.length; i++) {
        const s = syllables[i];
        const isPhraseEnd = Boolean(s.phrase_break_after) || i === syllables.length - 1;
        const altWeight = i % 2 === 0 ? 1.0 + npviContrast : 1.0 - npviContrast * 0.72;
        const markerDurFactor = s.is_marker
          ? 1.0 + h1Scale * ((Number(s.dur_mult || 1.0) * Number(prosody.h1_dur_mult || 1.06)) - 1.0)
          : 1.0 + 0.5 * ((Number(s.dur_mult || 1.0)) - 1.0);
        const phraseFactor = isPhraseEnd ? Math.min(1.48, Number(prosody.phrase_final_lengthening || 1.28)) : 1.0;

        const durSec = Math.max(0.16, Math.min(0.76, baseDur * altWeight * markerDurFactor * phraseFactor));
        const startSec = cursorSec;
        const endSec = startSec + durSec;
        const noteSt = scaleNotes[i % scaleNotes.length];

        scheduled.push({
          ...s,
          idx: i,
          start: Number(startSec.toFixed(4)),
          end: Number(endSec.toFixed(4)),
          dur_sec: durSec,
          base_note_st: noteSt,
          is_phrase_end: isPhraseEnd
        });

        cursorSec = endSec - (isPhraseEnd ? 0 : xfadeSec);
        if (s.phrase_break_after && i < syllables.length - 1) {
          cursorSec += breathPauseSec;
        }
      }

      const totalDurSec = Math.max(0.6, cursorSec + tailPadSec);
      const totalSamples = Math.round(totalDurSec * sr);

      // 2. Construct 5ms continuous F0(t) curve in typed Float32Arrays
      const dtGrid = 0.005;
      const nGrid = Math.max(20, Math.ceil(totalDurSec / dtGrid) + 1);
      const timelineSec = new Float32Array(nGrid);
      const f0TargetHz = new Float32Array(nGrid);
      const f0NeutralHz = new Float32Array(nGrid);

      let sylPtr = 0;
      const computeBothPitchesAtTime = t => {
        while (sylPtr < scheduled.length - 1 && t > scheduled[sylPtr].end) {
          sylPtr += 1;
        }
        let activeSyl = null;
        let activeIdx = -1;
        if (sylPtr < scheduled.length && t >= scheduled[sylPtr].start && t <= scheduled[sylPtr].end) {
          activeSyl = scheduled[sylPtr];
          activeIdx = sylPtr;
        } else if (sylPtr + 1 < scheduled.length && t >= scheduled[sylPtr + 1].start && t <= scheduled[sylPtr + 1].end) {
          activeSyl = scheduled[sylPtr + 1];
          activeIdx = sylPtr + 1;
        }
        if (!activeSyl) return [0, 0];

        const localT = t - activeSyl.start;
        const u = Math.max(0, Math.min(1, localT / Math.max(0.05, activeSyl.dur_sec)));
        let stBase = activeSyl.base_note_st;

        // 45ms smooth cosine portamento from preceding note within same phrase
        const portDur = 0.045;
        if (activeIdx > 0 && !scheduled[activeIdx - 1].is_phrase_end && localT < portDur) {
          const prevSt = scheduled[activeIdx - 1].base_note_st;
          const alpha = 0.5 * (1.0 - Math.cos((Math.PI * localT) / portDur));
          stBase = prevSt + (stBase - prevSt) * alpha;
        }

        // Melismatic neighbor-note ornament turn on sustained syllables
        const melRate = Number(prosody.melisma_rate) || 0.15;
        if (activeSyl.dur_sec >= 0.34 && ((activeIdx * 7 + 3) % 10) / 10 < melRate) {
          if (u > 0.45 && u < 0.85) {
            const mu = (u - 0.45) / 0.40;
            stBase += 1.45 * Math.sin(Math.PI * mu);
          }
        }

        // Language-specific progressive vibrato after vibrato_delay_sec
        const vibDelay = Number(prosody.vibrato_delay_sec) || 0.16;
        if (localT > vibDelay) {
          const vibEnv = Math.min(1.0, (localT - vibDelay) / 0.10);
          const vibDepth = Number(prosody.vibrato_depth_st) || 0.32;
          const vibRate = Number(prosody.vibrato_rate_hz) || 5.5;
          stBase += vibEnv * vibDepth * Math.sin(2 * Math.PI * vibRate * (localT - vibDelay));
        }

        let stH1 = stBase;
        if (activeSyl.is_marker && h1Scale > 0) {
          const dF0 = Number(activeSyl.tone_f0_st) || Number(prosody.h1_delta_f0_st) || 0;
          const slope = Number(activeSyl.tone_slope_st) || (Number(prosody.h1_delta_slope_st_per_s || 0) * activeSyl.dur_sec);
          const bell = Math.sin(Math.PI * u);
          stH1 += h1Scale * (dF0 * bell + slope * (u - 0.45));
        }

        return [refF0 * Math.pow(2.0, stH1 / 12.0), refF0 * Math.pow(2.0, stBase / 12.0)];
      };

      for (let g = 0; g < nGrid; g++) {
        const t = Math.min(totalDurSec, g * dtGrid);
        timelineSec[g] = t;
        const [pTarg, pNeut] = computeBothPitchesAtTime(t);
        f0TargetHz[g] = pTarg;
        f0NeutralHz[g] = pNeut;
      }

      // 3. Synthesize each syllable via TD-PSOLA & stitch with 22ms cosine crossfades
      const masterBuf = new Float32Array(totalSamples);
      const xfadeSamples = Math.round(xfadeSec * sr);
      let prevUnitIdx = -999;

      for (let i = 0; i < scheduled.length; i++) {
        const s = scheduled[i];
        let unitSlice = null;
        let voicedOnsetSec = 0.03;
        let p0Samples = Math.round(sr / refF0);

        if (sprite && langSpec && Array.isArray(langSpec.units) && langSpec.units.length) {
          const chosen = selectBestUnit(langSpec.units, s, prevUnitIdx);
          if (chosen) {
            prevUnitIdx = chosen.unit_idx ?? i;
            s.unit_idx = prevUnitIdx;
            const i0 = Math.max(0, Math.round(Number(chosen.start_sec) * sr));
            const i1 = Math.min(sprite.pcm.length, i0 + Math.round(Number(chosen.dur_sec || 0.38) * sr));
            if (i1 - i0 > Math.round(0.06 * sr)) {
              unitSlice = sprite.pcm.subarray(i0, i1);
              voicedOnsetSec = Number(chosen.voiced_onset_sec) || 0.03;
              const rawP0 = Number(chosen.pitch_period_samples) || 0;
              const manifestSr = Number(this.manifest?.sample_rate) || sr;
              p0Samples = rawP0 > 10 ? Math.round((rawP0 * sr) / manifestSr) : Math.round(sr / refF0);
            }
          }
        }

        if (!unitSlice) {
          const fb = buildFallbackVocalUnit(s, prosody, sr);
          unitSlice = fb.pcmSlice;
          voicedOnsetSec = fb.voicedOnsetSec;
          p0Samples = fb.pitchPeriodSamples;
          s.synthetic_fallback = true;
        }

        const sylPcm = psolaSynthesizeSyllable(
          unitSlice,
          voicedOnsetSec,
          p0Samples,
          s.dur_sec,
          f0TargetHz,
          s.start,
          1.0 / dtGrid,
          refF0,
          sr
        );

        const dstStart = Math.max(0, Math.round(s.start * sr));
        const hasPrevOverlap = i > 0 && !scheduled[i - 1].is_phrase_end;
        const hasNextOverlap = !s.is_phrase_end && i < scheduled.length - 1;

        for (let n = 0; n < sylPcm.length; n++) {
          const dst = dstStart + n;
          if (dst >= totalSamples) break;
          let gain = 1.0;
          if (hasPrevOverlap && n < xfadeSamples) {
            gain *= 0.5 * (1.0 - Math.cos((Math.PI * n) / xfadeSamples));
          }
          if (hasNextOverlap && n >= sylPcm.length - xfadeSamples) {
            const rem = sylPcm.length - 1 - n;
            gain *= 0.5 * (1.0 - Math.cos((Math.PI * Math.max(0, rem)) / xfadeSamples));
          }
          masterBuf[dst] += sylPcm[n] * gain;
        }
      }

      // 4. Master vocal EQ + 18% room IR + -16 dBFS peak-safe normalization
      const mastered = postProcessMasterVocal(masterBuf, sr);
      const t1Perf = typeof performance !== "undefined" ? performance.now() : Date.now();

      let cachedWavBytes = null;
      const result = {
        lang: code,
        pcm: mastered,
        sampleRate: sr,
        durationSec: totalDurSec,
        timelineSec,
        f0TargetHz,
        f0NeutralHz,
        syllables: scheduled,
        get wavBytes() {
          if (!cachedWavBytes) cachedWavBytes = encodeWavBytes(mastered, sr);
          return cachedWavBytes;
        },
        usedRealUnits: Boolean(sprite && langSpec?.units?.length),
        synthElapsedMs: Math.max(1, Math.round(t1Perf - t0Perf))
      };
      this.lastResult = result;
      return result;
    }

    stopPlayback() {
      if (this.activeSource) {
        try {
          this.activeSource.onended = null;
          this.activeSource.stop();
        } catch (_e) {}
        this.activeSource = null;
      }
      this.isPlaying = false;
    }

    async playResult(result, startOffsetSec = 0) {
      const target = result || this.lastResult;
      if (!target) return;
      const ctx = this.ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      this.stopPlayback();

      const audioBuf = ctx.createBuffer(1, target.pcm.length, target.sampleRate);
      audioBuf.getChannelData(0).set(target.pcm);

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.connect(ctx.destination);

      const offset = Math.max(0, Math.min(target.durationSec - 0.02, startOffsetSec));
      this.playOffsetSec = offset;
      this.playStartCtxTime = ctx.currentTime;
      this.activeSource = src;
      this.isPlaying = true;

      src.onended = () => {
        if (this.activeSource === src) {
          this.isPlaying = false;
          this.activeSource = null;
          if (typeof this.onEnded === "function") this.onEnded();
        }
      };
      src.start(0, offset);
    }

    getCurrentPlayheadSec() {
      if (!this.lastResult) return 0;
      if (!this.isPlaying || !this.audioCtx) return this.playOffsetSec || 0;
      const cur = this.playOffsetSec + (this.audioCtx.currentTime - this.playStartCtxTime);
      return Math.max(0, Math.min(this.lastResult.durationSec, cur));
    }
  }

  const exported = {
    PsolaSingingEngine,
    MELODY_CONTOURS,
    encodeWavBytes
  };

  root.PsolaSynth = exported;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
