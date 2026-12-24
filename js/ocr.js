window.CardSnap = window.CardSnap || {};

window.CardSnap.OCR = (() => {
  let activeWorker = null;
  let activeLang = null;
  let cancelled = false;

  function formatStatus(status) {
    if (!status) return "Working…";
    if (status.includes("loading tesseract")) return "Loading reader…";
    if (status.includes("loading language")) return "Downloading language pack…";
    if (status.includes("initializing")) return "Preparing language…";
    if (status.includes("recognizing")) return "Reading card…";
    return status;
  }

  async function cancel() {
    cancelled = true;
    if (activeWorker) {
      const w = activeWorker;
      activeWorker = null;
      activeLang = null;
      try {
        await w.terminate();
      } catch {
        // ignore termination errors on cancel
      }
    }
  }

  async function recognize(canvas, lang, onProgress) {
    if (!window.Tesseract || typeof window.Tesseract.createWorker !== "function") {
      throw new Error("Could not load the card reader. Check your internet connection and reload.");
    }

    cancelled = false;
    const selectedLang = lang || "eng";

    try {
      if (!activeWorker || activeLang !== selectedLang) {
        if (activeWorker) {
          await activeWorker.terminate();
          activeWorker = null;
          activeLang = null;
        }

        if (onProgress) onProgress("Downloading language pack…", 10);

        activeWorker = await window.Tesseract.createWorker(selectedLang, 1, {
          logger: (m) => {
            if (cancelled || !onProgress) return;
            const pct = typeof m.progress === "number" ? Math.round(m.progress * 100) : 0;
            onProgress(formatStatus(m.status), pct);
          },
        });
        activeLang = selectedLang;
      }

      if (cancelled) {
        throw new Error("SCAN_CANCELLED");
      }

      if (onProgress) onProgress("Reading card…", 15);
      const result = await activeWorker.recognize(canvas);

      if (cancelled) {
        throw new Error("SCAN_CANCELLED");
      }

      const text = result && result.data && result.data.text ? result.data.text.trim() : "";
      const meaningful = text.replace(/[\s\p{P}\p{S}]/gu, "");
      if (meaningful.length < 4) {
        throw new Error(
          "Could not read text from this photo. Try cropping closer, turning on Contrast, or taking a sharper photo."
        );
      }

      return {
        text,
        confidence: result?.data?.confidence ?? null,
      };
    } catch (err) {
      if (cancelled || (err && err.message === "SCAN_CANCELLED")) {
        const cancelErr = new Error("Scan cancelled.");
        cancelErr.isCancelled = true;
        throw cancelErr;
      }

      if (activeWorker && activeLang !== selectedLang) {
        activeWorker = null;
        activeLang = null;
      }
      const msg = String(err && err.message ? err.message : err);
      if (
        msg.toLowerCase().includes("fetch") ||
        msg.toLowerCase().includes("network") ||
        msg.toLowerCase().includes("traineddata")
      ) {
        throw new Error(
          "Could not download the selected language. Check your internet connection or try English."
        );
      }
      throw err;
    }
  }

  return {
    recognize,
    cancel,
  };
})();
