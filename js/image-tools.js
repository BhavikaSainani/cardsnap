window.CardSnap = window.CardSnap || {};

window.CardSnap.ImageTools = (() => {
  const MAX_DIM = 1800;

  let sourceCanvas = null; // EXIF-corrected, resized original
  let rotation = 0; // 0, 90, 180, 270
  let contrastEnabled = true;
  let cropRect = { x: 0, y: 0, w: 1, h: 1 }; // normalized 0..1

  let previewCanvas = null;
  let activeDrag = null; // { type: 'nw'|'ne'|'sw'|'se'|'move', startX, startY, startRect }

  function init(canvasEl) {
    previewCanvas = canvasEl;
    bindPointerEvents(canvasEl);
  }

  async function loadFile(file) {
    if (!file) throw new Error("No image file selected.");
    let bitmap = null;
    try {
      if (typeof createImageBitmap === "function") {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      }
    } catch {
      bitmap = null;
    }

    if (bitmap) {
      setFromDrawable(bitmap, bitmap.width, bitmap.height);
      bitmap.close();
      return;
    }

    // Fallback for browsers without createImageBitmap options
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read image file."));
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid or unsupported image."));
      el.src = dataUrl;
    });

    setFromDrawable(img, img.naturalWidth, img.naturalHeight);
  }

  function loadCanvas(canvas) {
    setFromDrawable(canvas, canvas.width, canvas.height);
  }

  function setFromDrawable(drawable, origW, origH) {
    const scale = Math.min(1, MAX_DIM / Math.max(origW, origH));
    const w = Math.max(1, Math.round(origW * scale));
    const h = Math.max(1, Math.round(origH * scale));

    sourceCanvas = document.createElement("canvas");
    sourceCanvas.width = w;
    sourceCanvas.height = h;
    const ctx = sourceCanvas.getContext("2d");
    ctx.drawImage(drawable, 0, 0, w, h);

    rotation = 0;
    cropRect = { x: 0, y: 0, w: 1, h: 1 };
    renderPreview();
  }

  function rotate90() {
    if (!sourceCanvas) return;
    rotation = (rotation + 90) % 360;
    cropRect = { x: 0, y: 0, w: 1, h: 1 };
    renderPreview();
  }

  function setContrast(enabled) {
    contrastEnabled = Boolean(enabled);
    renderPreview();
  }

  function isContrastEnabled() {
    return contrastEnabled;
  }

  function useFullPhoto() {
    cropRect = { x: 0, y: 0, w: 1, h: 1 };
    renderPreview();
  }

  function getRotatedCanvas() {
    if (!sourceCanvas) return null;
    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    const out = document.createElement("canvas");
    const swap = rotation === 90 || rotation === 270;
    out.width = swap ? sh : sw;
    out.height = swap ? sw : sh;

    const ctx = out.getContext("2d");
    ctx.save();
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(sourceCanvas, -sw / 2, -sh / 2);
    ctx.restore();
    return out;
  }

  function applyContrastToCanvas(canvas) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    // Convert to luminance and find 2%..98% bounds for gentle stretch
    const len = data.length / 4;
    const lum = new Uint8Array(len);
    const hist = new Uint32Array(256);
    let lumSum = 0;

    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const y = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      lum[p] = y;
      hist[y]++;
      lumSum += y;
    }

    const invert = lumSum / len < 110;

    const lowTarget = len * 0.02;
    const highTarget = len * 0.98;
    let sum = 0;
    let minL = 0;
    let maxL = 255;

    for (let i = 0; i < 256; i++) {
      sum += hist[i];
      if (sum >= lowTarget) {
        minL = i;
        break;
      }
    }
    sum = 0;
    for (let i = 255; i >= 0; i--) {
      sum += hist[i];
      if (sum >= len - highTarget) {
        maxL = i;
        break;
      }
    }

    const range = Math.max(20, maxL - minL);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      let v = ((lum[p] - minL) * 255) / range;
      v = Math.max(0, Math.min(255, v));
      // Mild S-curve contrast boost while preserving Indic diacritics
      const norm = v / 255;
      const curved = norm < 0.5
        ? 2 * norm * norm * 0.35 + norm * 0.65
        : (1 - 2 * (1 - norm) * (1 - norm)) * 0.35 + norm * 0.65;
      let out = Math.round(curved * 255);
      if (invert) out = 255 - out;
      data[i] = out;
      data[i + 1] = out;
      data[i + 2] = out;
    }

    ctx.putImageData(imgData, 0, 0);
  }

  function estimateBlur(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 40 || h < 40) return true;

    // Sample down to ~320px wide for fast Laplacian variance check
    const scale = Math.min(1, 320 / w);
    const sw = Math.max(20, Math.round(w * scale));
    const sh = Math.max(20, Math.round(h * scale));
    const tmp = document.createElement("canvas");
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    tctx.drawImage(canvas, 0, 0, sw, sh);
    const d = tctx.getImageData(0, 0, sw, sh).data;

    const gray = new Float32Array(sw * sh);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }

    let sum = 0;
    let sumSq = 0;
    let count = 0;
    for (let y = 1; y < sh - 1; y++) {
      for (let x = 1; x < sw - 1; x++) {
        const idx = y * sw + x;
        const lap =
          gray[idx - sw] +
          gray[idx + sw] +
          gray[idx - 1] +
          gray[idx + 1] -
          4 * gray[idx];
        sum += lap;
        sumSq += lap * lap;
        count++;
      }
    }

    const mean = sum / count;
    const variance = sumSq / count - mean * mean;
    return variance < 28;
  }

  function exportForOCR() {
    const rotated = getRotatedCanvas();
    if (!rotated) throw new Error("Please select or capture a photo first.");

    const sx = Math.round(cropRect.x * rotated.width);
    const sy = Math.round(cropRect.y * rotated.height);
    const sw = Math.max(20, Math.round(cropRect.w * rotated.width));
    const sh = Math.max(20, Math.round(cropRect.h * rotated.height));

    // Upscale small crops slightly for better OCR accuracy
    const upscale = sw < 700 ? Math.min(2, 1000 / sw) : 1;
    const out = document.createElement("canvas");
    out.width = Math.round(sw * upscale);
    out.height = Math.round(sh * upscale);

    const ctx = out.getContext("2d");
    ctx.drawImage(rotated, sx, sy, sw, sh, 0, 0, out.width, out.height);

    const isBlurry = estimateBlur(out);
    if (contrastEnabled) {
      applyContrastToCanvas(out);
    }

    return { canvas: out, isBlurry };
  }

  function renderPreview() {
    if (!previewCanvas || !sourceCanvas) return;
    const rotated = getRotatedCanvas();

    const maxPreviewW = 640;
    const scale = Math.min(1, maxPreviewW / rotated.width);
    previewCanvas.width = Math.round(rotated.width * scale);
    previewCanvas.height = Math.round(rotated.height * scale);

    const ctx = previewCanvas.getContext("2d");
    ctx.drawImage(rotated, 0, 0, previewCanvas.width, previewCanvas.height);

    if (contrastEnabled) {
      applyContrastToCanvas(previewCanvas);
    }

    const rx = cropRect.x * previewCanvas.width;
    const ry = cropRect.y * previewCanvas.height;
    const rw = cropRect.w * previewCanvas.width;
    const rh = cropRect.h * previewCanvas.height;

    const isFull =
      cropRect.x <= 0.005 &&
      cropRect.y <= 0.005 &&
      cropRect.w >= 0.99 &&
      cropRect.h >= 0.99;

    if (!isFull) {
      ctx.fillStyle = "rgba(10, 14, 22, 0.5)";
      ctx.fillRect(0, 0, previewCanvas.width, ry);
      ctx.fillRect(0, ry + rh, previewCanvas.width, previewCanvas.height - (ry + rh));
      ctx.fillRect(0, ry, rx, rh);
      ctx.fillRect(rx + rw, ry, previewCanvas.width - (rx + rw), rh);
    }

    ctx.strokeStyle = "#2ec4b6";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(rx + 1, ry + 1, Math.max(2, rw - 2), Math.max(2, rh - 2));

    // Corner handles
    const handles = [
      [rx, ry],
      [rx + rw, ry],
      [rx, ry + rh],
      [rx + rw, ry + rh],
    ];
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0d5c63";
    ctx.lineWidth = 3;
    for (const [hx, hy] of handles) {
      ctx.beginPath();
      ctx.arc(hx, hy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function getPointerNorm(e) {
    const rect = previewCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  }

  function bindPointerEvents(canvas) {
    canvas.addEventListener("pointerdown", (e) => {
      if (!sourceCanvas) return;
      canvas.setPointerCapture(e.pointerId);
      const pt = getPointerNorm(e);
      const tol = 0.08;

      const corners = [
        { type: "nw", x: cropRect.x, y: cropRect.y },
        { type: "ne", x: cropRect.x + cropRect.w, y: cropRect.y },
        { type: "sw", x: cropRect.x, y: cropRect.y + cropRect.h },
        { type: "se", x: cropRect.x + cropRect.w, y: cropRect.y + cropRect.h },
      ];

      let hit = null;
      for (const c of corners) {
        if (Math.hypot(pt.x - c.x, pt.y - c.y) <= tol) {
          hit = c.type;
          break;
        }
      }

      if (
        !hit &&
        pt.x >= cropRect.x &&
        pt.x <= cropRect.x + cropRect.w &&
        pt.y >= cropRect.y &&
        pt.y <= cropRect.y + cropRect.h
      ) {
        hit = "move";
      }

      if (hit) {
        activeDrag = {
          type: hit,
          startX: pt.x,
          startY: pt.y,
          startRect: { ...cropRect },
        };
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!activeDrag) return;
      const pt = getPointerNorm(e);
      const dx = pt.x - activeDrag.startX;
      const dy = pt.y - activeDrag.startY;
      const s = activeDrag.startRect;
      const minSize = 0.12;

      if (activeDrag.type === "move") {
        cropRect.x = Math.max(0, Math.min(1 - s.w, s.x + dx));
        cropRect.y = Math.max(0, Math.min(1 - s.h, s.y + dy));
      } else {
        let x1 = s.x;
        let y1 = s.y;
        let x2 = s.x + s.w;
        let y2 = s.y + s.h;

        if (activeDrag.type.includes("w")) x1 = Math.max(0, Math.min(x2 - minSize, s.x + dx));
        if (activeDrag.type.includes("e")) x2 = Math.min(1, Math.max(x1 + minSize, s.x + s.w + dx));
        if (activeDrag.type.includes("n")) y1 = Math.max(0, Math.min(y2 - minSize, s.y + dy));
        if (activeDrag.type.includes("s")) y2 = Math.min(1, Math.max(y1 + minSize, s.y + s.h + dy));

        cropRect = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }

      renderPreview();
    });

    const endDrag = () => {
      activeDrag = null;
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
  }

  function drawToCanvas(targetCanvas) {
    if (!targetCanvas || !sourceCanvas) return false;
    const rotated = getRotatedCanvas();
    if (!rotated) return false;
    const sx = Math.round(cropRect.x * rotated.width);
    const sy = Math.round(cropRect.y * rotated.height);
    const sw = Math.max(20, Math.round(cropRect.w * rotated.width));
    const sh = Math.max(20, Math.round(cropRect.h * rotated.height));
    targetCanvas.width = sw;
    targetCanvas.height = sh;
    const ctx = targetCanvas.getContext("2d");
    ctx.drawImage(rotated, sx, sy, sw, sh, 0, 0, sw, sh);
    return true;
  }

  return {
    init,
    loadFile,
    loadCanvas,
    rotate90,
    setContrast,
    isContrastEnabled,
    useFullPhoto,
    exportForOCR,
    drawToCanvas,
  };
})();
