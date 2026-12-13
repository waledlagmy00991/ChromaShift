const Visualizer = (() => {
    function generateSampleImage(type = "bauhaus", width = 480, height = 320) {
        const c = document.createElement("canvas");
        c.width = width;
        c.height = height;
        const ctx = c.getContext("2d");

        if (type === "bauhaus") {
            ctx.fillStyle = "#EDEAE2";
            ctx.fillRect(0, 0, width, height);

            ctx.strokeStyle = "rgba(18, 18, 20, 0.08)";
            ctx.lineWidth = 1;
            for (let x = 60; x < width; x += 60) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
            }
            for (let y = 64; y < height; y += 64) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
            }

            ctx.fillStyle = "#111113";
            ctx.beginPath();
            ctx.arc(width * 0.37, height * 0.56, 98, Math.PI, 0, false);
            ctx.lineTo(width * 0.37 + 98, height);
            ctx.lineTo(width * 0.37 - 98, height);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "#E84525";
            ctx.beginPath();
            ctx.arc(width * 0.66, height * 0.38, 72, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#C8B89D";
            ctx.fillRect(width * 0.56, height * 0.53, 140, 160);

            ctx.fillStyle = "#EDEAE2";
            ctx.beginPath();
            ctx.arc(width * 0.37, height * 0.56, 35, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#111113";
            ctx.font = "600 19px 'Instrument Sans', 'Segoe UI', sans-serif";
            ctx.fillText("STUDIO NO. 04", 28, 44);
            ctx.font = "400 11px 'IBM Plex Mono', Consolas, monospace";
            ctx.fillStyle = "#5A5A5E";
            ctx.fillText("CHROMA CIPHER REFERENCE", 28, 63);
        } else if (type === "solaris") {
            const sky = ctx.createLinearGradient(0, 0, 0, height);
            sky.addColorStop(0, "#09090B");
            sky.addColorStop(0.56, "#1E1714");
            sky.addColorStop(0.74, "#7C3B1E");
            sky.addColorStop(0.84, "#E5984E");
            sky.addColorStop(1, "#0B0A0C");
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, height);

            const halo = ctx.createRadialGradient(width * 0.5, height * 0.44, 34, width * 0.5, height * 0.44, 130);
            halo.addColorStop(0, "rgba(255, 228, 185, 0.92)");
            halo.addColorStop(0.32, "rgba(232, 118, 52, 0.45)");
            halo.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(width * 0.5, height * 0.44, 130, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#08080A";
            ctx.beginPath();
            ctx.arc(width * 0.5, height * 0.44, 46, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0, height * 0.82);
            ctx.quadraticCurveTo(width * 0.28, height * 0.72, width * 0.55, height * 0.79);
            ctx.quadraticCurveTo(width * 0.8, height * 0.85, width, height * 0.75);
            ctx.lineTo(width, height);
            ctx.lineTo(0, height);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "rgba(255, 232, 198, 0.45)";
            ctx.fillRect(width * 0.5 - 54, height * 0.88, 108, 2);
        } else {
            ctx.fillStyle = "#121214";
            ctx.fillRect(0, 0, width, height);

            const swatches = [
                "#C94A38", "#D98A42", "#DFC359", "#4D8B6F", "#3D77A3", "#7E5D9B",
                "#E8E5DC", "#B8B5AD", "#86847E", "#575652", "#2F2F33", "#18181B"
            ];
            const pad = 22, gap = 8;
            const cellW = (width - pad * 2 - gap * 5) / 6;
            const cellH = 66;

            for (let r = 0; r < 2; r++) {
                for (let col = 0; col < 6; col++) {
                    ctx.fillStyle = swatches[r * 6 + col];
                    ctx.fillRect(pad + col * (cellW + gap), 24 + r * (cellH + gap), cellW, cellH);
                }
            }

            ctx.strokeStyle = "rgba(245, 245, 243, 0.24)";
            ctx.lineWidth = 1;
            ctx.strokeRect(pad, 180, width - pad * 2, 114);

            const cx = pad + 62, cy = 237;
            ctx.strokeStyle = "#F5F5F3";
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(cx, cy, 32, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx - 40, cy); ctx.lineTo(cx + 40, cy); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx, cy - 40); ctx.lineTo(cx, cy + 40); ctx.stroke();
            ctx.fillStyle = "#FF4D2A";
            ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = "#F5F5F3";
            ctx.font = "600 24px 'Instrument Sans', 'Segoe UI', sans-serif";
            ctx.fillText("CONFIDENTIAL", pad + 126, 232);
            ctx.fillStyle = "#9A9AA2";
            ctx.font = "400 11px 'IBM Plex Mono', Consolas, monospace";
            ctx.fillText("24-BIT RGB CALIBRATION FRAME", pad + 126, 256);
        }

        return ctx.getImageData(0, 0, width, height);
    }

    function easeInOutQuart(t) {
        return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
    }

    function animateLoop(durationMs, onFrame) {
        return new Promise((resolve) => {
            if (durationMs <= 0) {
                onFrame(1);
                resolve();
                return;
            }
            const start = performance.now();
            function step(now) {
                const t = Math.min(1, (now - start) / durationMs);
                onFrame(t);
                if (t < 1) requestAnimationFrame(step);
                else resolve();
            }
            requestAnimationFrame(step);
        });
    }

    function shiftRowsPreview(rgba, width, height, rowShifts, ratio, reverse) {
        const out = new Uint8ClampedArray(rgba.length);
        for (let y = 0; y < height; y++) {
            const shift = Math.round(rowShifts[y] * ratio) % width;
            for (let x = 0; x < width; x++) {
                const nx = reverse ? (x - shift + width) % width : (x + shift) % width;
                const s = (y * width + x) * 4;
                const d = (y * width + nx) * 4;
                out[d] = rgba[s];
                out[d + 1] = rgba[s + 1];
                out[d + 2] = rgba[s + 2];
                out[d + 3] = 255;
            }
        }
        return out;
    }

    function shiftColsPreview(rgba, width, height, colShifts, ratio, reverse) {
        const out = new Uint8ClampedArray(rgba.length);
        for (let x = 0; x < width; x++) {
            const shift = Math.round(colShifts[x] * ratio) % height;
            for (let y = 0; y < height; y++) {
                const ny = reverse ? (y - shift + height) % height : (y + shift) % height;
                const s = (y * width + x) * 4;
                const d = (ny * width + x) * 4;
                out[d] = rgba[s];
                out[d + 1] = rgba[s + 1];
                out[d + 2] = rgba[s + 2];
                out[d + 3] = 255;
            }
        }
        return out;
    }

    async function animateIngestion(fxCanvas, durationMs) {
        const ctx = fxCanvas.getContext("2d");
        const w = fxCanvas.width;
        const h = fxCanvas.height;

        await animateLoop(durationMs, (t) => {
            const e = easeInOutQuart(t);
            ctx.clearRect(0, 0, w, h);
            const scanY = e * h;
            const alpha = Math.sin(t * Math.PI) * 0.3;

            ctx.strokeStyle = `rgba(245, 245, 243, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            const cell = Math.max(20, Math.round(w / 28));
            for (let y = 0; y < scanY; y += cell) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
            }
            for (let x = 0; x < w; x += cell) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, scanY); ctx.stroke();
            }

            const grad = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 2);
            grad.addColorStop(0, "rgba(255, 255, 255, 0)");
            grad.addColorStop(1, "rgba(255, 255, 255, 0.9)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, scanY - 26, w, 27);
        });
        ctx.clearRect(0, 0, w, h);
    }

    async function animateRubikSlide(mainCanvas, startRgba, midRgba, endRgba, width, height, rowShifts, colShifts, reverse, durationMs) {
        const ctx = mainCanvas.getContext("2d");
        const buf = ctx.createImageData(width, height);
        const half = durationMs * 0.5;

        if (!reverse) {
            await animateLoop(half, (t) => {
                const frame = shiftRowsPreview(startRgba, width, height, rowShifts, easeInOutQuart(t), false);
                buf.data.set(frame);
                ctx.putImageData(buf, 0, 0);
            });
            buf.data.set(midRgba);
            ctx.putImageData(buf, 0, 0);

            await animateLoop(half, (t) => {
                const frame = shiftColsPreview(midRgba, width, height, colShifts, easeInOutQuart(t), false);
                buf.data.set(frame);
                ctx.putImageData(buf, 0, 0);
            });
            buf.data.set(endRgba);
            ctx.putImageData(buf, 0, 0);
        } else {
            await animateLoop(half, (t) => {
                const frame = shiftColsPreview(startRgba, width, height, colShifts, easeInOutQuart(t), true);
                buf.data.set(frame);
                ctx.putImageData(buf, 0, 0);
            });
            buf.data.set(midRgba);
            ctx.putImageData(buf, 0, 0);

            await animateLoop(half, (t) => {
                const frame = shiftRowsPreview(midRgba, width, height, rowShifts, easeInOutQuart(t), true);
                buf.data.set(frame);
                ctx.putImageData(buf, 0, 0);
            });
            buf.data.set(endRgba);
            ctx.putImageData(buf, 0, 0);
        }
    }

    async function animateOpticalWave(mainCanvas, fxCanvas, fromRgba, toRgba, width, height, direction, accentColor, durationMs) {
        const ctx = mainCanvas.getContext("2d");
        const fxCtx = fxCanvas.getContext("2d");
        const buf = ctx.createImageData(width, height);
        const composite = new Uint8ClampedArray(fromRgba);

        await animateLoop(durationMs, (t) => {
            const e = easeInOutQuart(t);
            const splitRow = Math.floor(e * height);

            if (direction === "down") {
                const cut = splitRow * width * 4;
                composite.set(toRgba.subarray(0, cut), 0);
                composite.set(fromRgba.subarray(cut), cut);
            } else {
                const startRow = height - splitRow;
                const cut = startRow * width * 4;
                composite.set(fromRgba.subarray(0, cut), 0);
                composite.set(toRgba.subarray(cut), cut);
            }

            buf.data.set(composite);
            ctx.putImageData(buf, 0, 0);

            const fw = fxCanvas.width;
            const fh = fxCanvas.height;
            fxCtx.clearRect(0, 0, fw, fh);
            const beamY = direction === "down" ? e * fh : (1 - e) * fh;

            const trailH = 42;
            const grad = direction === "down"
                ? fxCtx.createLinearGradient(0, beamY - trailH, 0, beamY)
                : fxCtx.createLinearGradient(0, beamY + trailH, 0, beamY);
            grad.addColorStop(0, "rgba(0, 0, 0, 0)");
            grad.addColorStop(1, accentColor.trail);

            fxCtx.fillStyle = grad;
            fxCtx.fillRect(0, direction === "down" ? beamY - trailH : beamY, fw, trailH);
            fxCtx.fillStyle = accentColor.core;
            fxCtx.fillRect(0, beamY - 1, fw, 2);
        });

        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        buf.data.set(toRgba);
        ctx.putImageData(buf, 0, 0);
    }

    return {
        generateSampleImage,
        animateIngestion,
        animateRubikSlide,
        animateOpticalWave
    };
})();
