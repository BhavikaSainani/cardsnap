const assert = require("assert");

global.window = { CardSnap: {} };
require("../js/parser.js");
require("../js/samples.js");

const { Parser, Samples } = global.window.CardSnap;

function runTest(label, rawText, expected) {
  const got = Parser.parse(rawText);
  for (const [field, expVal] of Object.entries(expected)) {
    assert.strictEqual(
      got[field].toLowerCase(),
      expVal.toLowerCase(),
      `${label} -> ${field}: expected "${expVal}", got "${got[field]}"`
    );
  }
  console.log(`PASS: ${label}`);
}

// 1. All three built-in sample cards
for (const [key, sample] of Object.entries(Samples.SAMPLES)) {
  const raw = sample.lines.map((l) => l.text).join("\n");
  runTest(`Sample (${key})`, raw, sample.expected);
}

// 2. Hindi demo card scenario (job title + analytics company + city/state address)
runTest(
  "Hindi Analytics Demo Card",
  [
    "सूर्योदय एनालिटिक्स",
    "अमित वर्मा",
    "डेटा विश्लेषक",
    "+91 ९८७६५ ४३२१०",
    "amit@suryodayanalytics.in",
    "www.suryodayanalytics.in",
    "अहमदाबाद, गुजरात",
  ].join("\n"),
  {
    name: "अमित वर्मा",
    title: "डेटा विश्लेषक",
    company: "सूर्योदय एनालिटिक्स",
    phones: "+919876543210",
    email: "amit@suryodayanalytics.in",
    website: "https://www.suryodayanalytics.in",
    address: "अहमदाबाद, गुजरात",
  }
);

// 3. Different name, title, company, and city/state
runTest(
  "Different Card (Bengaluru Tech)",
  [
    "BluePeak Technologies LLP",
    "Priya Nair",
    "Lead Software Engineer",
    "98450 11223",
    "priya.nair@bluepeak.io",
    "bluepeak.io",
    "Indiranagar, Bengaluru, Karnataka 560038",
  ].join("\n"),
  {
    name: "Priya Nair",
    title: "Lead Software Engineer",
    company: "BluePeak Technologies LLP",
    phones: "+919845011223",
    email: "priya.nair@bluepeak.io",
    website: "https://bluepeak.io",
    address: "Indiranagar, Bengaluru, Karnataka 560038",
  }
);

// 4. Symbol-only noise lines (e.g. "\\", "---") must be ignored
runTest(
  "Symbol-only OCR noise ignored",
  [
    "\\\\",
    "---",
    "///",
    "Kiran Patel",
    "Operations Manager",
    "Apex Traders",
    "M: 98765-43210",
    "kiran@apextraders.in",
  ].join("\n"),
  {
    name: "Kiran Patel",
    title: "Operations Manager",
    company: "Apex Traders",
    phones: "+919876543210",
    email: "kiran@apextraders.in",
    website: "",
    address: "",
  }
);

// 5. Phone formats: dots, spaces, dashes, Mo. label, Gujarati digits
runTest(
  "Phone formats with dots, Mo. label, and Gujarati digits",
  [
    "મેહુલ શાહ",
    "Mo. ૯૮૨૫૦.૫૪૩૨૧",
    "M: +91 (0) 98765 - 43210",
    "Ph. 079.2658.1234",
  ].join("\n"),
  {
    name: "મેહુલ શાહ",
    title: "",
    company: "",
    phones: "+919825054321, +919876543210, 07926581234",
    email: "",
    website: "",
    address: "",
  }
);

// 6. All-caps or '&' company header must not be mistaken for person's name
runTest(
  "Company header vs person name",
  [
    "\\ a",
    "PATEL & SONS",
    "Rohan Patel",
    "Proprietor",
    "9825011223",
  ].join("\n"),
  {
    name: "Rohan Patel",
    title: "Proprietor",
    company: "PATEL & SONS",
    phones: "+919825011223",
    email: "",
    website: "",
    address: "",
  }
);

console.log("All parser tests passed.");
