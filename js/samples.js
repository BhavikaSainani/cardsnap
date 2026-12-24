window.CardSnap = window.CardSnap || {};

window.CardSnap.Samples = (() => {
  const SAMPLES = {
    eng: {
      label: "English Sample",
      lang: "eng",
      lines: [
        { text: "KIRAN CLOUD SYSTEMS PVT. LTD.", size: 28, weight: "bold", color: "#0d5c63", y: 95 },
        { text: "Rohan Mehta", size: 42, weight: "bold", color: "#141b29", y: 185 },
        { text: "Senior Product Manager", size: 24, weight: "normal", color: "#556278", y: 228 },
        { text: "Phone: +91 98250 41234, 079-26581234", size: 22, weight: "normal", color: "#141b29", y: 315 },
        { text: "Email: rohan.mehta@kirancloud.in", size: 22, weight: "normal", color: "#141b29", y: 358 },
        { text: "Web: www.kirancloud.in", size: 22, weight: "normal", color: "#141b29", y: 400 },
        { text: "402 Titanium City Center, Satellite, Ahmedabad 380015", size: 20, weight: "normal", color: "#334155", y: 455 },
      ],
      expected: {
        name: "Rohan Mehta",
        title: "Senior Product Manager",
        company: "Kiran Cloud Systems Pvt. Ltd.",
        phones: "+919825041234, 07926581234",
        email: "rohan.mehta@kirancloud.in",
        website: "https://www.kirancloud.in",
        address: "402 Titanium City Center, Satellite, Ahmedabad 380015",
      },
    },
    guj: {
      label: "Gujarati Sample",
      lang: "eng+guj",
      lines: [
        { text: "નવકાર ટેક્સટાઇલ્સ પ્રા. લિ.", size: 30, weight: "bold", color: "#0d5c63", y: 95 },
        { text: "પરેશભાઈ પટેલ", size: 40, weight: "bold", color: "#141b29", y: 185 },
        { text: "મેનેજિંગ ડિરેક્ટર", size: 24, weight: "normal", color: "#556278", y: 230 },
        { text: "ફોન: +91 ૯૮૨૫૦ ૫૪૩૨૧", size: 24, weight: "normal", color: "#141b29", y: 315 },
        { text: "paresh@navkartex.in", size: 22, weight: "normal", color: "#141b29", y: 360 },
        { text: "www.navkartex.in", size: 22, weight: "normal", color: "#141b29", y: 402 },
        { text: "૧૦૫, રિંગ રોડ, સુરત ૩૯૫૦૦૨", size: 22, weight: "normal", color: "#334155", y: 455 },
      ],
      expected: {
        name: "પરેશભાઈ પટેલ",
        title: "મેનેજિંગ ડિરેક્ટર",
        company: "નવકાર ટેક્સટાઇલ્સ પ્રા. લિ.",
        phones: "+919825054321",
        email: "paresh@navkartex.in",
        website: "https://www.navkartex.in",
        address: "૧૦૫, રિંગ રોડ, સુરત ૩૯૫૦૦૨",
      },
    },
    hin: {
      label: "Hindi Sample",
      lang: "eng+hin",
      lines: [
        { text: "सूर्योदय एंटरप्राइजेज", size: 30, weight: "bold", color: "#0d5c63", y: 95 },
        { text: "राजेश शर्मा", size: 40, weight: "bold", color: "#141b29", y: 185 },
        { text: "वित्त सलाहकार", size: 24, weight: "normal", color: "#556278", y: 230 },
        { text: "मोबाइल: +91 ९८११२ ३४५६७", size: 24, weight: "normal", color: "#141b29", y: 315 },
        { text: "rajesh@suryoday.co.in", size: 22, weight: "normal", color: "#141b29", y: 360 },
        { text: "www.suryoday.co.in", size: 22, weight: "normal", color: "#141b29", y: 402 },
        { text: "२४, नेहरू प्लेस, नई दिल्ली ११००१९", size: 22, weight: "normal", color: "#334155", y: 455 },
      ],
      expected: {
        name: "राजेश शर्मा",
        title: "वित्त सलाहकार",
        company: "सूर्योदय एंटरप्राइजेज",
        phones: "+919811234567",
        email: "rajesh@suryoday.co.in",
        website: "https://www.suryoday.co.in",
        address: "२४, नेहरू प्लेस, नई दिल्ली ११००१९",
      },
    },
  };

  function createSampleCanvas(key) {
    const sample = SAMPLES[key] || SAMPLES.eng;
    const canvas = document.createElement("canvas");
    canvas.width = 1040;
    canvas.height = 560;
    const ctx = canvas.getContext("2d");

    // Clean card background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle accent bar on left
    ctx.fillStyle = "#0d5c63";
    ctx.fillRect(0, 0, 26, canvas.height);

    // Subtle divider
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(64, 265, 900, 2);

    for (const line of sample.lines) {
      ctx.fillStyle = line.color;
      ctx.font = `${line.weight} ${line.size}px "Noto Sans", "Noto Sans Gujarati", "Noto Sans Devanagari", system-ui, sans-serif`;
      ctx.fillText(line.text, 64, line.y);
    }

    return { canvas, sample };
  }

  return {
    SAMPLES,
    createSampleCanvas,
  };
})();
