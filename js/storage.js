window.CardSnap = window.CardSnap || {};

window.CardSnap.Storage = (() => {
  const STORAGE_KEY = "cardsnap_saved_cards_v1";
  const SCHEMA_VERSION = 1;
  const CLEANED_KEYS = ["name", "title", "company", "phones", "email", "website", "address"];
  const WALLET_ACCENTS = [
    "#F48C06", // Saffron
    "#102542", // Ink blue
    "#2A9D8F", // Deep teal
    "#D95D39", // Terracotta
    "#3D5A80", // Slate navy
    "#B56576", // Muted plum-rose
  ];

  function pickAccent(indexOrId) {
    if (typeof indexOrId === "number") {
      return WALLET_ACCENTS[indexOrId % WALLET_ACCENTS.length];
    }
    let hash = 0;
    const str = String(indexOrId || "");
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return WALLET_ACCENTS[hash % WALLET_ACCENTS.length];
  }

  function validateCard(card) {
    const c = card.cleaned || card;
    const name = (c.name || "").trim();
    const title = (c.title || "").trim();
    const company = (c.company || "").trim();
    const phones = (c.phones || "").trim();
    const email = (c.email || "").trim();
    const website = (c.website || "").trim();
    const address = (c.address || "").trim();

    const phoneParts = phones ? phones.split(",").map((s) => s.trim()).filter(Boolean) : [];
    const validPhones = getPhoneList(phones);
    let phoneStatus = "missing";
    if (phoneParts.length > 0) {
      const allValid = validPhones.length === phoneParts.length &&
        validPhones.every((p) => /^\+91[6-9]\d{9}$/.test(p) || /^0\d{9,10}$/.test(p) || /^\+?\d{10,13}$/.test(p));
      phoneStatus = allValid ? "valid" : "needs_review";
    }

    let emailStatus = "missing";
    if (email) {
      emailStatus = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "valid" : "needs_review";
    }

    let nameStatus = "missing";
    if (name) {
      const ascii = window.CardSnap.Parser.normalizeDigits(name);
      nameStatus = name.length >= 3 && !/\d/.test(ascii) ? "valid" : "needs_review";
    }

    let webStatus = "missing";
    if (website) {
      webStatus = website.includes(".") ? "valid" : "needs_review";
    }

    return {
      name: nameStatus,
      title: title ? "valid" : "missing",
      company: company ? "valid" : "missing",
      phones: phoneStatus,
      email: emailStatus,
      website: webStatus,
      address: address ? "valid" : "missing",
    };
  }

  function normalizeRecord(item) {
    const src = item.cleaned || item;
    const cleaned = {
      name: (src.name || "").trim(),
      title: (src.title || "").trim(),
      company: (src.company || "").trim(),
      phones: (src.phones || "").trim(),
      email: (src.email || "").trim(),
      website: (src.website || "").trim(),
      address: (src.address || "").trim(),
    };
    const engSrc = item.english || {};
    const english = {
      name: (engSrc.name || "").trim(),
      title: (engSrc.title || "").trim(),
      company: (engSrc.company || "").trim(),
      address: (engSrc.address || "").trim(),
    };
    const correctedFields = Array.isArray(item.correctedFields) ? [...new Set(item.correctedFields)] : [];
    const validation = validateCard(cleaned);
    return {
      id: item.id,
      accent: item.accent || pickAccent(item.id),
      schemaVersion: item.schemaVersion || SCHEMA_VERSION,
      scannedAt: item.scannedAt || item.updatedAt || new Date().toISOString(),
      updatedAt: item.updatedAt || new Date().toISOString(),
      rawText: item.rawText || "",
      cleaned,
      english,
      correctedFields,
      validation,
      ...cleaned,
    };
  }

  function getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(normalizeRecord) : [];
    } catch {
      return [];
    }
  }

  function writeAll(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function save(card) {
    const list = getAll();
    const now = new Date().toISOString();
    const id = card.id || `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const existing = list.find((item) => item.id === id);

    const cleaned = {
      name: (card.name || "").trim(),
      title: (card.title || "").trim(),
      company: (card.company || "").trim(),
      phones: (card.phones || "").trim(),
      email: (card.email || "").trim(),
      website: (card.website || "").trim(),
      address: (card.address || "").trim(),
    };

    const engSrc = card.english || (existing && existing.english) || {};
    const english = {
      name: (engSrc.name || "").trim(),
      title: (engSrc.title || "").trim(),
      company: (engSrc.company || "").trim(),
      address: (engSrc.address || "").trim(),
    };

    const correctedFields = Array.isArray(card.correctedFields)
      ? [...new Set(card.correctedFields)]
      : (existing ? existing.correctedFields : []);

    const record = normalizeRecord({
      id,
      accent: card.accent || (existing && existing.accent) || pickAccent(id),
      schemaVersion: SCHEMA_VERSION,
      scannedAt: card.scannedAt || (existing && existing.scannedAt) || now,
      updatedAt: now,
      rawText: card.rawText !== undefined ? card.rawText : (existing ? existing.rawText : ""),
      cleaned,
      english,
      correctedFields,
    });

    const idx = list.findIndex((item) => item.id === record.id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.unshift(record);
    }
    writeAll(list);
    return record;
  }

  function remove(id) {
    const list = getAll().filter((item) => item.id !== id);
    writeAll(list);
  }

  function restore(card) {
    if (!card || !card.id) return;
    const list = getAll();
    if (!list.some((item) => item.id === card.id)) {
      list.unshift(normalizeRecord(card));
      writeAll(list);
    }
  }

  function clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function search(query) {
    const q = (query || "").trim().toLowerCase();
    const list = getAll();
    if (!q) return list;
    return list.filter((c) => {
      const eng = c.english || {};
      return [
        c.name, c.title, c.company, c.phones, c.email, c.address,
        eng.name, eng.title, eng.company, eng.address,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }

  function getPrimaryPhone(phonesStr) {
    if (!phonesStr) return "";
    const first = phonesStr.split(",")[0].trim();
    const norm = window.CardSnap.Parser.normalizeIndianPhone(first);
    if (norm) return norm;
    const digits = window.CardSnap.Parser.normalizeDigits(first).replace(/[^\d+]/g, "");
    return digits;
  }

  function getPhoneList(phonesStr) {
    if (!phonesStr) return [];
    return phonesStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((raw) => {
        if (/^0\d{10}$/.test(raw)) return raw;
        const norm = window.CardSnap.Parser.normalizeIndianPhone(raw);
        return norm || window.CardSnap.Parser.normalizeDigits(raw).replace(/[^\d+]/g, "");
      })
      .filter((p) => p.length >= 6);
  }

  function formatPhoneDisplay(phonesStr) {
    if (!phonesStr) return "";
    return phonesStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => {
        const m = p.match(/^\+91([6-9]\d{9})$/);
        return m ? `+91 ${m[1].slice(0, 5)} ${m[1].slice(5)}` : p;
      })
      .join(", ");
  }

  function getCallUrlForNumber(num) {
    return num ? `tel:${num}` : "";
  }

  function getWhatsAppUrlForNumber(num) {
    if (!num) return "";
    let digits = num.replace(/\D/g, "");
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      digits = `91${digits}`;
    }
    return digits.length >= 10 ? `https://wa.me/${digits}` : "";
  }

  function getCallUrl(phonesStr) {
    const p = getPrimaryPhone(phonesStr);
    return getCallUrlForNumber(p);
  }

  function getWhatsAppUrl(phonesStr) {
    const p = getPrimaryPhone(phonesStr);
    return getWhatsAppUrlForNumber(p);
  }

  function getEmailUrl(email) {
    const e = (email || "").trim();
    return e ? `mailto:${e}` : "";
  }

  function escapeVCard(val) {
    return String(val || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  function buildVCard(card, useEnglish = false) {
    const eng = card.english || {};
    const name = useEnglish ? (eng.name || card.name) : card.name;
    const company = useEnglish ? (eng.company || card.company) : card.company;
    const title = useEnglish ? (eng.title || card.title) : card.title;
    const address = useEnglish ? (eng.address || card.address) : card.address;

    const fn = name || company || "New Contact";
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN;CHARSET=UTF-8:${escapeVCard(fn)}`,
      `N;CHARSET=UTF-8:;${escapeVCard(fn)};;;`,
    ];

    if (company) lines.push(`ORG;CHARSET=UTF-8:${escapeVCard(company)}`);
    if (title) lines.push(`TITLE;CHARSET=UTF-8:${escapeVCard(title)}`);

    if (card.phones) {
      const list = card.phones.split(",").map((s) => s.trim()).filter(Boolean);
      for (const p of list) {
        const norm = window.CardSnap.Parser.normalizeIndianPhone(p) || p;
        lines.push(`TEL;TYPE=CELL,VOICE:${norm}`);
      }
    }

    if (card.email) lines.push(`EMAIL;TYPE=INTERNET:${card.email.trim()}`);
    if (card.website) lines.push(`URL:${card.website.trim()}`);
    if (address) lines.push(`ADR;TYPE=WORK;CHARSET=UTF-8:;;${escapeVCard(address)};;;;`);

    lines.push("END:VCARD");
    return lines.join("\r\n");
  }

  function downloadVCard(card, useEnglish = false) {
    const vcf = buildVCard(card, useEnglish);
    const blob = new Blob(["\uFEFF" + vcf], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const eng = card.english || {};
    const baseName = useEnglish ? (eng.name || eng.company || card.name || card.company) : (card.name || card.company);
    const safeName = (baseName || "contact")
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, "_")
      .slice(0, 40) || "contact";
    a.href = url;
    a.download = `${safeName}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function findDuplicates() {
    const list = getAll();
    const pairs = [];
    const seenPairs = new Set();

    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const aPhones = new Set(getPhoneList(a.phones));
      const aEmail = (a.email || "").trim().toLowerCase();

      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const bPhones = getPhoneList(b.phones);
        const bEmail = (b.email || "").trim().toLowerCase();

        const sharedPhone = bPhones.find((p) => aPhones.has(p));
        const sharedEmail = aEmail && bEmail && aEmail === bEmail ? aEmail : "";

        if (sharedPhone || sharedEmail) {
          const key = `${a.id}|${b.id}`;
          if (!seenPairs.has(key)) {
            seenPairs.add(key);
            const reasons = [];
            if (sharedPhone) reasons.push(`Same phone (${sharedPhone})`);
            if (sharedEmail) reasons.push(`Same email (${sharedEmail})`);
            pairs.push({ keep: a, drop: b, reason: reasons.join(" & ") });
          }
        }
      }
    }
    return pairs;
  }

  function mergeCards(keepId, dropId) {
    const list = getAll();
    const keep = list.find((c) => c.id === keepId);
    const drop = list.find((c) => c.id === dropId);
    if (!keep || !drop) return null;

    const mergedCleaned = {};
    for (const key of CLEANED_KEYS) {
      if (key === "phones") {
        const combined = [...new Set([...getPhoneList(keep.phones), ...getPhoneList(drop.phones)])];
        mergedCleaned.phones = combined.join(", ");
      } else {
        mergedCleaned[key] = keep.cleaned[key] || drop.cleaned[key] || "";
      }
    }

    const mergedRaw = keep.rawText && drop.rawText && keep.rawText !== drop.rawText
      ? `${keep.rawText}\n---\n${drop.rawText}`
      : (keep.rawText || drop.rawText || "");

    const mergedCorrected = [...new Set([...(keep.correctedFields || []), ...(drop.correctedFields || [])])];

    const mergedEnglish = {
      name: (keep.english && keep.english.name) || (drop.english && drop.english.name) || "",
      title: (keep.english && keep.english.title) || (drop.english && drop.english.title) || "",
      company: (keep.english && keep.english.company) || (drop.english && drop.english.company) || "",
      address: (keep.english && keep.english.address) || (drop.english && drop.english.address) || "",
    };

    const updated = save({
      id: keep.id,
      accent: keep.accent,
      scannedAt: keep.scannedAt,
      rawText: mergedRaw,
      correctedFields: mergedCorrected,
      english: mergedEnglish,
      ...mergedCleaned,
    });
    remove(drop.id);
    return updated;
  }

  function getStats() {
    const list = getAll();
    const dupes = findDuplicates();
    let missingFields = 0;
    let correctedFields = 0;

    for (const card of list) {
      const val = card.validation || validateCard(card);
      for (const key of CLEANED_KEYS) {
        if (val[key] === "missing") missingFields++;
      }
      correctedFields += (card.correctedFields || []).length;
    }

    return {
      total: list.length,
      duplicates: dupes.length,
      missingFields,
      correctedFields,
    };
  }

  function escapeCSV(val) {
    let str = String(val ?? "");
    // Prevent spreadsheet formula injection (=, +, -, @, tab, CR) while keeping numbers readable
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function buildCSV() {
    const list = getAll();
    const headers = [
      "id", "name", "title", "company", "phones", "email", "website", "address",
      "scannedAt", "schemaVersion", "phoneStatus", "emailStatus", "correctedFields", "rawText",
    ];
    const rows = [headers.join(",")];
    for (const c of list) {
      rows.push([
        c.id, c.name, c.title, c.company, c.phones, c.email, c.website, c.address,
        c.scannedAt, c.schemaVersion, c.validation.phones, c.validation.email,
        (c.correctedFields || []).join(";"), c.rawText,
      ].map(escapeCSV).join(","));
    }
    return rows.join("\r\n");
  }

  function downloadBlob(content, mime, filename) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadCSV() {
    downloadBlob("\uFEFF" + buildCSV(), "text/csv;charset=utf-8", "cardsnap_export.csv");
  }

  function downloadJSON() {
    const data = getAll().map((c) => ({
      id: c.id,
      schemaVersion: c.schemaVersion,
      scannedAt: c.scannedAt,
      updatedAt: c.updatedAt,
      cleaned: c.cleaned,
      rawText: c.rawText,
      validation: c.validation,
      correctedFields: c.correctedFields,
    }));
    downloadBlob(JSON.stringify(data, null, 2), "application/json;charset=utf-8", "cardsnap_export.json");
  }

  return {
    SCHEMA_VERSION,
    CLEANED_KEYS,
    validateCard,
    getAll,
    save,
    remove,
    restore,
    clearAll,
    search,
    findDuplicates,
    mergeCards,
    getStats,
    buildCSV,
    downloadCSV,
    downloadJSON,
    pickAccent,
    formatPhoneDisplay,
    getPhoneList,
    getCallUrlForNumber,
    getWhatsAppUrlForNumber,
    getCallUrl,
    getWhatsAppUrl,
    getEmailUrl,
    buildVCard,
    downloadVCard,
  };
})();
