document.addEventListener("DOMContentLoaded", () => {
    const state = {
        mode: "boomerang",
        speed: "cinematic",
        width: 0,
        height: 0,
        plainPixels: null,
        currentPixels: null,
        isEncrypted: false,
        isRunning: false,
        splitRatio: 0.5,
        draggingSplit: false
    };

    const canvasStage = document.getElementById("canvas-stage");
    const canvasFrame = document.getElementById("canvas-frame");
    const mainCanvas = document.getElementById("main-canvas");
    const mainCtx = mainCanvas.getContext("2d", { willReadFrequently: true });
    const fxCanvas = document.getElementById("fx-canvas");

    const modeSwitcher = document.getElementById("mode-switcher");
    const modeThumb = document.getElementById("mode-thumb");
    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("file-input");
    const keyInput = document.getElementById("key-input");
    const roundsInput = document.getElementById("rounds-input");
    const roundsDec = document.getElementById("rounds-dec");
    const roundsInc = document.getElementById("rounds-inc");
    const stageLiveTag = document.getElementById("stage-live-tag");
    const statusIndicator = document.getElementById("status-indicator");
    const verifyToast = document.getElementById("verify-toast");
    const metricReadout = document.getElementById("metric-readout");

    const splitToggle = document.getElementById("split-toggle");
    const compareWrap = document.getElementById("compare-wrap");
    const splitDivider = document.getElementById("split-divider");

    const loupeToggle = document.getElementById("loupe-toggle");
    const pixelLoupe = document.getElementById("pixel-loupe");
    const loupeCanvas = document.getElementById("loupe-canvas");
    const loupeCtx = loupeCanvas.getContext("2d");
    const loupeCoords = document.getElementById("loupe-coords");
    const loupeRgb = document.getElementById("loupe-rgb");

    const btnEncrypt = document.getElementById("btn-encrypt");
    const btnDecrypt = document.getElementById("btn-decrypt");
    const btnDownload = document.getElementById("btn-download");
    const btnButterfly = document.getElementById("btn-butterfly");
    const btnE2E = document.getElementById("btn-e2e");

    const WHITE_BEAM = { core: "rgba(255,255,255,0.95)", trail: "rgba(255,255,255,0.22)" };
    const VERMILION_BEAM = { core: "#FF4D2A", trail: "rgba(255,77,42,0.3)" };

    function getRounds() {
        const parsed = parseInt(roundsInput.value, 10);
        const clamped = Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(10, parsed));
        roundsInput.value = String(clamped);
        return clamped;
    }

    function rgbaToBase64Rgb(rgba) {
        const pixelCount = rgba.length / 4;
        const rgb = new Uint8Array(pixelCount * 3);
        for (let p = 0; p < pixelCount; p++) {
            rgb[p * 3] = rgba[p * 4];
            rgb[p * 3 + 1] = rgba[p * 4 + 1];
            rgb[p * 3 + 2] = rgba[p * 4 + 2];
        }
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < rgb.length; i += chunk) {
            binary += String.fromCharCode.apply(null, rgb.subarray(i, i + chunk));
        }
        return btoa(binary);
    }

    function base64RgbToRgba(b64) {
        const binary = atob(b64);
        const pixelCount = binary.length / 3;
        const rgba = new Uint8ClampedArray(pixelCount * 4);
        for (let p = 0; p < pixelCount; p++) {
            rgba[p * 4] = binary.charCodeAt(p * 3);
            rgba[p * 4 + 1] = binary.charCodeAt(p * 3 + 1);
            rgba[p * 4 + 2] = binary.charCodeAt(p * 3 + 2);
            rgba[p * 4 + 3] = 255;
        }
        return rgba;
    }

    function pixelsMatch(a, b) {
        if (!a || !b || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i]) return false;
        }
        return true;
    }

    async function callApi(endpoint, payload) {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error("Python engine request failed");
        return response.json();
    }

    function positionModeThumb() {
        const activeBtn = document.querySelector(".seg-btn.active");
        if (!activeBtn) return;
        modeThumb.style.width = `${activeBtn.offsetWidth}px`;
        modeThumb.style.transform = `translateX(${activeBtn.offsetLeft - 3}px)`;
    }

    function fitCanvasToStage() {
        if (!state.width || !state.height) return;
        const stageRect = canvasStage.getBoundingClientRect();
        const availW = Math.max(260, stageRect.width - 12);
        const availH = Math.max(220, stageRect.height - 12);
        const scale = Math.min(availW / state.width, availH / state.height);
        const dispW = Math.round(state.width * scale);
        const dispH = Math.round(state.height * scale);

        mainCanvas.style.width = `${dispW}px`;
        mainCanvas.style.height = `${dispH}px`;
        fxCanvas.style.width = `${dispW}px`;
        fxCanvas.style.height = `${dispH}px`;
        fxCanvas.width = dispW;
        fxCanvas.height = dispH;

        if (!splitDivider.classList.contains("hidden")) {
            splitDivider.style.left = `${state.splitRatio * 100}%`;
        }
    }

    window.addEventListener("resize", () => {
        positionModeThumb();
        fitCanvasToStage();
    });

    function syncControls() {
        btnEncrypt.disabled = state.isRunning || state.isEncrypted || !state.currentPixels;
        btnDecrypt.disabled = state.isRunning || !state.isEncrypted || !state.currentPixels;
        btnDownload.disabled = state.isRunning || !state.currentPixels;
        roundsDec.disabled = state.isRunning;
        roundsInc.disabled = state.isRunning;
        roundsInput.disabled = state.isRunning;
        modeSwitcher.classList.toggle("locked", state.isRunning || state.isEncrypted);

        const canCompare = Boolean(state.isEncrypted && state.plainPixels);
        compareWrap.classList.toggle("disabled", !canCompare);
        if (!canCompare) {
            splitToggle.checked = false;
            splitDivider.classList.add("hidden");
        }
    }

    function setStatus(label, statusClass = "") {
        stageLiveTag.textContent = label;
        statusIndicator.className = "status-pill" + (statusClass ? " " + statusClass : "");
    }

    function showToast(msg, isWarn = false) {
        verifyToast.textContent = msg;
        verifyToast.classList.toggle("warn", isWarn);
        verifyToast.classList.remove("hidden");
        clearTimeout(verifyToast._timer);
        verifyToast._timer = setTimeout(() => verifyToast.classList.add("hidden"), 3600);
    }

    function setPipelineState(activeStep, doneSteps = []) {
        const m = state.mode;
        document.querySelectorAll(".step-item").forEach((el) => {
            const s = el.dataset.step;
            el.classList.remove("active", "done", "skipped");
            const skipped =
                (m === "transposition" && (s === "feistel" || s === "boomerang")) ||
                (m === "autokey" && s === "rubik");

            if (skipped) el.classList.add("skipped");
            else if (s === activeStep) el.classList.add("active");
            else if (doneSteps.includes(s)) el.classList.add("done");
        });
    }

    function getDurations(rounds) {
        if (state.speed === "instant") return { ingest: 0, rubik: 0, feistel: 0, wave: 0 };
        const factor = rounds > 1 ? Math.max(0.42, 1 / Math.sqrt(rounds)) : 1;
        if (state.speed === "fast") {
            return {
                ingest: 160,
                rubik: Math.round(380 * factor),
                feistel: Math.round(280 * factor),
                wave: Math.round(340 * factor)
            };
        }
        return {
            ingest: 420,
            rubik: Math.round(920 * factor),
            feistel: Math.round(620 * factor),
            wave: Math.round(760 * factor)
        };
    }

    function renderDisplay() {
        if (!state.currentPixels) return;
        const w = state.width;
        const h = state.height;
        const buf = mainCtx.createImageData(w, h);

        if (state.isEncrypted && state.plainPixels && splitToggle.checked) {
            const cutX = Math.floor(state.splitRatio * w);
            const orig = state.plainPixels;
            const enc = state.currentPixels;
            const out = buf.data;
            for (let y = 0; y < h; y++) {
                const rowStart = y * w * 4;
                const splitByte = rowStart + cutX * 4;
                const rowEnd = rowStart + w * 4;
                out.set(orig.subarray(rowStart, splitByte), rowStart);
                out.set(enc.subarray(splitByte, rowEnd), splitByte);
            }
            mainCtx.putImageData(buf, 0, 0);
            splitDivider.classList.remove("hidden");
            splitDivider.style.left = `${state.splitRatio * 100}%`;
        } else {
            buf.data.set(state.currentPixels);
            mainCtx.putImageData(buf, 0, 0);
            splitDivider.classList.add("hidden");
        }
    }

    function selectMode(modeName) {
        const target = document.querySelector(`.seg-btn[data-mode="${modeName}"]`);
        if (!target) return;
        document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        target.classList.add("active");
        state.mode = modeName;
        positionModeThumb();
        setPipelineState(null, []);
    }

    function loadImage(imageData, label, encryptedUpload = false) {
        state.width = imageData.width;
        state.height = imageData.height;

        const clean = new Uint8ClampedArray(imageData.data.length);
        for (let i = 0; i < imageData.data.length; i += 4) {
            clean[i] = imageData.data[i];
            clean[i + 1] = imageData.data[i + 1];
            clean[i + 2] = imageData.data[i + 2];
            clean[i + 3] = 255;
        }

        state.currentPixels = clean;
        state.isEncrypted = encryptedUpload;
        state.plainPixels = encryptedUpload ? null : new Uint8ClampedArray(clean);

        mainCanvas.width = state.width;
        mainCanvas.height = state.height;
        splitToggle.checked = false;
        renderDisplay();
        requestAnimationFrame(fitCanvasToStage);

        metricReadout.textContent = "";
        setPipelineState(null, []);
        setStatus(encryptedUpload ? "Encrypted file loaded" : label, encryptedUpload ? "encrypted" : "plain");
        syncControls();
    }

    function handleFileUpload(file) {
        if (!file || !file.type.startsWith("image/")) {
            showToast("Please choose a PNG, JPG, or WebP image.", true);
            return;
        }

        const lowerName = file.name.toLowerCase();
        const isEncryptedFile = lowerName.includes("chroma-encrypted");
        if (isEncryptedFile) {
            if (lowerName.includes("transposition")) selectMode("transposition");
            else if (lowerName.includes("autokey")) selectMode("autokey");
            else if (lowerName.includes("boomerang")) selectMode("boomerang");
            const roundMatch = lowerName.match(/-r(\d+)/);
            if (roundMatch) roundsInput.value = String(Math.max(1, Math.min(10, parseInt(roundMatch[1], 10))));
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                let w = img.naturalWidth;
                let h = img.naturalHeight;
                if (!isEncryptedFile && (w > 540 || h > 540)) {
                    const s = 540 / Math.max(w, h);
                    w = Math.round(w * s);
                    h = Math.round(h * s);
                }
                const temp = document.createElement("canvas");
                temp.width = w;
                temp.height = h;
                const tctx = temp.getContext("2d");
                tctx.fillStyle = "#000000";
                tctx.fillRect(0, 0, w, h);
                tctx.drawImage(img, 0, 0, w, h);

                document.querySelectorAll(".sample-chip").forEach((c) => c.classList.remove("active"));
                loadImage(tctx.getImageData(0, 0, w, h), file.name, isEncryptedFile);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    async function handleEncrypt() {
        if (state.isRunning || state.isEncrypted || !state.currentPixels) return;
        const password = keyInput.value;
        if (!password.trim()) {
            keyInput.classList.remove("shake");
            void keyInput.offsetWidth;
            keyInput.classList.add("shake");
            keyInput.focus();
            showToast("Enter a secret key first.", true);
            return;
        }

        const rounds = getRounds();
        state.isRunning = true;
        splitToggle.checked = false;
        splitDivider.classList.add("hidden");
        pixelLoupe.classList.add("hidden");
        syncControls();
        fitCanvasToStage();

        const dur = getDurations(rounds);
        const w = state.width;
        const h = state.height;
        const mode = state.mode;
        const done = [];

        setPipelineState("ingest", done);
        setStatus("Splitting into pixels...", "running");

        try {
            const apiPromise = callApi("/api/encrypt", {
                rgb: rgbaToBase64Rgb(state.currentPixels),
                width: w,
                height: h,
                password,
                mode,
                rounds
            });

            await Visualizer.animateIngestion(fxCanvas, dur.ingest);
            const result = await apiPromise;
            done.push("ingest");

            let visualPixels = new Uint8ClampedArray(state.currentPixels);

            for (let idx = 0; idx < result.roundFrames.length; idx++) {
                const frame = result.roundFrames[idx];
                const prefix = rounds > 1 ? `Round ${frame.round}/${rounds} · ` : "";
                const roundDone = ["ingest"];

                if (mode === "transposition" || mode === "boomerang") {
                    setPipelineState("rubik", roundDone);
                    setStatus(`${prefix}Shifting rows & columns...`, "running");
                    const afterRows = base64RgbToRgba(frame.afterRows);
                    const afterTrans = base64RgbToRgba(frame.afterTransposition);
                    await Visualizer.animateRubikSlide(
                        mainCanvas, visualPixels, afterRows, afterTrans,
                        w, h, frame.rowShifts, frame.colShifts, false, dur.rubik
                    );
                    visualPixels = afterTrans;
                    roundDone.push("rubik");
                }

                if (mode === "autokey" || mode === "boomerang") {
                    setPipelineState("feistel", roundDone);
                    setStatus(`${prefix}Locking RGB via Feistel...`, "running");
                    const afterFeistel = base64RgbToRgba(frame.afterFeistel);
                    await Visualizer.animateOpticalWave(
                        mainCanvas, fxCanvas, visualPixels, afterFeistel, w, h, "down", WHITE_BEAM, dur.feistel
                    );
                    visualPixels = afterFeistel;
                    roundDone.push("feistel");

                    setPipelineState("boomerang", roundDone);
                    setStatus(`${prefix}Forward Boomerang...`, "running");
                    const afterForward = base64RgbToRgba(frame.afterForward);
                    await Visualizer.animateOpticalWave(
                        mainCanvas, fxCanvas, visualPixels, afterForward, w, h, "down", WHITE_BEAM, dur.wave * 0.5
                    );

                    setStatus(`${prefix}Return Boomerang...`, "running");
                    const afterBoomerang = base64RgbToRgba(frame.afterBoomerang);
                    await Visualizer.animateOpticalWave(
                        mainCanvas, fxCanvas, afterForward, afterBoomerang, w, h, "up", VERMILION_BEAM, dur.wave * 0.55
                    );
                    visualPixels = afterBoomerang;
                    roundDone.push("boomerang");
                }
            }

            const finalPixels = base64RgbToRgba(result.final);
            state.plainPixels = new Uint8ClampedArray(state.currentPixels);
            state.currentPixels = finalPixels;
            state.isEncrypted = true;

            setPipelineState(null, ["ingest", "rubik", "feistel", "boomerang"]);
            setStatus(rounds > 1 ? `Encrypted (${rounds} rounds)` : "Encrypted", "encrypted");
            metricReadout.textContent = `Entropy ${result.metrics.entropy.toFixed(2)} · ${result.elapsedMs} ms`;
            renderDisplay();
            showToast(`Encrypted (${rounds} round${rounds > 1 ? "s" : ""}) in Python. Click Decrypt to reverse.`);
        } catch (err) {
            setStatus("Server offline", "");
            showToast("Run server.py first to connect to the Python engine.", true);
        } finally {
            state.isRunning = false;
            syncControls();
        }
    }

    async function handleDecrypt() {
        if (state.isRunning || !state.isEncrypted || !state.currentPixels) return;
        const password = keyInput.value;
        if (!password.trim()) {
            keyInput.classList.remove("shake");
            void keyInput.offsetWidth;
            keyInput.classList.add("shake");
            keyInput.focus();
            showToast("Enter the secret key to decrypt.", true);
            return;
        }

        const rounds = getRounds();
        state.isRunning = true;
        splitToggle.checked = false;
        splitDivider.classList.add("hidden");
        pixelLoupe.classList.add("hidden");
        renderDisplay();
        syncControls();
        fitCanvasToStage();

        const dur = getDurations(rounds);
        const w = state.width;
        const h = state.height;
        const mode = state.mode;

        setStatus("Reversing encryption...", "running");

        try {
            const result = await callApi("/api/decrypt", {
                rgb: rgbaToBase64Rgb(state.currentPixels),
                width: w,
                height: h,
                password,
                mode,
                rounds
            });

            let visualPixels = new Uint8ClampedArray(state.currentPixels);

            for (let idx = 0; idx < result.roundFrames.length; idx++) {
                const frame = result.roundFrames[idx];
                const prefix = rounds > 1 ? `Round ${frame.round}/${rounds} · ` : "";
                const roundDone = [];

                if (mode === "autokey" || mode === "boomerang") {
                    setPipelineState("boomerang", roundDone);
                    setStatus(`${prefix}Unwinding return wave...`, "running");
                    const undoBackward = base64RgbToRgba(frame.undoBackward);
                    await Visualizer.animateOpticalWave(
                        mainCanvas, fxCanvas, visualPixels, undoBackward, w, h, "down", VERMILION_BEAM, dur.wave * 0.5
                    );

                    setStatus(`${prefix}Unwinding forward wave...`, "running");
                    const undoForward = base64RgbToRgba(frame.undoForward);
                    await Visualizer.animateOpticalWave(
                        mainCanvas, fxCanvas, undoBackward, undoForward, w, h, "up", WHITE_BEAM, dur.wave * 0.5
                    );
                    visualPixels = undoForward;
                    roundDone.push("boomerang");

                    setPipelineState("feistel", roundDone);
                    setStatus(`${prefix}Unlocking RGB Feistel...`, "running");
                    const undoFeistel = base64RgbToRgba(frame.undoFeistel);
                    await Visualizer.animateOpticalWave(
                        mainCanvas, fxCanvas, visualPixels, undoFeistel, w, h, "up", WHITE_BEAM, dur.feistel
                    );
                    visualPixels = undoFeistel;
                    roundDone.push("feistel");
                }

                if (mode === "transposition" || mode === "boomerang") {
                    setPipelineState("rubik", roundDone);
                    setStatus(`${prefix}Restoring rows & columns...`, "running");
                    const undoCols = base64RgbToRgba(frame.undoCols);
                    const undoTrans = base64RgbToRgba(frame.undoTransposition);
                    await Visualizer.animateRubikSlide(
                        mainCanvas, visualPixels, undoCols, undoTrans,
                        w, h, frame.rowShifts, frame.colShifts, true, dur.rubik
                    );
                    visualPixels = undoTrans;
                    roundDone.push("rubik");
                }
            }

            const finalPixels = base64RgbToRgba(result.final);
            const hasReference = Boolean(state.plainPixels);
            const matchedOriginal = hasReference && pixelsMatch(state.plainPixels, finalPixels);

            if (hasReference && !matchedOriginal) {
                const buf = mainCtx.createImageData(w, h);
                buf.data.set(finalPixels);
                mainCtx.putImageData(buf, 0, 0);
                setStatus("Wrong key or rounds", "encrypted");
                showToast("Wrong key or rounds count — check both and click Decrypt again.", true);
            } else {
                state.currentPixels = finalPixels;
                state.plainPixels = new Uint8ClampedArray(finalPixels);
                state.isEncrypted = false;
                setPipelineState(null, ["ingest", "rubik", "feistel", "boomerang"]);
                setStatus("Decrypted", "plain");
                metricReadout.textContent = `Restored · ${result.elapsedMs} ms`;
                renderDisplay();
                showToast(`Original image restored 100% after ${rounds} round${rounds > 1 ? "s" : ""}.`);
            }
        } catch (err) {
            setStatus("Server offline", "");
            showToast("Run server.py first to connect to the Python engine.", true);
        } finally {
            state.isRunning = false;
            syncControls();
        }
    }

    function drawPixelLoupe(px, py) {
        const grid = 9;
        const half = 4;
        const cell = loupeCanvas.width / grid;
        const w = state.width;
        const h = state.height;

        const isSplit = state.isEncrypted && state.plainPixels && splitToggle.checked;
        const cutX = Math.floor(state.splitRatio * w);

        loupeCtx.clearRect(0, 0, loupeCanvas.width, loupeCanvas.height);

        for (let dy = -half; dy <= half; dy++) {
            for (let dx = -half; dx <= half; dx++) {
                const x = px + dx;
                const y = py + dy;
                const gx = (dx + half) * cell;
                const gy = (dy + half) * cell;

                if (x < 0 || y < 0 || x >= w || y >= h) {
                    loupeCtx.fillStyle = "#08080A";
                    loupeCtx.fillRect(gx, gy, cell, cell);
                } else {
                    const source = (isSplit && x < cutX) ? state.plainPixels : state.currentPixels;
                    const i = (y * w + x) * 4;
                    loupeCtx.fillStyle = `rgb(${source[i]},${source[i + 1]},${source[i + 2]})`;
                    loupeCtx.fillRect(gx, gy, cell, cell);
                }
            }
        }

        loupeCtx.strokeStyle = "rgba(0, 0, 0, 0.35)";
        loupeCtx.lineWidth = 1;
        for (let n = 1; n < grid; n++) {
            const pos = Math.round(n * cell) + 0.5;
            loupeCtx.beginPath();
            loupeCtx.moveTo(pos, 0);
            loupeCtx.lineTo(pos, loupeCanvas.height);
            loupeCtx.stroke();
            loupeCtx.beginPath();
            loupeCtx.moveTo(0, pos);
            loupeCtx.lineTo(loupeCanvas.width, pos);
            loupeCtx.stroke();
        }

        loupeCtx.strokeStyle = "#FF4D2A";
        loupeCtx.lineWidth = 2;
        loupeCtx.strokeRect(half * cell + 1, half * cell + 1, cell - 2, cell - 2);

        const centerSrc = (isSplit && px < cutX) ? state.plainPixels : state.currentPixels;
        const ci = (py * w + px) * 4;
        loupeCoords.textContent = `${px}, ${py}`;
        loupeRgb.textContent = `RGB(${centerSrc[ci]}, ${centerSrc[ci + 1]}, ${centerSrc[ci + 2]})`;
    }

    loupeToggle.addEventListener("change", () => {
        mainCanvas.classList.toggle("zoom-cursor", loupeToggle.checked);
        if (!loupeToggle.checked) pixelLoupe.classList.add("hidden");
    });

    mainCanvas.addEventListener("mousemove", (e) => {
        if (!loupeToggle.checked || state.isRunning || state.draggingSplit || !state.currentPixels) {
            pixelLoupe.classList.add("hidden");
            return;
        }
        const rect = mainCanvas.getBoundingClientRect();
        const frameRect = canvasFrame.getBoundingClientRect();
        const px = Math.floor(((e.clientX - rect.left) / rect.width) * state.width);
        const py = Math.floor(((e.clientY - rect.top) / rect.height) * state.height);

        if (px < 0 || py < 0 || px >= state.width || py >= state.height) {
            pixelLoupe.classList.add("hidden");
            return;
        }

        drawPixelLoupe(px, py);

        const loupeW = 176;
        const loupeH = 198;
        let lx = (e.clientX - frameRect.left) + 20;
        let ly = (e.clientY - frameRect.top) - loupeH / 2;
        if (lx + loupeW > frameRect.width) lx = (e.clientX - frameRect.left) - loupeW - 20;
        if (ly < 8) ly = 8;
        if (ly + loupeH > frameRect.height - 8) ly = frameRect.height - loupeH - 8;

        pixelLoupe.style.left = `${lx}px`;
        pixelLoupe.style.top = `${ly}px`;
        pixelLoupe.classList.remove("hidden");
    });

    mainCanvas.addEventListener("mouseleave", () => {
        pixelLoupe.classList.add("hidden");
    });

    splitToggle.addEventListener("change", renderDisplay);

    function updateSplitFromClientX(clientX) {
        const rect = mainCanvas.getBoundingClientRect();
        state.splitRatio = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
        renderDisplay();
    }

    splitDivider.addEventListener("mousedown", (e) => { e.preventDefault(); state.draggingSplit = true; });
    window.addEventListener("mouseup", () => { state.draggingSplit = false; });
    window.addEventListener("mousemove", (e) => { if (state.draggingSplit) updateSplitFromClientX(e.clientX); });

    splitDivider.addEventListener("touchstart", () => { state.draggingSplit = true; }, { passive: true });
    window.addEventListener("touchend", () => { state.draggingSplit = false; });
    window.addEventListener("touchmove", (e) => {
        if (state.draggingSplit && e.touches[0]) updateSplitFromClientX(e.touches[0].clientX);
    }, { passive: true });

    async function runButterflyTest() {
        const sourcePixels = state.plainPixels || state.currentPixels;
        if (!sourcePixels) return;
        const password = keyInput.value || "chroma-2026";
        const rounds = getRounds();
        const w = state.width;
        const h = state.height;

        try {
            const result = await callApi("/api/avalanche", {
                rgb: rgbaToBase64Rgb(sourcePixels),
                width: w,
                height: h,
                password,
                mode: state.mode,
                rounds
            });

            const drawTo = (id, b64) => {
                const c = document.getElementById(id);
                c.width = w;
                c.height = h;
                const ctx = c.getContext("2d");
                const buf = ctx.createImageData(w, h);
                buf.data.set(base64RgbToRgba(b64));
                ctx.putImageData(buf, 0, 0);
            };

            drawTo("bf-canvas-a", result.cipherA);
            drawTo("bf-canvas-b", result.cipherB);
            drawTo("bf-canvas-diff", result.diff);

            document.getElementById("bf-npcr").textContent = `${result.metrics.npcr.toFixed(2)}%`;
            document.getElementById("bf-uaci").textContent = `${result.metrics.uaci.toFixed(2)}%`;
            const verdict = document.getElementById("bf-verdict");
            verdict.textContent = result.metrics.npcr > 99 ? "Full avalanche" : "Position only";
            verdict.style.color = result.metrics.npcr > 99 ? "#34D399" : "#FF4D2A";

            document.getElementById("butterfly-modal").classList.remove("hidden");
        } catch (err) {
            showToast("Run server.py first to run Python tests.", true);
        }
    }

    async function runE2ESimulator() {
        const sourcePixels = state.plainPixels || state.currentPixels;
        if (!sourcePixels) return;
        const rounds = getRounds();
        const w = state.width;
        const h = state.height;
        document.getElementById("e2e-modal").classList.remove("hidden");
        document.getElementById("e2e-key-display").textContent = "Generating...";
        document.getElementById("e2e-integrity").textContent = "Transmitting...";
        document.getElementById("e2e-receiver-status").textContent = "Waiting...";

        const drawRaw = (id, rgba) => {
            const c = document.getElementById(id);
            c.width = w;
            c.height = h;
            const ctx = c.getContext("2d");
            if (!rgba) {
                ctx.fillStyle = "#050506";
                ctx.fillRect(0, 0, w, h);
                return;
            }
            const buf = ctx.createImageData(w, h);
            buf.data.set(rgba);
            ctx.putImageData(buf, 0, 0);
        };

        const n1 = document.getElementById("e2e-sender");
        const n2 = document.getElementById("e2e-server");
        const n3 = document.getElementById("e2e-receiver");
        const p1 = document.getElementById("e2e-pkt-1");
        const p2 = document.getElementById("e2e-pkt-2");

        [n1, n2, n3].forEach((n) => n.classList.remove("lit"));
        [p1, p2].forEach((p) => { p.classList.remove("travel"); void p.offsetWidth; });

        drawRaw("e2e-canvas-sender", sourcePixels);
        drawRaw("e2e-canvas-server", null);
        drawRaw("e2e-canvas-receiver", null);
        n1.classList.add("lit");

        try {
            const result = await callApi("/api/e2e", {
                rgb: rgbaToBase64Rgb(sourcePixels),
                width: w,
                height: h,
                rounds
            });
            document.getElementById("e2e-key-display").textContent = `${result.mediaKey} (${result.rounds}r)`;

            await sleep(320);
            p1.classList.add("travel");
            await sleep(880);
            n2.classList.add("lit");
            drawRaw("e2e-canvas-server", base64RgbToRgba(result.encrypted));

            await sleep(500);
            p2.classList.add("travel");
            await sleep(880);
            n3.classList.add("lit");
            drawRaw("e2e-canvas-receiver", base64RgbToRgba(result.decrypted));

            document.getElementById("e2e-integrity").textContent = result.errors === 0 ? "0 errors · Exact" : `${result.errors} errors`;
            document.getElementById("e2e-receiver-status").textContent = "Decrypted cleanly.";
        } catch (err) {
            document.getElementById("e2e-integrity").textContent = "Server offline";
        }
    }

    function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

    function generateRandomKey() {
        const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_";
        const arr = new Uint8Array(14);
        crypto.getRandomValues(arr);
        return Array.from(arr, (b) => chars[b % chars.length]).join("");
    }

    roundsDec.addEventListener("click", () => {
        roundsInput.value = String(Math.max(1, getRounds() - 1));
    });
    roundsInc.addEventListener("click", () => {
        roundsInput.value = String(Math.min(10, getRounds() + 1));
    });
    roundsInput.addEventListener("change", () => getRounds());

    document.querySelectorAll(".seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            if (state.isRunning || state.isEncrypted) return;
            selectMode(btn.dataset.mode);
        });
    });

    document.querySelectorAll(".pace-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".pace-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            state.speed = btn.dataset.speed;
        });
    });

    document.getElementById("btn-browse").addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
        if (e.target.files[0]) handleFileUpload(e.target.files[0]);
        fileInput.value = "";
    });
    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]);
    });

    document.querySelectorAll(".sample-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            if (state.isRunning) return;
            document.querySelectorAll(".sample-chip").forEach((c) => c.classList.remove("active"));
            chip.classList.add("active");
            loadImage(Visualizer.generateSampleImage(chip.dataset.sample), chip.textContent.trim(), false);
        });
    });

    document.getElementById("gen-key-btn").addEventListener("click", () => {
        keyInput.value = generateRandomKey();
    });

    document.getElementById("toggle-key-vis").addEventListener("click", () => {
        keyInput.type = keyInput.type === "password" ? "text" : "password";
    });

    btnEncrypt.addEventListener("click", handleEncrypt);
    btnDecrypt.addEventListener("click", handleDecrypt);

    btnDownload.addEventListener("click", () => {
        if (!state.currentPixels) return;
        const exp = document.createElement("canvas");
        exp.width = state.width;
        exp.height = state.height;
        const ectx = exp.getContext("2d");
        const buf = ectx.createImageData(state.width, state.height);
        buf.data.set(state.currentPixels);
        ectx.putImageData(buf, 0, 0);

        const rounds = getRounds();
        const a = document.createElement("a");
        const tag = state.isEncrypted
            ? `chroma-encrypted-${state.mode}-r${rounds}.png`
            : "chroma-restored.png";
        a.download = tag;
        a.href = exp.toDataURL("image/png");
        a.click();
        showToast(`Saved ${tag}`);
    });

    btnButterfly.addEventListener("click", runButterflyTest);
    btnE2E.addEventListener("click", runE2ESimulator);
    document.getElementById("e2e-replay-btn").addEventListener("click", runE2ESimulator);

    document.querySelectorAll(".modal-close").forEach((b) => {
        b.addEventListener("click", () => document.getElementById(b.dataset.close).classList.add("hidden"));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bg) => {
        bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.add("hidden"); });
    });

    positionModeThumb();
    loadImage(Visualizer.generateSampleImage("bauhaus"), "Bauhaus", false);
});
