window.CardSnap = window.CardSnap || {};

window.CardSnap.Parser = (() => {
  const GUJ_DIGITS = "૦૧૨૩૪૫૬૭૮૯";
  const DEV_DIGITS = "०१२३४५६७८९";

  function normalizeDigits(str) {
    if (!str) return "";
    let out = "";
    for (const ch of str) {
      const gIdx = GUJ_DIGITS.indexOf(ch);
      if (gIdx !== -1) {
        out += String(gIdx);
        continue;
      }
      const dIdx = DEV_DIGITS.indexOf(ch);
      if (dIdx !== -1) {
        out += String(dIdx);
        continue;
      }
      out += ch;
    }
    return out;
  }

  function normalizeIndianPhone(raw) {
    const ascii = normalizeDigits(raw);
    const hasPlus = ascii.trim().startsWith("+");
    const digits = ascii.replace(/\D/g, "");

    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      return `+91${digits}`;
    }
    if (digits.length === 13 && digits.startsWith("910") && /^[6-9]/.test(digits.slice(3))) {
      return `+91${digits.slice(3)}`;
    }
    if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) {
      return `+${digits}`;
    }
    if (digits.length === 11 && digits.startsWith("0")) {
      // Indian STD landline (e.g. 079-26581234, 079.2658.1234) vs 0-prefixed 10-digit mobile
      if (/^0\d{2,4}[\s\-.)]/.test(ascii.trim())) {
        return digits;
      }
      if (/^[6-9]/.test(digits.slice(1))) {
        return `+91${digits.slice(1)}`;
      }
    }
    // Landline (e.g. 07926581234) or international
    if (digits.length >= 10 && digits.length <= 13) {
      return hasPlus ? `+${digits}` : digits;
    }
    return null;
  }

  function extractPhones(text) {
    const ascii = normalizeDigits(text);
    // Match phone-like sequences including +91, spaces, hyphens, dots, parentheses
    const candidates = ascii.match(/(?:\+?\d[\d\s\-().]{8,22}\d)/g) || [];
    const seen = new Set();
    const phones = [];

    for (const c of candidates) {
      // Skip 6-digit PIN codes or years
      const justDigits = c.replace(/\D/g, "");
      if (justDigits.length < 10 || justDigits.length > 13) continue;
      const norm = normalizeIndianPhone(c);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        phones.push(norm);
      }
    }
    return phones;
  }

  function extractEmail(text) {
    const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    return match ? match[0].toLowerCase() : "";
  }

  function extractWebsite(text, email) {
    // Remove email first so domain part of email isn't matched as website
    const cleaned = email ? text.replace(new RegExp(email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), " ") : text;
    const matches = cleaned.match(/\b((?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.(?:com|in|co\.in|org|net|io|biz|info|co|app|dev)(?:\/[^\s,;]*)?)\b/gi);
    if (!matches || matches.length === 0) return "";
    let url = matches[0].trim();
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }
    return url;
  }

  const COMPANY_RE = /\b(pvt\.?|ltd\.?|llp|inc\.?|corp\.?|co\.?|sons|bros\.?|brothers|analytics|systems|solutions|technologies|tech|enterprises?|industries|textiles|traders|associates|group|studio|services|agency|consultancy|consultants|labs|infotech|softtech|software|ventures|exports|imports|foods|pharma|medical|clinic|hospital|builders|developers|constructions|realty|properties|estates|jewellers|jewels|hardware|motors|auto|logistics|travels|tours|hotel|restaurant|cafe|bakery|mart|store|emporium|collection|fashion|boutique|creations?|graphics|prints|packaging|plastics|steels|metals|electronics|electricals|communications|digital|media|works|engg?\.?)\b|પ્રા\.?\s*લિ\.?|પ્રાઇવેટ\s*લિમિટેડ|લિમિટેડ|લિ\.|એનાલિટિક્સ|સિસ્ટમ્સ|સોલ્યુશન્સ|ટેક્નોલોજીસ|ટેક્સટાઇલ્સ|એન્ટરપ્રાઇઝ|ઇન્ડસ્ટ્રીઝ|ટ્રેડર્સ|એસોસિએટ્સ|ગ્રુપ|સર્વિસિસ|જ્વેલર્સ|ક્લિનિક|બ્રધર્સ|સન્સ|મોટર્સ|બિલ્ડર્સ|હાર્ડવેર|प्राइवेट\s*लिमिटेड|प्रा\.?\s*लि\.?|लिमिटेड|एनालिटिक्स|सिस्टम्स|सॉल्यूशंस|टेक्नोलॉजीज|एंटरप्राइजेज|एन्टरप्राइजेज|इंडस्ट्रीज|टेक्सटाइल्स|ट्रेडर्स|एसोसिएट्स|ग्रुप|सर्विसेज|कंसल्टेंसी|ज्वेलर्स|क्लिनिक|ब्रदर्स|संस|मोटर्स|बिल्डर्स|हार्डवेयर/i;

  const TITLE_RE = /\b(analyst|scientist|manager|director|ceo|cto|cfo|coo|founder|co-founder|owner|proprietor|partner|engineer|developer|designer|consultant|advisor|executive|head|lead|president|officer|architect|sales|marketing|specialist|coordinator|accountant|advocate|doctor|dr\.?)\b|એનાલિસ્ટ|વિશ્લેષક|મેનેજર|ડિરેક્ટર|એન્જિનિયર|સલાહકાર|સ્થાપક|અધિકારી|માલિક|પ્રોપ્રાઇટર|ડિઝાઇનર|ડેવલપર|કન્સલ્ટન્ટ|નિષ્ણાત|પ્રમુખ|પાર્ટનર|विश्लेषक|प्रबंधक|निदेशक|इंजीनियर|सलाहकार|संस्थापक|अधिकारी|मैनेजर|डिजाइनर|डेवलपर|कंसल्टेंट|विशेषज्ञ|कार्यकारी|अध्यक्ष|मालिक|प्रोप्राइटर|पार्टनर|लेखाकार/i;

  const ADDRESS_RE = /\b(road|rd\.?|street|st\.?|nagar|society|tower|floor|complex|center|centre|sector|phase|plaza|marg|place|satellite|shop|flat|plot|wing|bldg|building|opp\.?|opposite|near|nr\.?|behind|b\/h|above|circle|chowk|cross|lane|avenue|park|residency|apartments?|chambers|arcade|hub|mall|ahmedabad|surat|vadodara|rajkot|gandhinagar|mumbai|pune|nagpur|delhi|new delhi|bengaluru|bangalore|hyderabad|chennai|kolkata|jaipur|indore|bhopal|lucknow|chandigarh|gujarat|maharashtra|rajasthan|karnataka|tamil nadu|madhya pradesh|uttar pradesh|india)\b|રોડ|માર્ગ|નગર|સોસાયટી|સર્કલ|ચોક|દુકાન|ફ્લોર|અમદાવાદ|સુરત|વડોદરા|રાજકોટ|ગાંધીનગર|મુંબઈ|પુણે|નવી દિલ્હી|દિલ્હી|બેંગલુરુ|હૈદરાબાદ|ચેન્નઈ|કોલકાતા|જયપુર|ગુજરાત|મહારાષ્ટ્ર|રાજસ્થાન|ભારત|रोड|मार्ग|नगर|प्लेस|चौक|दुकान|मंजिल|अहमदाबाद|सूरत|वडोदरा|राजकोट|गांधीनगर|मुंबई|पुणे|नई दिल्ली|दिल्ली|बेंगलुरु|बैंगलोर|हैदराबाद|चेन्नई|कोलकाता|जयपुर|इंदौर|भोपाल|लखनऊ|गुजरात|महाराष्ट्र|राजस्थान|कर्नाटक|भारत/i;

  const LABEL_PREFIX_RE = /^(?:phone|ph\.?|mob\.?|mobile|mo\.?|m|tel\.?|call|email|e-mail|mail|web|website|url|address|add|ફોન|મોબાઇલ|ઇમેઇલ|વેબ|સરનામું|फोन|मोबाइल|ईमेल|वेब|पता)\s*[:\-–]?\s*/i;

  function countLetters(str) {
    return (String(str || "").match(/\p{L}/gu) || []).length;
  }

  function isLikelyNoise(str) {
    const s = String(str || "").trim();
    if (countLetters(s) < 2) return true;
    if (/[\\|{}[\]<>~`=*^]/.test(s)) return true;
    return false;
  }

  function isAllUpperLatin(str) {
    const letters = (str.match(/[A-Za-z]/g) || []).join("");
    return letters.length >= 4 && letters === letters.toUpperCase();
  }

  function parse(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 1 && /[\p{L}\p{N}]/u.test(l));

    const email = extractEmail(rawText);
    const website = extractWebsite(rawText, email);
    const phones = extractPhones(rawText);

    let company = "";
    let title = "";
    let name = "";
    const addressLines = [];
    const leftoverLines = [];

    for (const line of lines) {
      const asciiLine = normalizeDigits(line);

      // Skip lines that are purely email/website/phone labels
      const hasEmail = email && line.toLowerCase().includes(email);
      const hasWeb = website && line.toLowerCase().includes(website.replace(/^https?:\/\//i, "").toLowerCase());
      const linePhones = extractPhones(line);

      // Check address (6-digit Indian PIN code or address keywords)
      const hasPin = /\b[1-9]\d{5}\b/.test(asciiLine) && !linePhones.length;
      if (hasPin || (ADDRESS_RE.test(line) && !COMPANY_RE.test(line))) {
        addressLines.push(line.replace(LABEL_PREFIX_RE, "").trim());
        continue;
      }

      if (hasEmail || hasWeb || linePhones.length > 0) {
        // Don't classify contact lines as name/company/title
        continue;
      }

      if (!title && TITLE_RE.test(line) && countLetters(line) >= 2) {
        title = line;
        continue;
      }

      if (!company && COMPANY_RE.test(line) && !TITLE_RE.test(line) && countLetters(line) >= 2) {
        company = line;
        continue;
      }

      leftoverLines.push(line);
    }

    // Filter clean name/company candidates from leftover lines
    const cleanLeftovers = leftoverLines
      .map((l) => l.replace(LABEL_PREFIX_RE, "").trim())
      .filter((l) => !isLikelyNoise(l) && !/\d/.test(normalizeDigits(l)) && l.length >= 3 && l.length <= 56);

    // If company was missed and first leftover looks like an all-caps header or contains '&', prefer it as company
    if (!company && cleanLeftovers.length >= 2) {
      const first = cleanLeftovers[0];
      const second = cleanLeftovers[1];
      if ((isAllUpperLatin(first) && !isAllUpperLatin(second)) || /&/.test(first)) {
        company = first;
        name = second;
      }
    }

    if (!name && cleanLeftovers.length > 0) {
      name = cleanLeftovers[0];
    }

    if (!company && cleanLeftovers.length > 1) {
      for (const line of cleanLeftovers) {
        if (line !== name && !TITLE_RE.test(line)) {
          company = line;
          break;
        }
      }
    }

    return {
      name,
      title,
      company,
      phones: phones.join(", "),
      email,
      website,
      address: addressLines.join(", "),
      lines,
      rawText,
    };
  }

  return {
    normalizeDigits,
    normalizeIndianPhone,
    extractPhones,
    parse,
  };
})();
