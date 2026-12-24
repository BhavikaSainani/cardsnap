window.CardSnap = window.CardSnap || {};

window.CardSnap.Transliterate = (() => {
  const VOWELS = {
    // Gujarati
    "અ": "a", "આ": "aa", "ઇ": "i", "ઈ": "ee", "ઉ": "u", "ઊ": "oo",
    "ઋ": "ri", "એ": "e", "ઐ": "ai", "ઓ": "o", "ઔ": "au",
    // Devanagari
    "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo",
    "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
  };

  const MATRAS = {
    // Gujarati
    "ા": "a", "િ": "i", "ી": "i", "ુ": "u", "ૂ": "u", "ૃ": "ri",
    "ે": "e", "ૈ": "ai", "ો": "o", "ૌ": "au", "ૅ": "e", "ૉ": "o",
    // Devanagari
    "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri",
    "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॅ": "e", "ॉ": "o",
  };

  const CONSONANTS = {
    // Gujarati
    "ક": "k", "ખ": "kh", "ગ": "g", "ઘ": "gh", "ઙ": "ng",
    "ચ": "ch", "છ": "chh", "જ": "j", "ઝ": "jh", "ઞ": "ny",
    "ટ": "t", "ઠ": "th", "ડ": "d", "ઢ": "dh", "ણ": "n",
    "ત": "t", "થ": "th", "દ": "d", "ધ": "dh", "ન": "n",
    "પ": "p", "ફ": "ph", "બ": "b", "ભ": "bh", "મ": "m",
    "ય": "y", "ર": "r", "લ": "l", "ળ": "l", "વ": "v",
    "શ": "sh", "ષ": "sh", "સ": "s", "હ": "h",
    // Devanagari
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng",
    "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
    "य": "y", "र": "r", "ल": "l", "ळ": "l", "व": "v",
    "श": "sh", "ष": "sh", "स": "s", "ह": "h",
    // Devanagari nukta forms
    "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "फ़": "f", "ड़": "r", "ढ़": "rh",
  };

  const VIRAMA = new Set(["્", "्"]);
  const ANUSVARA = new Set(["ં", "ं", "ઁ", "ँ"]);
  const VISARGA = new Set(["ઃ", "ः"]);
  const NUKTA = new Set(["઼", "़"]);

  const DIGITS = {
    "૦": "0", "૧": "1", "૨": "2", "૩": "3", "૪": "4",
    "૫": "5", "૬": "6", "૭": "7", "૮": "8", "૯": "9",
    "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
    "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
  };

  const WORD_DICT = {
    // Hindi business & loanword dictionary
    "डेटा": "Data",
    "एनालिटिक्स": "Analytics",
    "एनालिस्ट": "Analyst",
    "विश्लेषक": "Analyst",
    "मैनेजर": "Manager",
    "प्रबंधक": "Manager",
    "डायरेक्टर": "Director",
    "डिरेक्टर": "Director",
    "निदेशक": "Director",
    "इंजीनियर": "Engineer",
    "कंपनी": "Company",
    "प्राइवेट": "Private",
    "लिमिटेड": "Limited",
    "ट्रेडर्स": "Traders",
    "सॉल्यूशंस": "Solutions",
    "सोल्यूशंस": "Solutions",
    "सर्विसेज": "Services",
    "सर्विसेस": "Services",
    "मार्केटिंग": "Marketing",
    "सेल्स": "Sales",
    // Gujarati business & loanword dictionary
    "ડેટા": "Data",
    "એનાલિટિક્સ": "Analytics",
    "એનાલિસ્ટ": "Analyst",
    "વિશ્લેષક": "Analyst",
    "મેનેજર": "Manager",
    "ડિરેક્ટર": "Director",
    "ડાયરેક્ટર": "Director",
    "એન્જિનિયર": "Engineer",
    "કંપની": "Company",
    "પ્રાઇવેટ": "Private",
    "લિમિટેડ": "Limited",
    "ટ્રેડર્સ": "Traders",
    "સોલ્યુશન્સ": "Solutions",
    "સર્વિસિસ": "Services",
    "માર્કેટિંગ": "Marketing",
    "સેલ્સ": "Sales",
  };

  const INDIC_RE = /[\u0900-\u097F\u0A80-\u0AFF]/;

  function hasIndic(text) {
    return INDIC_RE.test(text || "");
  }

  function capitalizeWord(w) {
    if (!w) return "";
    return w.charAt(0).toUpperCase() + w.slice(1);
  }

  function transliterateWord(word) {
    if (!INDIC_RE.test(word)) {
      return [...word].map((ch) => DIGITS[ch] || ch).join("");
    }

    const chars = [...word];
    let out = "";

    for (let i = 0; i < chars.length; i++) {
      let ch = chars[i];

      if (DIGITS[ch]) {
        out += DIGITS[ch];
        continue;
      }

      if (VOWELS[ch]) {
        out += VOWELS[ch];
        continue;
      }

      // Combine consonant + nukta if present
      if (CONSONANTS[ch] && i + 1 < chars.length && NUKTA.has(chars[i + 1])) {
        const combined = ch + chars[i + 1];
        if (CONSONANTS[combined]) {
          ch = combined;
          i++;
        }
      }

      if (CONSONANTS[ch]) {
        // Special conjuncts: ksh, gya, tr, shr
        const next1 = chars[i + 1];
        const next2 = chars[i + 2];
        if (VIRAMA.has(next1) && next2 && CONSONANTS[next2]) {
          if ((ch === "ક" || ch === "क") && (next2 === "ષ" || next2 === "ष")) {
            out += "ksh";
            i += 2;
            const after = chars[i + 1];
            if (after && MATRAS[after]) {
              out += MATRAS[after];
              i++;
            } else if (!VIRAMA.has(after) && i < chars.length - 1) {
              out += "a";
            }
            continue;
          }
          if ((ch === "જ" || ch === "ज") && (next2 === "ઞ" || next2 === "ञ")) {
            out += "gya";
            i += 2;
            if (chars[i + 1] && MATRAS[chars[i + 1]]) {
              out = out.slice(0, -1) + MATRAS[chars[i + 1]];
              i++;
            }
            continue;
          }
        }

        out += CONSONANTS[ch];

        const next = chars[i + 1];
        if (next && VIRAMA.has(next)) {
          i++;
          continue;
        }
        if (next && MATRAS[next]) {
          out += MATRAS[next];
          i++;
          continue;
        }

        // Inherent 'a': omit at end of word, or before a syllable-final vowel/matra check
        const isLastChar = i === chars.length - 1;
        const nextIsAnusvaraEnd = next && ANUSVARA.has(next) && i + 1 === chars.length - 1;
        if (!isLastChar || nextIsAnusvaraEnd) {
          out += "a";
        }
        continue;
      }

      if (ANUSVARA.has(ch)) {
        const next = chars[i + 1];
        const nextLat = next ? (CONSONANTS[next] || "") : "";
        out += /^[pb]/.test(nextLat) || nextLat === "m" ? "m" : "n";
        continue;
      }

      if (VISARGA.has(ch)) {
        out += "h";
        continue;
      }

      if (!NUKTA.has(ch) && !VIRAMA.has(ch) && !MATRAS[ch]) {
        out += ch;
      }
    }

    return capitalizeWord(out);
  }

  function toLatin(text) {
    if (!text) return "";
    // Split preserving whitespace and punctuation
    return text
      .split(/(\s+|[,.;:/\-()]+)/)
      .map((token) => {
        if (WORD_DICT[token]) return WORD_DICT[token];
        return INDIC_RE.test(token)
          ? transliterateWord(token)
          : [...token].map((c) => DIGITS[c] || c).join("");
      })
      .join("");
  }

  return {
    hasIndic,
    toLatin,
  };
})();
