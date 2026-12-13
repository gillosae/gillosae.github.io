/* Interactive 2D Vocal Explorer + Synchronized Phoneme/Marker/F0 Canvas + Blind ABX Probe */

const LANG_COLORS = {
  ara: "#f59e0b", eng: "#3b82f6", swe: "#60a5fa", fra: "#ec4899", spa: "#f43f5e",
  hin: "#a855f7", cmn: "#ef4444", yue: "#fb7185", vie: "#14b8a6", jpn: "#eab308",
  kor: "#22c55e", tur: "#f97316", aze: "#fb923c", fin: "#38bdf8", hun: "#818cf8"
};

const LANG_NAMES = {
  ara: "Arabic", aze: "Azerbaijani", cmn: "Mandarin", eng: "English", fin: "Finnish",
  fra: "French", hin: "Hindi", hun: "Hungarian", jpn: "Japanese", kor: "Korean",
  spa: "Spanish", swe: "Swedish", tur: "Turkish", vie: "Vietnamese", yue: "Cantonese"
};

let demoBundle = null;
let abxManifest = null;
let currentProj = "umap";
let activeSlerpPath = null;
let selectedSeg = null;
let audioMode = "orig"; // "orig" | "delex"
let abxTrial = null;
let abxCorrectCount = 0;
let abxTotalCount = 0;
let abxAnswered = false;
const abxAudio = new Audio();

const mapCanvas = document.getElementById("mapCanvas");
const mapCtx = mapCanvas.getContext("2d");
const tlCanvas = document.getElementById("timelineCanvas");
const tlCtx = tlCanvas.getContext("2d");
const audioPlayer = document.getElementById("audioPlayer");

function colorForLang(lg) {
  return LANG_COLORS[lg] || "#38bdf8";
}

function getCoord(item) {
  return currentProj === "umap" ? [item.umap_x, item.umap_y] : [item.pca_x, item.pca_y];
}

function computeViewport() {
  const pts = [];
  (demoBundle.background_points || []).forEach(p => pts.push(getCoord(p)));
  (demoBundle.prototypes || []).forEach(p => pts.push(getCoord(p)));
  (demoBundle.centroids || []).forEach(c => pts.push(getCoord(c)));
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  pts.forEach(([x, y]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  });
  const padX = Math.max((maxX - minX) * 0.12, 0.5);
  const padY = Math.max((maxY - minY) * 0.12, 0.5);
  return { minX: minX - padX, maxX: maxX + padX, minY: minY - padY, maxY: maxY + padY };
}

function toScreen(x, y, vp) {
  const sx = ((x - vp.minX) / (vp.maxX - vp.minX)) * mapCanvas.width;
  const sy = mapCanvas.height - ((y - vp.minY) / (vp.maxY - vp.minY)) * mapCanvas.height;
  return [sx, sy];
}

function drawMap() {
  if (!demoBundle) return;
  const vp = computeViewport();
  mapCtx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);

  // 1. Background segments
  (demoBundle.background_points || []).forEach(p => {
    const [x, y] = toScreen(...getCoord(p), vp);
    mapCtx.fillStyle = colorForLang(p.lang) + "44";
    mapCtx.beginPath();
    mapCtx.arc(x, y, 3.2, 0, Math.PI * 2);
    mapCtx.fill();
  });

  // 2. Active SLERP path trajectory
  if (activeSlerpPath) {
    mapCtx.strokeStyle = "#facc15";
    mapCtx.lineWidth = 2.5;
    mapCtx.setLineDash([6, 4]);
    mapCtx.beginPath();
    activeSlerpPath.steps.forEach((st, idx) => {
      const [sx, sy] = toScreen(...getCoord(st), vp);
      if (idx === 0) mapCtx.moveTo(sx, sy);
      else mapCtx.lineTo(sx, sy);
    });
    mapCtx.stroke();
    mapCtx.setLineDash([]);
  }

  // 3. Clickable Medoid Archetypes & Boundary Outliers
  (demoBundle.prototypes || []).forEach(p => {
    const [sx, sy] = toScreen(...getCoord(p), vp);
    const isSel = selectedSeg && selectedSeg.segment_id === p.segment_id;
    mapCtx.fillStyle = colorForLang(p.lang);
    mapCtx.strokeStyle = isSel ? "#ffffff" : "#0f172a";
    mapCtx.lineWidth = isSel ? 3 : 1.2;

    if (p.prototype_role === "boundary_outlier") {
      const r = isSel ? 8 : 5.5;
      mapCtx.beginPath();
      mapCtx.moveTo(sx, sy - r);
      mapCtx.lineTo(sx + r, sy);
      mapCtx.lineTo(sx, sy + r);
      mapCtx.lineTo(sx - r, sy);
      mapCtx.closePath();
      mapCtx.fill();
      mapCtx.stroke();
    } else {
      mapCtx.beginPath();
      mapCtx.arc(sx, sy, isSel ? 8.5 : 6, 0, Math.PI * 2);
      mapCtx.fill();
      mapCtx.stroke();
    }
  });

  // 4. Language Centroids
  (demoBundle.centroids || []).forEach(c => {
    const [sx, sy] = toScreen(...getCoord(c), vp);
    mapCtx.fillStyle = colorForLang(c.lang);
    mapCtx.strokeStyle = "#ffffff";
    mapCtx.lineWidth = 2.2;
    mapCtx.beginPath();
    mapCtx.arc(sx, sy, 10, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.stroke();

    mapCtx.fillStyle = "#ffffff";
    mapCtx.font = "bold 11px sans-serif";
    mapCtx.textAlign = "center";
    mapCtx.fillText(c.lang.toUpperCase(), sx, sy - 14);
  });
}

function updateLangPillHighlight(activeLang) {
  document.querySelectorAll(".lang-pill").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === activeLang);
  });
}

function selectSegment(seg, autoPlay = false) {
  selectedSeg = seg;
  const fullName = LANG_NAMES[seg.lang] || seg.lang.toUpperCase();
  document.getElementById("segTitle").textContent =
    `${fullName} [${seg.lang.toUpperCase()}] (${seg.lang_family}) — ${seg.segment_id}`;
  document.getElementById("segMetaBadge").textContent =
    `${seg.prototype_role} | ${seg.genre_tier} | F0 r=${seg.f0_pitch_corr}`;

  updateLangPillHighlight(seg.lang);

  const srcRel = audioMode === "orig" ? seg.orig_wav : seg.delex_wav;
  const prevTime = audioPlayer.currentTime || 0;
  audioPlayer.src = `assets/${srcRel}`;
  audioPlayer.currentTime = Math.min(prevTime, Math.max(0, seg.duration_sec - 0.1));
  if (autoPlay) {
    audioPlayer.play().catch(() => {});
  }
  drawMap();
  drawTimeline();
}

function drawTimeline() {
  tlCtx.clearRect(0, 0, tlCanvas.width, tlCanvas.height);
  if (!selectedSeg) return;

  const dur = Math.max(selectedSeg.duration_sec || 1.0, 0.1);
  const W = tlCanvas.width;
  const H = tlCanvas.height;
  const pitchTop = 18, pitchBottom = 148;
  const sylTop = 164, sylHeight = 52;

  // 1. Draw F0 Contour (Hz -> log semitone axis)
  const f0s = selectedSeg.f0_contour_hz || [];
  const ts = selectedSeg.f0_timeline_sec || [];
  const voiced = f0s.filter(v => v > 55);
  const minF0 = voiced.length ? Math.max(55, Math.min(...voiced) * 0.9) : 80;
  const maxF0 = voiced.length ? Math.max(minF0 + 30, Math.max(...voiced) * 1.1) : 400;

  tlCtx.strokeStyle = "#334155";
  tlCtx.lineWidth = 1;
  tlCtx.beginPath();
  tlCtx.moveTo(0, pitchBottom);
  tlCtx.lineTo(W, pitchBottom);
  tlCtx.stroke();

  tlCtx.strokeStyle = "#facc15";
  tlCtx.lineWidth = 2.2;
  let drawing = false;
  tlCtx.beginPath();
  for (let i = 0; i < f0s.length; i++) {
    const f = f0s[i];
    if (f <= 55) {
      drawing = false;
      continue;
    }
    const x = (ts[i] / dur) * W;
    const norm = (Math.log2(f) - Math.log2(minF0)) / Math.max(Math.log2(maxF0) - Math.log2(minF0), 0.1);
    const y = pitchBottom - norm * (pitchBottom - pitchTop);
    if (!drawing) {
      tlCtx.moveTo(x, y);
      drawing = true;
    } else {
      tlCtx.lineTo(x, y);
    }
  }
  tlCtx.stroke();

  // 2. Draw Aligned Syllables (H1 Marker vs. Immediate Neighbor vs. H3 Buffered Non-Marker)
  (selectedSeg.syllables || []).forEach(s => {
    const x0 = (s.start / dur) * W;
    const x1 = Math.max(x0 + 3, (s.end / dur) * W);
    let fill = "#10b981"; // H3 dist >= 2
    if (s.is_marker) fill = "#f97316";
    else if (s.dist_to_marker < 2) fill = "#64748b";

    tlCtx.fillStyle = fill + "cc";
    tlCtx.strokeStyle = "#0f172a";
    tlCtx.lineWidth = 1;
    tlCtx.fillRect(x0, sylTop, x1 - x0, sylHeight);
    tlCtx.strokeRect(x0, sylTop, x1 - x0, sylHeight);

    if (x1 - x0 >= 18) {
      tlCtx.fillStyle = "#ffffff";
      tlCtx.font = "11px sans-serif";
      tlCtx.textAlign = "center";
      const label = s.phonemes.length > 7 ? s.phonemes.slice(0, 6) + "…" : s.phonemes;
      tlCtx.fillText(label, 0.5 * (x0 + x1), sylTop + 28);
      if (s.is_marker && x1 - x0 >= 32) {
        tlCtx.font = "9px sans-serif";
        tlCtx.fillText("H1", 0.5 * (x0 + x1), sylTop + 44);
      }
    }
  });

  // 3. Moving Playhead Cursor
  const curT = audioPlayer.currentTime || 0;
  const px = Math.min(W, Math.max(0, (curT / dur) * W));
  tlCtx.strokeStyle = "#38bdf8";
  tlCtx.lineWidth = 2;
  tlCtx.beginPath();
  tlCtx.moveTo(px, 0);
  tlCtx.lineTo(px, H);
  tlCtx.stroke();
}

function tickPlayhead() {
  if (!audioPlayer.paused) {
    drawTimeline();
  }
  requestAnimationFrame(tickPlayhead);
}

mapCanvas.addEventListener("click", ev => {
  if (!demoBundle) return;
  const rect = mapCanvas.getBoundingClientRect();
  const scaleX = mapCanvas.width / rect.width;
  const scaleY = mapCanvas.height / rect.height;
  const cx = (ev.clientX - rect.left) * scaleX;
  const cy = (ev.clientY - rect.top) * scaleY;
  const vp = computeViewport();

  let best = null;
  let bestDist = 28;
  (demoBundle.prototypes || []).forEach(p => {
    const [sx, sy] = toScreen(...getCoord(p), vp);
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  });
  if (best) {
    selectSegment(best, true);
    return;
  }
  // If user clicked near a centroid, pick rank-1 archetype for that language
  (demoBundle.centroids || []).forEach(c => {
    const [sx, sy] = toScreen(...getCoord(c), vp);
    if (Math.hypot(sx - cx, sy - cy) < 22) {
      const arch = (demoBundle.prototypes || []).find(
        p => p.lang === c.lang && p.prototype_role === "archetype"
      );
      if (arch) selectSegment(arch, true);
    }
  });
});

document.getElementById("projSelect").addEventListener("change", ev => {
  currentProj = ev.target.value;
  drawMap();
});

document.getElementById("btnModeOrig").addEventListener("click", () => {
  audioMode = "orig";
  document.getElementById("btnModeOrig").classList.add("active");
  document.getElementById("btnModeDelex").classList.remove("active");
  if (selectedSeg) selectSegment(selectedSeg, !audioPlayer.paused);
});

document.getElementById("btnModeDelex").addEventListener("click", () => {
  audioMode = "delex";
  document.getElementById("btnModeDelex").classList.add("active");
  document.getElementById("btnModeOrig").classList.remove("active");
  if (selectedSeg) selectSegment(selectedSeg, !audioPlayer.paused);
});

document.getElementById("slerpSelect").addEventListener("change", ev => {
  const pid = ev.target.value;
  const bar = document.getElementById("slerpBar");
  if (!pid) {
    activeSlerpPath = null;
    bar.classList.add("hidden");
    drawMap();
    return;
  }
  activeSlerpPath = (demoBundle.slerp_paths || []).find(p => p.path_id === pid) || null;
  if (activeSlerpPath) {
    bar.classList.remove("hidden");
    const slider = document.getElementById("slerpSlider");
    slider.max = String(activeSlerpPath.steps.length - 1);
    slider.value = "0";
    applySlerpStep(0);
  }
  drawMap();
});

function applySlerpStep(stepIdx) {
  if (!activeSlerpPath) return;
  const st = activeSlerpPath.steps[stepIdx];
  if (!st) return;
  document.getElementById("slerpStepInfo").textContent =
    `t = ${st.t.toFixed(2)} (${st.lang.toUpperCase()})`;
  const proto = (demoBundle.prototypes || []).find(p => p.segment_id === st.segment_id);
  if (proto) selectSegment(proto, true);
}

document.getElementById("slerpSlider").addEventListener("input", ev => {
  applySlerpStep(parseInt(ev.target.value, 10));
});

/* ABX Blind Perceptual Probe */
function loadRandomAbxTrial() {
  if (!abxManifest || !abxManifest.trials || !abxManifest.trials.length) return;
  const idx = Math.floor(Math.random() * abxManifest.trials.length);
  abxTrial = abxManifest.trials[idx];
  abxAnswered = false;
  document.getElementById("abxFeedback").textContent =
    `Trial ${abxTrial.trial_id} loaded (languages hidden until you guess).`;
}

function playAbxStimulus(relPath) {
  if (!relPath) return;
  abxAudio.src = `assets/${relPath}`;
  abxAudio.play().catch(() => {});
}

document.getElementById("btnNextAbx").addEventListener("click", loadRandomAbxTrial);
document.getElementById("btnPlayA").addEventListener("click", () => abxTrial && playAbxStimulus(abxTrial.stimulus_A_delex_wav));
document.getElementById("btnPlayB").addEventListener("click", () => abxTrial && playAbxStimulus(abxTrial.stimulus_B_delex_wav));
document.getElementById("btnPlayX").addEventListener("click", () => abxTrial && playAbxStimulus(abxTrial.stimulus_X_delex_wav));

function submitAbxGuess(choice) {
  if (!abxTrial) return;
  const ok = choice === abxTrial.correct_answer;
  if (!abxAnswered) {
    abxAnswered = true;
    abxTotalCount += 1;
    if (ok) abxCorrectCount += 1;
    const scoreEl = document.getElementById("abxScore");
    if (scoreEl) {
      const pct = Math.round((100 * abxCorrectCount) / abxTotalCount);
      scoreEl.textContent = `Score: ${abxCorrectCount} / ${abxTotalCount} (${pct}%)`;
    }
  }
  const fb = document.getElementById("abxFeedback");
  const tName = LANG_NAMES[abxTrial.target_lang] || abxTrial.target_lang.toUpperCase();
  const fName = LANG_NAMES[abxTrial.foil_lang] || abxTrial.foil_lang.toUpperCase();
  fb.textContent = ok
    ? `Correct! X and ${choice} were both ${tName} [${abxTrial.target_lang.toUpperCase()}] (foil was ${fName} [${abxTrial.foil_lang.toUpperCase()}]).`
    : `Not quite — X matched ${abxTrial.correct_answer} (${tName} [${abxTrial.target_lang.toUpperCase()}]), while foil was ${fName} [${abxTrial.foil_lang.toUpperCase()}].`;
}
document.getElementById("btnGuessA").addEventListener("click", () => submitAbxGuess("A"));
document.getElementById("btnGuessB").addEventListener("click", () => submitAbxGuess("B"));

function buildLanguagePills() {
  const wrap = document.getElementById("langPills");
  if (!wrap || !demoBundle) return;
  wrap.innerHTML = "";
  const langs = [...new Set((demoBundle.prototypes || []).map(p => p.lang))].sort();
  langs.forEach(lg => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-pill";
    btn.dataset.lang = lg;
    btn.style.borderLeft = `4px solid ${colorForLang(lg)}`;
    btn.textContent = `${lg.toUpperCase()} · ${LANG_NAMES[lg] || lg}`;
    btn.addEventListener("click", () => {
      const protos = (demoBundle.prototypes || []).filter(p => p.lang === lg);
      if (!protos.length) return;
      const curIdx = selectedSeg && selectedSeg.lang === lg
        ? protos.findIndex(p => p.segment_id === selectedSeg.segment_id)
        : -1;
      const nextProto = protos[(curIdx + 1) % protos.length];
      selectSegment(nextProto, true);
    });
    wrap.appendChild(btn);
  });
}

async function boot() {
  const res = await fetch("assets/demo_bundle.json");
  demoBundle = await res.json();

  buildLanguagePills();

  const slerpSel = document.getElementById("slerpSelect");
  (demoBundle.slerp_paths || []).forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.path_id;
    opt.textContent = `${p.lang_from.toUpperCase()} → ${p.lang_to.toUpperCase()}`;
    slerpSel.appendChild(opt);
  });

  try {
    const abxRes = await fetch("assets/perceptual_abx_manifest.json");
    abxManifest = await abxRes.json();
    loadRandomAbxTrial();
  } catch (e) {}

  if (demoBundle.prototypes && demoBundle.prototypes.length > 0) {
    selectSegment(demoBundle.prototypes[0], false);
  } else {
    drawMap();
  }
  audioPlayer.addEventListener("timeupdate", drawTimeline);
  requestAnimationFrame(tickPlayhead);
}

boot();
