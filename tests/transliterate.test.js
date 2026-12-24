const assert = require("assert");

global.window = { CardSnap: {} };
require("../js/transliterate.js");

const { Transliterate } = global.window.CardSnap;

const cases = [
  ["રિયા શાહ", "Riya Shah"],
  ["रिया शर्मा", "Riya Sharma"],
  ["પરેશ પટેલ", "Paresh Patel"],
  ["राजेश शर्मा", "Rajesh Sharma"],
  ["સુરત ૩૯૫૦૦૨", "Surat 395002"],
  ["अहमदाबाद, गुजरात", "Ahamadabad, Gujarat"],
  // Hindi business & loanword dictionary
  ["डेटा विश्लेषक", "Data Analyst"],
  ["सूर्योदय एनालिटिक्स", "Suryoday Analytics"],
  ["प्राइवेट लिमिटेड कंपनी", "Private Limited Company"],
  ["सेल्स और मार्केटिंग मैनेजर", "Sales Aur Marketing Manager"],
  ["इंजीनियर और डायरेक्टर", "Engineer Aur Director"],
  // Gujarati business & loanword dictionary
  ["ડેટા એનાલિસ્ટ", "Data Analyst"],
  ["નવકાર એનાલિટિક્સ પ્રાઇવેટ લિમિટેડ", "Navakar Analytics Private Limited"],
  ["સેલ્સ અને માર્કેટિંગ મેનેજર", "Sales Ane Marketing Manager"],
  ["ટ્રેડર્સ સોલ્યુશન્સ સર્વિસિસ", "Traders Solutions Services"],
  ["ડિરેક્ટર અને એન્જિનિયર", "Director Ane Engineer"],
];

for (const [input, expected] of cases) {
  const actual = Transliterate.toLatin(input);
  assert.strictEqual(actual, expected, `Expected "${input}" -> "${expected}", got "${actual}"`);
  console.log(`PASS: "${input}" -> "${actual}"`);
}

console.log("All transliteration tests passed.");
