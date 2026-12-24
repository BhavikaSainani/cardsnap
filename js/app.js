document.addEventListener("DOMContentLoaded", () => {
  const { ImageTools, Samples, OCR, Parser, Transliterate, Storage, DataTab } = window.CardSnap;
  const LANG_STORAGE_KEY = "cardsnap_lang_v1";
  const GUIDE_SEEN_KEY = "cardsnap_guide_seen_v1";
  const THEME_STORAGE_KEY = "cardsnap_theme_v1";
  const ALLOWED_LANGS = new Set(["eng", "eng+guj", "eng+hin"]);

  // Navigation & views
  const appShell = document.querySelector(".app-shell");
  const navBtns = document.querySelectorAll(".nav-btn");
  const views = document.querySelectorAll(".view");
  const savedCountEl = document.getElementById("saved-count");

  // Alerts
  const alertBanner = document.getElementById("alert-banner");
  const alertText = document.getElementById("alert-text");
  const alertClose = document.getElementById("alert-close");

  // Home / Scan
  const homeHero = document.getElementById("home-hero");
  const langPills = document.querySelectorAll(".lang-pill");
  const cameraInput = document.getElementById("camera-input");
  const uploadInput = document.getElementById("upload-input");
  const btnSampleToggle = document.getElementById("btn-sample-toggle");
  const samplePicker = document.getElementById("sample-picker");
  const sampleBtns = document.querySelectorAll("[data-sample]");

  // Editor & Scanning
  const editorPanel = document.getElementById("editor-panel");
  const editorHeading = document.getElementById("editor-heading");
  const editorHint = document.getElementById("editor-hint");
  const previewCanvas = document.getElementById("preview-canvas");
  const scanOverlay = document.getElementById("scan-overlay");
  const editorControls = document.getElementById("editor-controls");
  const btnFullPhoto = document.getElementById("btn-full-photo");
  const btnRotate = document.getElementById("btn-rotate");
  const btnContrast = document.getElementById("btn-contrast");
  const btnBackHome = document.getElementById("btn-back-home");
  const btnScan = document.getElementById("btn-scan");

  const progressPanel = document.getElementById("progress-panel");
  const progressStatus = document.getElementById("progress-status");
  const progressPct = document.getElementById("progress-pct");
  const progressFill = document.getElementById("progress-fill");
  const btnCancelScan = document.getElementById("btn-cancel-scan");

  // Result / Digital Card
  const digitalCard = document.getElementById("digital-card");
  const resultSummary = document.getElementById("result-summary");
  const walletToast = document.getElementById("wallet-toast");
  const resultPhotoPanel = document.getElementById("result-photo-panel");
  const resultPhotoCanvas = document.getElementById("result-photo-canvas");
  const heroAvatar = document.getElementById("hero-avatar");
  const heroName = document.getElementById("hero-name");
  const heroTitle = document.getElementById("hero-title");
  const heroCompany = document.getElementById("hero-company");
  const btnRetake = document.getElementById("btn-retake");
  const btnAddMissing = document.getElementById("btn-add-missing");
  const englishToggleRow = document.getElementById("english-toggle-row");
  const btnToggleEnglish = document.getElementById("btn-toggle-english");
  const vcfLangSheet = document.getElementById("vcf-lang-sheet");
  const vcfLangClose = document.getElementById("vcf-lang-close");
  const btnVcfOriginal = document.getElementById("btn-vcf-original");
  const btnVcfEnglish = document.getElementById("btn-vcf-english");
  const detailRows = document.querySelectorAll(".detail-row");
  const fieldId = document.getElementById("field-id");
  const fieldName = document.getElementById("field-name");
  const fieldTitle = document.getElementById("field-title");
  const fieldCompany = document.getElementById("field-company");
  const fieldPhones = document.getElementById("field-phones");
  const fieldEmail = document.getElementById("field-email");
  const fieldWebsite = document.getElementById("field-website");
  const fieldAddress = document.getElementById("field-address");

  const actCall = document.getElementById("act-call");
  const actWhatsapp = document.getElementById("act-whatsapp");
  const actEmail = document.getElementById("act-email");
  const btnSaveWallet = document.getElementById("btn-save-wallet");
  const actVcf = document.getElementById("act-vcf");

  // Fix details (raw text)
  const btnFixDetails = document.getElementById("btn-fix-details");
  const fixDetailsBody = document.getElementById("fix-details-body");
  const rawLinesEl = document.getElementById("raw-lines");

  // Assign sheet
  const assignSheet = document.getElementById("assign-sheet");
  const assignPreview = document.getElementById("assign-preview");
  const assignClose = document.getElementById("assign-close");
  const assignTargetBtns = document.querySelectorAll("[data-target]");

  // Phone picker sheet
  const phoneSheet = document.getElementById("phone-sheet");
  const phoneSheetTitle = document.getElementById("phone-sheet-title");
  const phoneSheetList = document.getElementById("phone-sheet-list");
  const phoneSheetClose = document.getElementById("phone-sheet-close");

  // First-visit guide, About & Delete-all/Undo
  const firstVisitGuide = document.getElementById("first-visit-guide");
  const btnDismissGuide = document.getElementById("btn-dismiss-guide");
  const btnTheme = document.getElementById("btn-theme");
  const btnAbout = document.getElementById("btn-about");
  const aboutSheet = document.getElementById("about-sheet");
  const aboutClose = document.getElementById("about-close");
  const undoBar = document.getElementById("undo-bar");
  const btnUndoDelete = document.getElementById("btn-undo-delete");
  const walletFooterActions = document.getElementById("wallet-footer-actions");
  const btnDeleteAll = document.getElementById("btn-delete-all");
  const confirmDeleteSheet = document.getElementById("confirm-delete-sheet");
  const confirmDeleteClose = document.getElementById("confirm-delete-close");
  const btnCancelDeleteAll = document.getElementById("btn-cancel-delete-all");
  const btnConfirmDeleteAll = document.getElementById("btn-confirm-delete-all");

  // Wallet
  const searchSaved = document.getElementById("search-saved");
  const savedListEl = document.getElementById("saved-list");

  let selectedLang = loadSavedLang();
  let currentRawText = "";
  let currentAccent = "";
  let currentScannedAt = "";
  let correctedFieldsSet = new Set();
  let selectedRawLine = "";
  let lastConfidence = null;
  let expandedCardId = null;
  let showMissingFields = false;
  let saveToastTimer = null;
  let lastDeletedCard = null;
  let undoTimer = null;
  let showEnglishLetters = false;
  let originalFields = { name: "", title: "", company: "", address: "" };
  let englishFields = { name: "", title: "", company: "", address: "" };
  let pendingVcfCard = null;

  ImageTools.init(previewCanvas);
  applyLangSelection(selectedLang);
  initThemeToggle();
  initFirstVisitGuide();
  registerServiceWorker();
  renderSavedList();
  DataTab.init(() => renderSavedList(searchSaved.value));

  function syncThemeUI(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    btnTheme.setAttribute("aria-pressed", String(theme === "dark"));
    btnTheme.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#0E1624" : "#102542");
    }
  }

  function initThemeToggle() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    syncThemeUI(current);

    btnTheme.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      syncThemeUI(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
    });

    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onOsChange = (e) => {
        try {
          if (!localStorage.getItem(THEME_STORAGE_KEY)) {
            syncThemeUI(e.matches ? "dark" : "light");
          }
        } catch {
          syncThemeUI(e.matches ? "dark" : "light");
        }
      };
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", onOsChange);
      }
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function initFirstVisitGuide() {
    try {
      if (!localStorage.getItem(GUIDE_SEEN_KEY)) {
        firstVisitGuide.classList.remove("hidden");
      }
    } catch {
      // ignore storage errors
    }
  }

  btnDismissGuide.addEventListener("click", () => {
    firstVisitGuide.classList.add("hidden");
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, "1");
    } catch {
      // ignore
    }
  });

  btnAbout.addEventListener("click", () => aboutSheet.classList.remove("hidden"));
  aboutClose.addEventListener("click", () => aboutSheet.classList.add("hidden"));
  aboutSheet.addEventListener("click", (e) => {
    if (e.target === aboutSheet) aboutSheet.classList.add("hidden");
  });

  btnDeleteAll.addEventListener("click", () => confirmDeleteSheet.classList.remove("hidden"));
  [confirmDeleteClose, btnCancelDeleteAll].forEach((b) =>
    b.addEventListener("click", () => confirmDeleteSheet.classList.add("hidden"))
  );
  confirmDeleteSheet.addEventListener("click", (e) => {
    if (e.target === confirmDeleteSheet) confirmDeleteSheet.classList.add("hidden");
  });
  btnConfirmDeleteAll.addEventListener("click", () => {
    Storage.clearAll();
    expandedCardId = null;
    lastDeletedCard = null;
    undoBar.classList.add("hidden");
    confirmDeleteSheet.classList.add("hidden");
    renderSavedList(searchSaved.value);
    DataTab.render();
    showAlert("All saved cards deleted from this device.", "success");
  });

  btnUndoDelete.addEventListener("click", () => {
    if (!lastDeletedCard) return;
    Storage.restore(lastDeletedCard);
    expandedCardId = lastDeletedCard.id;
    lastDeletedCard = null;
    if (undoTimer) clearTimeout(undoTimer);
    undoBar.classList.add("hidden");
    renderSavedList(searchSaved.value);
  });

  function loadSavedLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return ALLOWED_LANGS.has(saved) ? saved : "eng";
    } catch {
      return "eng";
    }
  }

  function applyLangSelection(lang) {
    selectedLang = ALLOWED_LANGS.has(lang) ? lang : "eng";
    try {
      localStorage.setItem(LANG_STORAGE_KEY, selectedLang);
    } catch {
      // ignore storage errors
    }
    langPills.forEach((pill) => {
      const active = pill.dataset.lang === selectedLang;
      pill.classList.toggle("active", active);
      pill.setAttribute("aria-checked", String(active));
    });
  }

  langPills.forEach((pill) => {
    pill.addEventListener("click", () => applyLangSelection(pill.dataset.lang));
  });

  function showAlert(message, type = "warn") {
    alertText.textContent = message;
    alertBanner.className = `alert-banner ${type}`;
    alertBanner.classList.remove("hidden");
  }

  function hideAlert() {
    alertBanner.classList.add("hidden");
  }

  alertClose.addEventListener("click", hideAlert);

  function switchView(viewName) {
    appShell.classList.toggle("wide-result", viewName === "result");
    navBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    views.forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });
    if (viewName === "data") {
      DataTab.onTabOpen();
    }
  }

  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      hideAlert();
      switchView(btn.dataset.view);
    });
  });

  function showEditor() {
    homeHero.classList.add("hidden");
    editorPanel.classList.remove("hidden");
    samplePicker.classList.add("hidden");
    setScanningState(false);
  }

  function showHome() {
    editorPanel.classList.add("hidden");
    homeHero.classList.remove("hidden");
    setScanningState(false);
  }

  function setScanningState(isScanning) {
    if (isScanning) {
      editorHeading.textContent = "Reading card…";
      editorHint.textContent = "Hold on while we read the details on your device.";
      btnFullPhoto.classList.add("hidden");
      scanOverlay.classList.remove("hidden");
      editorControls.classList.add("hidden");
      progressPanel.classList.remove("hidden");
    } else {
      editorHeading.textContent = "Check photo";
      editorHint.textContent = "Drag corners to crop if needed, or tap Read card.";
      btnFullPhoto.classList.remove("hidden");
      scanOverlay.classList.add("hidden");
      editorControls.classList.remove("hidden");
      progressPanel.classList.add("hidden");
    }
  }

  async function handleImageFile(file) {
    if (!file) return;
    hideAlert();
    try {
      await ImageTools.loadFile(file);
      showEditor();
    } catch (err) {
      showAlert(err.message || "Could not open this image. Try another photo.", "error");
    }
  }

  cameraInput.addEventListener("change", (e) => {
    handleImageFile(e.target.files[0]);
    e.target.value = "";
  });

  uploadInput.addEventListener("change", (e) => {
    handleImageFile(e.target.files[0]);
    e.target.value = "";
  });

  btnSampleToggle.addEventListener("click", () => {
    samplePicker.classList.toggle("hidden");
  });

  sampleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      hideAlert();
      const key = btn.dataset.sample;
      const { canvas, sample } = Samples.createSampleCanvas(key);
      applyLangSelection(sample.lang);
      ImageTools.loadCanvas(canvas);
      showEditor();
    });
  });

  btnBackHome.addEventListener("click", () => {
    hideAlert();
    showHome();
  });

  btnFullPhoto.addEventListener("click", () => {
    ImageTools.useFullPhoto();
    showAlert("Using the full photo.", "success");
  });

  btnRotate.addEventListener("click", () => {
    ImageTools.rotate90();
  });

  btnContrast.addEventListener("click", () => {
    const next = !ImageTools.isContrastEnabled();
    ImageTools.setContrast(next);
    btnContrast.setAttribute("aria-pressed", String(next));
    btnContrast.textContent = next ? "◐ Contrast: ON" : "◐ Contrast: OFF";
  });

  function setProgress(status, pct) {
    progressStatus.textContent = status;
    progressPct.textContent = `${pct}%`;
    progressFill.style.width = `${pct}%`;
  }

  btnScan.addEventListener("click", async () => {
    hideAlert();
    let exported;
    try {
      exported = ImageTools.exportForOCR();
    } catch (err) {
      showAlert(err.message, "error");
      return;
    }

    if (exported.isBlurry) {
      showAlert("This photo looks a bit blurry. Please check the details after reading.", "warn");
    }

    setScanningState(true);
    setProgress("Starting…", 5);

    try {
      const { text, confidence } = await OCR.recognize(exported.canvas, selectedLang, setProgress);
      lastConfidence = confidence;
      const parsed = Parser.parse(text);
      populateForm(parsed, { isNewScan: true, confidence });
      setScanningState(false);
      switchView("result");
    } catch (err) {
      setScanningState(false);
      if (err && err.isCancelled) {
        showAlert("Scan cancelled.", "warn");
      } else {
        showAlert(err.message || "Could not read text from this photo.", "error");
      }
    }
  });

  btnCancelScan.addEventListener("click", async () => {
    btnCancelScan.disabled = true;
    await OCR.cancel();
    btnCancelScan.disabled = false;
    setScanningState(false);
    showAlert("Scan cancelled.", "warn");
  });

  function getInitials(name, company) {
    const src = (name || company || "CS").trim();
    const parts = src.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (Array.from(parts[0])[0] || "") + (Array.from(parts[1])[0] || "");
    }
    const chars = Array.from(parts[0] || "CS");
    return chars.slice(0, 2).join("").toUpperCase();
  }

  function updateHeroCard() {
    const name = fieldName.value.trim();
    const title = fieldTitle.value.trim();
    const company = fieldCompany.value.trim();
    heroAvatar.textContent = getInitials(name, company);
    heroName.textContent = name || company || "Unnamed Contact";
    heroTitle.textContent = title;
    heroTitle.classList.toggle("hidden", !title);
    heroCompany.textContent = name ? company : "";
    heroCompany.classList.toggle("hidden", !name || !company);
  }

  function getRowInput(key) {
    return document.getElementById(`field-${key}`);
  }

  function getRowValueEl(key) {
    return document.getElementById(`val-${key}`);
  }

  function syncRowDisplays(confidence = null) {
    const validation = Storage.validateCard(getFormCard());
    const lowConf = typeof confidence === "number" && confidence < 65;

    let checkCount = 0;
    let hiddenEmptyCount = 0;

    detailRows.forEach((row) => {
      const key = row.dataset.key;
      const input = getRowInput(key);
      const valEl = getRowValueEl(key);
      const val = input.value.trim();

      valEl.textContent = val
        ? (key === "phones" ? Storage.formatPhoneDisplay(val) : val)
        : input.placeholder;
      valEl.classList.toggle("is-empty", !val);

      const isUncertain =
        validation[key] === "needs_review" ||
        (lowConf && Boolean(val)) ||
        (!val && (key === "name" || key === "phones"));

      row.classList.toggle("needs-check", isUncertain);
      if (isUncertain) checkCount++;

      const isEditing = !input.classList.contains("hidden");
      const shouldHide = !showMissingFields && !val && !isUncertain && !isEditing;
      row.classList.toggle("hidden", shouldHide);
      if (shouldHide) hiddenEmptyCount++;
    });

    if (checkCount > 0) {
      resultSummary.textContent = `${checkCount} ${checkCount === 1 ? "field needs" : "fields need"} checking`;
      resultSummary.classList.remove("all-good", "hidden");
    } else {
      resultSummary.textContent = "All details look good";
      resultSummary.classList.add("all-good");
      resultSummary.classList.remove("hidden");
    }

    if (hiddenEmptyCount > 0) {
      btnAddMissing.textContent = `+ Add missing details (${hiddenEmptyCount})`;
      btnAddMissing.classList.remove("hidden");
    } else {
      btnAddMissing.classList.add("hidden");
    }
  }

  function openRowEditor(row) {
    const key = row.dataset.key;
    const input = getRowInput(key);
    const valEl = getRowValueEl(key);
    row.classList.remove("hidden");
    valEl.classList.add("hidden");
    input.classList.remove("hidden");
    input.focus();
  }

  function closeRowEditor(row) {
    const key = row.dataset.key;
    const input = getRowInput(key);
    const valEl = getRowValueEl(key);
    input.classList.add("hidden");
    valEl.classList.remove("hidden");
    syncRowDisplays(null);
  }

  detailRows.forEach((row) => {
    const key = row.dataset.key;
    const input = getRowInput(key);
    const valEl = getRowValueEl(key);
    const editBtn = row.querySelector(".row-edit-btn");

    editBtn.addEventListener("click", () => openRowEditor(row));
    valEl.addEventListener("click", () => openRowEditor(row));
    input.addEventListener("blur", () => closeRowEditor(row));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && input.tagName !== "TEXTAREA") {
        e.preventDefault();
        input.blur();
      }
    });
  });

  btnAddMissing.addEventListener("click", () => {
    showMissingFields = true;
    syncRowDisplays(null);
  });

  const TRANSLIT_KEYS = ["name", "title", "company", "address"];

  function hasAnyIndicFields() {
    return TRANSLIT_KEYS.some((k) => Transliterate.hasIndic(originalFields[k]));
  }

  function updateEnglishToggleUI() {
    const showRow = hasAnyIndicFields() || TRANSLIT_KEYS.some((k) => Boolean(englishFields[k]));
    englishToggleRow.classList.toggle("hidden", !showRow);
    btnToggleEnglish.setAttribute("aria-pressed", String(showEnglishLetters));
    const pill = btnToggleEnglish.querySelector(".toggle-pill");
    if (pill) pill.textContent = showEnglishLetters ? "ON" : "OFF";
  }

  function syncActiveFieldsToInputs() {
    const src = showEnglishLetters ? englishFields : originalFields;
    fieldName.value = src.name || "";
    fieldTitle.value = src.title || "";
    fieldCompany.value = src.company || "";
    fieldAddress.value = src.address || "";
  }

  function captureInputsToActiveFields() {
    const target = showEnglishLetters ? englishFields : originalFields;
    target.name = fieldName.value;
    target.title = fieldTitle.value;
    target.company = fieldCompany.value;
    target.address = fieldAddress.value;
  }

  btnToggleEnglish.addEventListener("click", () => {
    captureInputsToActiveFields();
    showEnglishLetters = !showEnglishLetters;
    if (showEnglishLetters) {
      for (const k of TRANSLIT_KEYS) {
        if (!englishFields[k] && originalFields[k]) {
          englishFields[k] = Transliterate.toLatin(originalFields[k]);
        }
      }
    }
    syncActiveFieldsToInputs();
    updateEnglishToggleUI();
    updateHeroCard();
    syncRowDisplays(null);
  });

  function populateForm(data, opts = {}) {
    fieldId.value = data.id || "";
    currentAccent = data.accent || "";
    currentScannedAt = data.scannedAt || new Date().toISOString();
    correctedFieldsSet = new Set(opts.isNewScan ? [] : (data.correctedFields || []));
    showMissingFields = false;
    showEnglishLetters = false;

    originalFields = {
      name: data.name || "",
      title: data.title || "",
      company: data.company || "",
      address: data.address || "",
    };
    const eng = data.english || {};
    englishFields = {
      name: eng.name || (Transliterate.hasIndic(originalFields.name) ? Transliterate.toLatin(originalFields.name) : ""),
      title: eng.title || (Transliterate.hasIndic(originalFields.title) ? Transliterate.toLatin(originalFields.title) : ""),
      company: eng.company || (Transliterate.hasIndic(originalFields.company) ? Transliterate.toLatin(originalFields.company) : ""),
      address: eng.address || (Transliterate.hasIndic(originalFields.address) ? Transliterate.toLatin(originalFields.address) : ""),
    };

    syncActiveFieldsToInputs();
    updateEnglishToggleUI();
    fieldPhones.value = data.phones || "";
    fieldEmail.value = data.email || "";
    fieldWebsite.value = data.website || "";
    currentRawText = data.rawText || "";

    // Reset any open inline editors
    detailRows.forEach((row) => {
      const key = row.dataset.key;
      getRowInput(key).classList.add("hidden");
      getRowValueEl(key).classList.remove("hidden");
    });

    // Side-by-side photo on wide screens when scanning
    if (opts.isNewScan && ImageTools.drawToCanvas(resultPhotoCanvas)) {
      resultPhotoPanel.classList.add("has-photo");
    } else {
      resultPhotoPanel.classList.remove("has-photo");
    }

    // Collapse "Fix details" by default
    fixDetailsBody.classList.add("hidden");
    btnFixDetails.setAttribute("aria-expanded", "false");
    walletToast.classList.add("hidden");

    const lines = data.lines || (currentRawText ? currentRawText.split(/\r?\n/).filter((l) => l.trim()) : []);
    renderRawLines(lines);
    updateHeroCard();
    updateQuickActions();
    syncRowDisplays(opts.confidence ?? null);

    if (opts.isNewScan) {
      digitalCard.classList.remove("card-flip-in");
      void digitalCard.offsetWidth;
      digitalCard.classList.add("card-flip-in");
    }
  }

  [
    ["name", fieldName],
    ["title", fieldTitle],
    ["company", fieldCompany],
    ["phones", fieldPhones],
    ["email", fieldEmail],
    ["website", fieldWebsite],
    ["address", fieldAddress],
  ].forEach(([key, el]) => {
    el.addEventListener("input", () => {
      correctedFieldsSet.add(key);
      if (TRANSLIT_KEYS.includes(key)) {
        if (showEnglishLetters) {
          englishFields[key] = el.value;
        } else {
          originalFields[key] = el.value;
          if (Transliterate.hasIndic(el.value)) {
            englishFields[key] = Transliterate.toLatin(el.value);
          }
          updateEnglishToggleUI();
        }
      }
      if (key === "name" || key === "title" || key === "company") {
        updateHeroCard();
      }
      if (key === "phones" || key === "email") {
        updateQuickActions();
      }
      syncRowDisplays(null);
    });
  });

  btnFixDetails.addEventListener("click", () => {
    const isHidden = fixDetailsBody.classList.toggle("hidden");
    btnFixDetails.setAttribute("aria-expanded", String(!isHidden));
  });

  function renderRawLines(lines) {
    rawLinesEl.innerHTML = "";
    if (!lines.length) {
      rawLinesEl.innerHTML = '<p class="empty-muted">No raw text available.</p>';
      return;
    }
    for (const line of lines) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "raw-line-btn";
      btn.textContent = line;
      btn.addEventListener("click", () => openAssignSheet(line));
      rawLinesEl.appendChild(btn);
    }
  }

  function openAssignSheet(line) {
    selectedRawLine = line;
    assignPreview.textContent = line;
    assignSheet.classList.remove("hidden");
  }

  function closeAssignSheet() {
    assignSheet.classList.add("hidden");
    selectedRawLine = "";
  }

  assignClose.addEventListener("click", closeAssignSheet);
  assignSheet.addEventListener("click", (e) => {
    if (e.target === assignSheet) closeAssignSheet();
  });

  assignTargetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const el = document.getElementById(targetId);
      if (!el || !selectedRawLine) return;

      if (targetId === "field-phones") {
        const extracted = Parser.extractPhones(selectedRawLine);
        const val = extracted.length ? extracted.join(", ") : Parser.normalizeDigits(selectedRawLine);
        el.value = el.value.trim() ? `${el.value.trim()}, ${val}` : val;
      } else if (targetId === "field-address") {
        el.value = el.value.trim() ? `${el.value.trim()}, ${selectedRawLine}` : selectedRawLine;
      } else if (targetId === "field-website" && !/^https?:\/\//i.test(selectedRawLine)) {
        el.value = `https://${selectedRawLine.trim()}`;
      } else {
        el.value = selectedRawLine.trim();
      }

      el.dispatchEvent(new Event("input"));
      closeAssignSheet();
    });
  });

  function getFormCard() {
    captureInputsToActiveFields();
    const eng = {};
    for (const k of TRANSLIT_KEYS) {
      eng[k] = englishFields[k] || (Transliterate.hasIndic(originalFields[k]) ? Transliterate.toLatin(originalFields[k]) : "");
    }
    return {
      id: fieldId.value,
      accent: currentAccent,
      scannedAt: currentScannedAt || new Date().toISOString(),
      correctedFields: [...correctedFieldsSet],
      name: originalFields.name,
      title: originalFields.title,
      company: originalFields.company,
      phones: fieldPhones.value,
      email: fieldEmail.value,
      website: fieldWebsite.value,
      address: originalFields.address,
      english: eng,
      rawText: currentRawText,
    };
  }

  function setBtnEnabled(el, enabled) {
    el.classList.toggle("disabled", !enabled);
    el.setAttribute("aria-disabled", String(!enabled));
  }

  function updateQuickActions() {
    const phones = Storage.getPhoneList(fieldPhones.value);
    const hasEmail = Boolean(Storage.getEmailUrl(fieldEmail.value));
    setBtnEnabled(actCall, phones.length > 0);
    setBtnEnabled(actWhatsapp, phones.length > 0);
    setBtnEnabled(actEmail, hasEmail);
  }

  function triggerPhoneAction(phonesStr, mode) {
    const list = Storage.getPhoneList(phonesStr);
    if (!list.length) return;

    if (list.length === 1) {
      const url = mode === "call"
        ? Storage.getCallUrlForNumber(list[0])
        : Storage.getWhatsAppUrlForNumber(list[0]);
      if (mode === "whatsapp") {
        window.open(url, "_blank", "noopener");
      } else {
        window.location.href = url;
      }
      return;
    }

    // Multiple phone numbers: ask which one to use
    phoneSheetTitle.textContent = mode === "call" ? "Call which number?" : "WhatsApp which number?";
    phoneSheetList.innerHTML = "";
    for (const num of list) {
      const a = document.createElement("a");
      a.className = "btn btn-secondary btn-block";
      a.textContent = Storage.formatPhoneDisplay(num);
      a.href = mode === "call"
        ? Storage.getCallUrlForNumber(num)
        : Storage.getWhatsAppUrlForNumber(num);
      if (mode === "whatsapp") {
        a.target = "_blank";
        a.rel = "noopener";
      }
      a.addEventListener("click", () => phoneSheet.classList.add("hidden"));
      phoneSheetList.appendChild(a);
    }
    phoneSheet.classList.remove("hidden");
  }

  phoneSheetClose.addEventListener("click", () => phoneSheet.classList.add("hidden"));
  phoneSheet.addEventListener("click", (e) => {
    if (e.target === phoneSheet) phoneSheet.classList.add("hidden");
  });

  actCall.addEventListener("click", () => triggerPhoneAction(fieldPhones.value, "call"));
  actWhatsapp.addEventListener("click", () => triggerPhoneAction(fieldPhones.value, "whatsapp"));
  actEmail.addEventListener("click", () => {
    const url = Storage.getEmailUrl(fieldEmail.value);
    if (url) window.location.href = url;
  });

  // Save ONLY saves to the wallet, with a short "Added to wallet" animation
  btnSaveWallet.addEventListener("click", () => {
    const card = getFormCard();
    if (!card.name && !card.company && !card.phones && !card.email) {
      showAlert("Please add a name, company, phone, or email before saving.", "warn");
      return;
    }
    const saved = Storage.save(card);
    fieldId.value = saved.id;
    currentAccent = saved.accent;
    expandedCardId = saved.id;
    renderSavedList(searchSaved.value);

    walletToast.classList.remove("hidden");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (saveToastTimer) clearTimeout(saveToastTimer);
    saveToastTimer = setTimeout(() => {
      walletToast.classList.add("hidden");
      switchView("saved");
    }, reduced ? 250 : 850);
  });

  function requestVCardDownload(card) {
    const eng = card.english || {};
    const hasEnglishDiff = TRANSLIT_KEYS.some((k) => eng[k] && eng[k] !== card[k]);
    if (!hasEnglishDiff) {
      Storage.downloadVCard(card, false);
      return;
    }
    pendingVcfCard = card;
    vcfLangSheet.classList.remove("hidden");
  }

  vcfLangClose.addEventListener("click", () => {
    vcfLangSheet.classList.add("hidden");
    pendingVcfCard = null;
  });
  vcfLangSheet.addEventListener("click", (e) => {
    if (e.target === vcfLangSheet) {
      vcfLangSheet.classList.add("hidden");
      pendingVcfCard = null;
    }
  });
  btnVcfOriginal.addEventListener("click", () => {
    if (pendingVcfCard) Storage.downloadVCard(pendingVcfCard, false);
    vcfLangSheet.classList.add("hidden");
    pendingVcfCard = null;
  });
  btnVcfEnglish.addEventListener("click", () => {
    if (pendingVcfCard) Storage.downloadVCard(pendingVcfCard, true);
    vcfLangSheet.classList.add("hidden");
    pendingVcfCard = null;
  });

  // Separate button to download .vcf
  actVcf.addEventListener("click", () => {
    requestVCardDownload(getFormCard());
  });

  btnRetake.addEventListener("click", () => {
    hideAlert();
    showHome();
    switchView("scan");
  });

  searchSaved.addEventListener("input", () => {
    renderSavedList(searchSaved.value);
  });

  function renderSavedList(query = "") {
    const all = Storage.getAll();
    savedCountEl.textContent = String(all.length);
    walletFooterActions.classList.toggle("hidden", all.length === 0);

    const items = Storage.search(query);
    savedListEl.innerHTML = "";

    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      if (all.length) {
        empty.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
        const p = document.createElement("p");
        p.textContent = `No cards match "${query}".`;
        empty.appendChild(p);
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "btn btn-sm btn-outline";
        clearBtn.textContent = "Clear search";
        clearBtn.addEventListener("click", () => {
          searchSaved.value = "";
          renderSavedList("");
        });
        empty.appendChild(clearBtn);
      } else {
        empty.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          <p>Your wallet is empty. Scan a business card to save it here.</p>
        `;
        const goScan = document.createElement("button");
        goScan.type = "button";
        goScan.className = "btn btn-sm btn-saffron";
        goScan.textContent = "Scan your first card";
        goScan.addEventListener("click", () => switchView("scan"));
        empty.appendChild(goScan);
      }
      savedListEl.appendChild(empty);
      return;
    }

    items.forEach((card, idx) => {
      const accent = card.accent || Storage.pickAccent(idx);
      const isExpanded = expandedCardId === card.id;

      const el = document.createElement("article");
      el.className = `wallet-card${isExpanded ? " expanded" : ""}`;
      el.style.setProperty("--card-accent", accent);

      const headerBtn = document.createElement("button");
      headerBtn.type = "button";
      headerBtn.className = "wallet-card-header";
      headerBtn.setAttribute("aria-expanded", String(isExpanded));

      const info = document.createElement("div");
      const h3 = document.createElement("h3");
      h3.className = "wallet-card-title";
      h3.textContent = card.name || card.company || "Unnamed Contact";
      info.appendChild(h3);

      const sub = [card.title, card.company].filter(Boolean).join(" • ") || Storage.formatPhoneDisplay(card.phones) || card.email;
      if (sub) {
        const p = document.createElement("p");
        p.className = "wallet-card-sub";
        p.textContent = sub;
        info.appendChild(p);
      }

      const chevron = document.createElement("span");
      chevron.setAttribute("aria-hidden", "true");
      chevron.textContent = isExpanded ? "▴" : "▾";

      headerBtn.appendChild(info);
      headerBtn.appendChild(chevron);
      headerBtn.addEventListener("click", () => {
        expandedCardId = isExpanded ? null : card.id;
        renderSavedList(searchSaved.value);
      });
      el.appendChild(headerBtn);

      const body = document.createElement("div");
      body.className = "wallet-card-body";

      if (card.phones) {
        const p = document.createElement("p");
        p.className = "wallet-detail";
        p.textContent = `📞 ${Storage.formatPhoneDisplay(card.phones)}`;
        body.appendChild(p);
      }
      if (card.email) {
        const p = document.createElement("p");
        p.className = "wallet-detail";
        p.textContent = `✉️ ${card.email}`;
        body.appendChild(p);
      }
      if (card.website) {
        const p = document.createElement("p");
        p.className = "wallet-detail";
        p.textContent = `🌐 ${card.website}`;
        body.appendChild(p);
      }
      if (card.address) {
        const p = document.createElement("p");
        p.className = "wallet-detail";
        p.textContent = `📍 ${card.address}`;
        body.appendChild(p);
      }

      const actions = document.createElement("div");
      actions.className = "wallet-actions";

      const phoneList = Storage.getPhoneList(card.phones);
      if (phoneList.length) {
        const callBtn = document.createElement("button");
        callBtn.type = "button";
        callBtn.className = "btn btn-sm btn-secondary";
        callBtn.textContent = "Call";
        callBtn.addEventListener("click", () => triggerPhoneAction(card.phones, "call"));
        actions.appendChild(callBtn);

        const waBtn = document.createElement("button");
        waBtn.type = "button";
        waBtn.className = "btn btn-sm btn-secondary";
        waBtn.textContent = "WhatsApp";
        waBtn.addEventListener("click", () => triggerPhoneAction(card.phones, "whatsapp"));
        actions.appendChild(waBtn);
      }

      const vcfBtn = document.createElement("button");
      vcfBtn.type = "button";
      vcfBtn.className = "btn btn-sm btn-secondary";
      vcfBtn.textContent = "Add to contacts";
      vcfBtn.addEventListener("click", () => requestVCardDownload(card));
      actions.appendChild(vcfBtn);

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-sm btn-outline";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => {
        populateForm(card, { isNewScan: false });
        switchView("result");
      });
      actions.appendChild(editBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        lastDeletedCard = card;
        Storage.remove(card.id);
        if (expandedCardId === card.id) expandedCardId = null;
        renderSavedList(searchSaved.value);
        undoBar.classList.remove("hidden");
        if (undoTimer) clearTimeout(undoTimer);
        undoTimer = setTimeout(() => {
          undoBar.classList.add("hidden");
          lastDeletedCard = null;
        }, 6000);
      });
      actions.appendChild(delBtn);

      body.appendChild(actions);
      el.appendChild(body);
      savedListEl.appendChild(el);
    });
  }
});
