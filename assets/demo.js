"use strict";
/* ChromaShift live demo — 100% client-side. The cipher itself lives in
   chroma-core.js and is byte-for-byte identical to algorithms.py. */
const MAX_SIDE = 1024;
const state = { width: 0, height: 0, pixels: null, result: null, resultLabel: "result" };
const $ = (id) => document.getElementById(id);
const mainCanvas = $("main-canvas");

function rgbToCanvas(canvas, rgb, w, h) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let p = 0, n = w * h; p < n; p++) {
    img.data[p * 4] = rgb[p * 3];
    img.data[p * 4 + 1] = rgb[p * 3 + 1];
    img.data[p * 4 + 2] = rgb[p * 3 + 2];
    img.data[p * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function canvasToRgb(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const rgb = new Uint8Array(canvas.width * canvas.height * 3);
  for (let p = 0, n = canvas.width * canvas.height; p < n; p++) {
    rgb[p * 3] = data[p * 4]; rgb[p * 3 + 1] = data[p * 4 + 1]; rgb[p * 3 + 2] = data[p * 4 + 2];
  }
  return rgb;
}
function setStatus(text) { $("status").textContent = text; }
function setMetrics(before, after, ms) {
  const m = ChromaShift.measureMetrics(before, after);
  $("m-entropy").textContent = m.entropy.toFixed(4) + " / 8";
  $("m-npcr").textContent = m.npcr.toFixed(2) + "%";
  $("m-uaci").textContent = m.uaci.toFixed(2) + "%";
  $("m-size").textContent = `${state.width} × ${state.height}`;
  $("m-time").textContent = ms == null ? "—" : ms.toFixed(0) + " ms";
}
function clearMetrics() {
  ["m-entropy", "m-npcr", "m-uaci", "m-time"].forEach((id) => ($(id).textContent = "—"));
  $("m-size").textContent = `${state.width} × ${state.height}`;
}
function renderStages(stages) {
  const strip = $("stage-strip");
  strip.innerHTML = "";
  for (const stage of stages) {
    const fig = document.createElement("figure");
    const c = document.createElement("canvas");
    rgbToCanvas(c, stage.data, state.width, state.height);
    const cap = document.createElement("figcaption");
    cap.textContent = stage.label;
    fig.append(c, cap);
    strip.append(fig);
  }
}
function loadPixels(rgb, w, h, message) {
  state.width = w; state.height = h; state.pixels = rgb; state.result = null;
  rgbToCanvas(mainCanvas, rgb, w, h);
  renderStages([{ label: "Original", data: rgb }]);
  clearMetrics();
  $("btn-download").disabled = true;
  setStatus(message);
}

/* Procedural sample (drawn, not fetched) so the demo also works from file:// */
function makeSample() {
  const w = 640, h = 420;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#F3E3C2"); sky.addColorStop(0.45, "#E4B98A");
  sky.addColorStop(0.75, "#B97F57"); sky.addColorStop(1, "#7A5138");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const sun = ctx.createRadialGradient(w * 0.68, h * 0.3, 6, w * 0.68, h * 0.3, 130);
  sun.addColorStop(0, "rgba(255,238,200,1)"); sun.addColorStop(0.35, "rgba(255,205,140,0.9)");
  sun.addColorStop(1, "rgba(255,205,140,0)");
  ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#FFF3D6";
  ctx.beginPath(); ctx.arc(w * 0.68, h * 0.3, 44, 0, Math.PI * 2); ctx.fill();
  const ridge = (base, amp, color, seed) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y = base + Math.sin(x / 61 + seed) * amp + Math.sin(x / 27 + seed * 2) * amp * 0.45;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  };
  ridge(h * 0.56, 26, "#96684A", 3);
  ridge(h * 0.69, 20, "#6E4A34", 7);
  ridge(h * 0.83, 13, "#3E2C22", 11);
  // a few birds + grain so every stage has detail to destroy
  ctx.strokeStyle = "rgba(40,30,22,0.75)"; ctx.lineWidth = 2;
  [[0.2, 0.22], [0.3, 0.16], [0.42, 0.26]].forEach(([fx, fy]) => {
    const x = w * fx, y = h * fy;
    ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.quadraticCurveTo(x - 4, y - 6, x, y);
    ctx.quadraticCurveTo(x + 4, y - 6, x + 11, y); ctx.stroke();
  });
  const img = ctx.getImageData(0, 0, w, h);
  let s = 123456789;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const n = ((s >>> 16) % 11) - 5;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return { rgb: canvasToRgb(c), w, h };
}

function loadFile(file) {
  if (!file || !file.type.startsWith("image/")) { setStatus("That file is not an image."); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, w, h); // flatten transparency
    ctx.drawImage(img, 0, 0, w, h);
    const note = scale < 1
      ? `Loaded ${file.name}, downscaled to ${w} × ${h} (limit ${MAX_SIDE} px). Press Encrypt.`
      : `Loaded ${file.name} (${w} × ${h}). Press Encrypt.`;
    loadPixels(canvasToRgb(c), w, h, note);
  };
  img.onerror = () => { URL.revokeObjectURL(url); setStatus("Could not read that image."); };
  img.src = url;
}

function run(direction) {
  if (!state.pixels) return;
  const password = $("password").value;
  const mode = $("mode").value;
  const rounds = Math.max(1, Math.min(10, parseInt($("rounds").value, 10) || 1));
  $("rounds").value = rounds;
  const before = state.pixels;
  const t0 = performance.now();
  const { stages, result } = direction === "encrypt"
    ? ChromaShift.encryptStages(before, state.width, state.height, password, mode, rounds)
    : ChromaShift.decryptStages(before, state.width, state.height, password, mode, rounds);
  const ms = performance.now() - t0;
  state.pixels = result; state.result = result;
  state.resultLabel = direction === "encrypt" ? "encrypted" : "decrypted";
  rgbToCanvas(mainCanvas, result, state.width, state.height);
  renderStages(stages);
  setMetrics(before, result, ms);
  $("btn-download").disabled = false;
  setStatus(direction === "encrypt"
    ? `Encrypted in ${ms.toFixed(0)} ms. Download the PNG, then decrypt it with the same password, mode and rounds.`
    : `Decrypted in ${ms.toFixed(0)} ms. With the correct password this is the original, pixel for pixel.`);
}

$("btn-encrypt").addEventListener("click", () => run("encrypt"));
$("btn-decrypt").addEventListener("click", () => run("decrypt"));
$("btn-reset").addEventListener("click", () => {
  const s = makeSample();
  loadPixels(s.rgb, s.w, s.h, "Sample restored. Press Encrypt.");
});
$("btn-download").addEventListener("click", () => {
  if (!state.result) return;
  const c = document.createElement("canvas");
  rgbToCanvas(c, state.result, state.width, state.height);
  c.toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chromashift-${state.resultLabel}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, "image/png");
});
$("file-input").addEventListener("change", (e) => loadFile(e.target.files[0]));
const frame = $("drop-frame");
["dragenter", "dragover"].forEach((ev) => frame.addEventListener(ev, (e) => {
  e.preventDefault(); frame.classList.add("dragging");
}));
["dragleave", "drop"].forEach((ev) => frame.addEventListener(ev, (e) => {
  e.preventDefault(); frame.classList.remove("dragging");
}));
frame.addEventListener("drop", (e) => loadFile(e.dataTransfer.files[0]));
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => e.preventDefault());

const sample = makeSample();
loadPixels(sample.rgb, sample.w, sample.h, "Sample loaded. Press Encrypt.");
