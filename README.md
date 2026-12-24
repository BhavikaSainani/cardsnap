# CardSnap

Scan English, Gujarati, and Hindi business cards and save contacts directly from your phone—100% on-device with no backend, login, or API keys.

**Live App:** https://cardsnap.embarko.app

## Features
- **Camera, Upload & Samples**: Take a photo, upload an image, or try built-in English, Gujarati, and Hindi sample cards.
- **Photo Prep**: Automatic EXIF orientation fix, resizing for large photos, optional corner crop ("Use full photo"), 90° rotation, and contrast boost.
- **On-Device OCR**: Runs Tesseract.js (`eng`, `eng+guj`, `eng+hin`) in the browser with a scanning-line animation, real progress bar, and Cancel button.
- **Multilingual Parser**: Extracts Name, Job Title, Company, Phone numbers (Indian mobile & STD landlines, including Gujarati `૦–૯` and Devanagari `०–९` digits), Email, Website, and Address.
- **Digital Card Result**: Ink-blue digital card with initials avatar, round Call / WhatsApp / Email / Save buttons, compact inline-editable rows, **"Add to phone contacts (.vcf)"** (UTF-8), and raw OCR lines under **Fix details**.
- **Card Wallet**: Overlapping card stack saved in `localStorage` with search, colour accents, tap-to-expand, edit, delete with **Undo**, and **Delete all data**.
- **Data Pipeline & SQL Tab**: Separates raw OCR text and cleaned fields with schema v1 and scan timestamps, validates fields, detects and merges duplicates, exports formula-safe UTF-8 CSV/JSON, and runs local SQL via lazy-loaded DuckDB-WASM.
- **Installable PWA**: Includes `manifest.webmanifest`, SVG app icon (`assets/icon.svg`), and offline shell service worker (`sw.js`).

## Architecture

```mermaid
flowchart LR
  A["Camera / Upload / Sample"] --> B["ImageTools (EXIF, Resize, Crop, Contrast)"]
  B --> C["Tesseract.js (eng, guj, hin)"]
  C --> D["Parser (Multilingual + Indian Phones)"]
  D --> E["Digital Card Result (Inline Edit + Fix Details)"]
  E --> F["Wallet (localStorage) & .vcf Export"]
  F --> G["Data Tab (Validation, Dedupe, CSV/JSON, DuckDB-WASM)"]
```

## Screenshots
> Add mobile (`360×740`) and desktop (`1440×900`) screenshots in `docs/` (for example `docs/scan.png`, `docs/result.png`, `docs/wallet.png`) and link them here once captured from a live browser.

## Setup & Local Run
CardSnap is a static site using relative paths only:

1. Start a local static server in the project root:
   ```bash
   python -m http.server 8000
   ```
2. Open `http://localhost:8000` in your browser (or from your phone on the same network).
3. To install as a PWA, use your browser's **Add to Home Screen** / **Install app** menu.

### Run Parser Tests
```bash
node tests/parser.test.js
```

## Privacy & Known Limitations
- **What stays on your device**: Card photos, OCR text, parsed contacts, and saved wallet cards never leave your browser.
- **What is downloaded from CDN**: Tesseract.js (`5.1.1`) and selected language packs (`eng`, `guj`, `hin`) from `cdn.jsdelivr.net` when scanning, and DuckDB-WASM (`1.29.0`) from `cdn.jsdelivr.net` only when opening the Data tab.
- **OCR & layout edge cases**: Stylized fonts, low-contrast photos, or mixed-script lines can introduce OCR errors; use **Fix details** or inline row editing to correct them.
