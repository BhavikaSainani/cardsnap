# CardSnap

Scan English, Gujarati, and Hindi business cards and save contacts directly from your phone—100% on-device with no backend, login, or API keys.

## Features
- **Camera & Upload**: Take a photo with your phone camera, upload an image, or test with built-in English, Gujarati, and Hindi sample cards.
- **Photo Prep**: Automatic EXIF rotation fix, resizing for large photos, optional corner crop ("Use full photo"), 90° rotation, and contrast boost.
- **On-Device OCR**: Runs Tesseract.js (`eng`, `eng+guj`, `eng+hin`) in the browser with a scanning-line animation, progress bar, and Cancel button.
- **Smart Parsing**: Extracts Name, Job Title, Company, Phone numbers (Indian mobile & STD landlines, including Gujarati `૦–૯` and Devanagari `०–९` digits), Email, Website, and Address.
- **Digital Card Result**: Ink-blue digital card with initials avatar, round Call / WhatsApp / Email / Save buttons, compact inline-editable rows, **"Add to phone contacts (.vcf)"** (UTF-8), and raw OCR lines under **Fix details**.
- **Card Wallet**: Overlapping card stack saved in `localStorage` with search, colour accents, tap-to-expand, edit, and delete.
- **Data Pipeline & SQL Tab**: Tracks raw text vs. cleaned fields, scan timestamp, schema version, validation status, duplicate detection & merge, formula-safe UTF-8 CSV/JSON export, and an on-demand DuckDB-WASM SQL query box.

## Run Locally
Because CardSnap is a static site with relative paths, serve it with any local HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser (or on your phone on the same network).

To run the parser unit tests:

```bash
node tests/parser.test.js
```

## Known Limitations
- **First-time language download**: Tesseract.js downloads the selected language pack (`eng`, `guj`, `hin`) from CDN on first scan; an internet connection is required for that initial download and for DuckDB-WASM in the Data tab.
- **Mixed-script & stylized cards**: Decorative fonts, low-contrast backgrounds, or mixed-script lines can introduce OCR errors; use **Fix details** to move raw lines into fields.
- **Rule-based parsing**: Unusual card layouts or company names without common keywords may need quick inline editing.
