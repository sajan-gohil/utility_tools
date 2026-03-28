# High-Traffic Tools — Expansion Pack
> Supplement to SEO_Tool_Network_Plan.md
> All tools: static HTML + vanilla JS only. No backend, no login, no database.
> Feed each "Copilot Prompt" block directly to VS Code Copilot Chat or Inline Chat.

---

## TRAFFIC POTENTIAL OVERVIEW

| Category | Est. Monthly Searches (India) | Difficulty |
|---|---|---|
| PDF Tools | 2M+ | Low-Med |
| Image Tools | 1.5M+ | Low |
| Dev / Code Tools | 800K+ | Low |
| Text & Writing Tools | 600K+ | Very Low |
| Math & Science | 400K+ | Low |
| Network & SEO Tools | 300K+ | Low |

---

## SUBDOMAIN / HOSTING PLAN (Extends existing network)

| Subdomain | Tools Hosted |
|---|---|
| `pdf-domain.com` | All PDF utilities |
| `img-domain.com` | All image tools |
| `dev-domain.com` | Developer tools (formatter, encoder, diff, etc.) |
| `text-domain.com` | Text processing tools |
| `math-domain.com` | Math, science, engineering calculators |
| `seo-domain.com` | SEO & webmaster utilities |
| `username.github.io/tools` | Overflow / additional dev tools |

---

## SECTION A — PDF TOOLS (`pdf-domain.com`)

> All PDF work happens 100% in the browser using **PDF-lib** and **PDF.js** — both load from CDN.
> No file is ever uploaded to a server. Make this a trust signal on every page.

### Shared Setup for All PDF Tools

**Copilot Prompt — PDF shared loader:**
```
Create pdf-core.js, a vanilla JS module that:
1. Dynamically loads pdf-lib from CDN (https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js)
   and pdf.js (https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js) only when first needed
2. Exports: loadPdfLib(), loadPdfJs() — both return Promises that resolve when loaded
3. Exports: readFileAsArrayBuffer(file) — wraps FileReader in a Promise
4. Exports: downloadBlob(blob, filename) — triggers browser download
5. Exports: formatFileSize(bytes) — returns human-readable string like "2.3 MB"
6. Exports: renderPdfPageToCanvas(pdfJsDoc, pageNum, canvas, scale) — renders a single page

Add drag-and-drop support: exports setupDropZone(dropZoneEl, onFilesDropped, acceptedTypes)
where acceptedTypes is an array like ['.pdf', '.jpg']
```

---

### A1. PDF Merger

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build pdf-merger.html:

Page title: "Merge PDF Files Online Free — Combine PDFs Instantly"
Meta description: "Merge multiple PDF files into one online for free. No upload, works in browser. Fast, secure PDF combiner."

Tool UI:
- Large drop zone: "Drop PDF files here or click to browse" (multi-file, accepts .pdf only)
- File list below drop zone showing: thumbnail (first page rendered via pdf.js), 
  filename, page count, file size, delete button
- Drag handles on list items to reorder files (use HTML5 drag-and-drop on the list)
- "Merge PDFs" button (disabled until 2+ files added)
- Progress bar during merge
- Download button appears after merge with "merged_document.pdf" filename

Merge logic (using pdf-lib):
- Create new PDFDocument
- For each file in order: load as PDFDocument, copyPages all pages, add to new doc
- Save and download

Add page: display total pages that will be in merged doc.
Add privacy notice banner: "🔒 Files never leave your device. Processing is 100% in-browser."

Below tool, add SEO content:
- H2: "How to Merge PDF Files"
- H2: "When Would You Need to Merge PDFs?" — office work, assignments, portfolios
- H2: "Is it safe?" — explain browser-only processing

Add AdSense slot after SEO content.
Add related tools sidebar: Split PDF, Compress PDF, PDF to Image links.
```

---

### A2. PDF Splitter

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build pdf-splitter.html:

Page title: "Split PDF Online Free — Extract Pages from PDF"

Tool UI:
- Single PDF upload (drop zone)
- After upload: show page count and filename
- Split modes (tabs):
  1. "Extract Range" — input like "1-3, 5, 7-10" (like print dialog)
  2. "Split Every N Pages" — number input, splits into equal chunks
  3. "Extract All Pages" — splits into individual single-page PDFs
  4. "Delete Pages" — select pages to remove, download remainder

Visual page selector for modes 1 and 4:
- Render thumbnail grid (pdf.js) of all pages (max 20 shown, rest paginated)
- Clicking a thumbnail toggles selection (highlight border)
- Selected page numbers shown in chips

Output:
- For single output: direct download
- For multiple files: zip them using fflate library 
  (CDN: https://cdnjs.cloudflare.com/ajax/libs/fflate/0.8.2/fflate.min.js)
  and download as pages.zip

Add AdSense slot. Add related tools links.
```

---

### A3. PDF Compressor

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build pdf-compressor.html:

Page title: "Compress PDF Online — Reduce PDF File Size Free"

Note: True PDF recompression requires server-side tools. For browser-only,
implement a quality-reduction approach by re-rendering pages as images.

Tool UI:
- PDF upload drop zone
- After upload: show original file size
- Quality slider: "High Quality (less compression)" ←→ "Small File (more compression)"
  Maps to image quality: 0.9 → 0.5
- Compression preview: estimated output size (calculate based on page count × quality factor)
- "Compress PDF" button

Compression logic:
1. Load PDF with pdf.js
2. Create new PDFDocument with pdf-lib
3. For each page: render to canvas at selected quality scale, export canvas as JPEG
4. Embed JPEG back into new PDF page at same dimensions
5. Download compressed PDF

After compress: show side-by-side stats:
  Original: X MB | Compressed: Y MB | Saved: Z% 

Add clear disclaimer: "Browser-based compression re-renders pages as images. 
For advanced compression (fonts, streams), use desktop tools."

Add AdSense slots. Add related tools.
```

---

### A4. PDF to Image Converter

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build pdf-to-image.html:

Page title: "PDF to JPG/PNG Online — Convert PDF Pages to Images Free"

Tool UI:
- PDF upload drop zone
- Options:
  - Output format: JPG | PNG (radio)
  - Quality: 72 DPI (web) | 150 DPI (print) | 300 DPI (high res) — maps to canvas scale
  - Page selection: All pages | Page range input | Current page only
- "Convert" button

Conversion logic:
- Use pdf.js to render each selected page to canvas
- Export canvas as blob (image/jpeg or image/png)
- If single page: direct download
- If multiple pages: use fflate to zip and download as images.zip

Progress: "Converting page X of Y..."
Preview: Show first 4 converted images as thumbnails with download per-image button

Add SEO content below:
- H2: "PDF to JPG vs PDF to PNG — which to choose?"
- H2: "Common uses: presentations, sharing on WhatsApp, uploading to websites"

Add AdSense slots.
```

---

### A5. Image to PDF Converter

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build image-to-pdf.html:

Page title: "Image to PDF Converter Online Free — JPG/PNG to PDF"

Tool UI:
- Multi-image upload drop zone (accepts jpg, jpeg, png, webp, gif)
- File list with: preview thumbnail, filename, dimensions, reorder handles, delete
- PDF options:
  - Page size: A4 | Letter | Auto (fit image)
  - Orientation: Portrait | Landscape | Auto
  - Margin: None | Small (5mm) | Normal (10mm)
  - Image fit: Fit to page | Fill page | Original size
- "Convert to PDF" button

Conversion logic (pdf-lib):
- Create new PDFDocument
- For each image: embed as appropriate type (embedJpg or embedPng), 
  add page, draw image with selected fit/margin options
- Download as output.pdf

Preview: Show page layout preview (small mockup of how images will be placed)

SEO content: "Scan documents with phone camera → convert to PDF for email"
Add AdSense slots. Add related tools.
```

---

### A6. PDF Page Rotator

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build pdf-rotate.html:

Page title: "Rotate PDF Pages Online Free"

Tool UI:
- PDF upload
- After upload: render all page thumbnails in grid (pdf.js)
- On each thumbnail: rotate left (↺) and rotate right (↻) buttons
- "Select All" checkbox + "Rotate All Left" / "Rotate All Right" buttons
- Rotation state badge on each thumbnail: shows current rotation (0°, 90°, 180°, 270°)
- "Apply & Download" button

Logic: Use pdf-lib's page.setRotation(degrees(N)) for each modified page.

Add AdSense. Add related tools.
```

---

### A7. PDF Metadata Editor

**Copilot Prompt:**
```
Using _template.html and pdf-core.js, build pdf-metadata.html:

Page title: "Edit PDF Metadata Online — Change PDF Title, Author, Properties"

Tool UI:
- PDF upload
- After upload: display current metadata in editable form fields:
  - Title
  - Author  
  - Subject
  - Keywords (comma-separated)
  - Creator
  - Producer (read-only display)
  - Creation Date (read-only display)
  - Modification Date (auto-set to today)
- "Save Metadata" button → download modified PDF

Use pdf-lib to read existing metadata (doc.getTitle() etc.) and set new values.

Also display: file size, page count, PDF version, encryption status (is encrypted: yes/no)

Add AdSense. Add related tools.
```

---

## SECTION B — IMAGE TOOLS (`img-domain.com`)

> All image processing uses Canvas API and browser APIs only. No server needed.

### B1. Image Compressor / Resizer

**Copilot Prompt:**
```
Using _template.html, build image-compressor.html:

Page title: "Compress Image Online Free — Reduce Image Size Without Quality Loss"

Tool UI:
- Multi-image upload drop zone (jpg, png, webp, gif — max 20 files)
- Per-image settings OR global settings toggle:
  - Quality slider: 1–100 (default 80)
  - Max width: input in px (optional, leave blank for no resize)
  - Max height: input in px (optional)
  - Output format: Same as input | JPG | PNG | WebP
- "Compress All" button

Processing logic (Canvas API):
- Draw image on canvas at target dimensions
- Export using canvas.toBlob with selected quality and MIME type
- Track original vs compressed size per image

Results table:
| Filename | Original | Compressed | Saved | Preview | Download |

"Download All" button: uses fflate to zip all compressed images.

Show aggregate stats: "Compressed 8 images, saved 4.2 MB total (67%)"

Privacy banner: "🔒 Images processed locally. Never uploaded."

SEO content: "Compress images for WhatsApp, Instagram, website upload"
Add AdSense slots.
```

---

### B2. Image Format Converter

**Copilot Prompt:**
```
Using _template.html, build image-converter.html:

Page title: "Convert Image Format Online Free — JPG PNG WebP BMP GIF Converter"

Tool UI:
- Multi-image upload (accepts jpg, png, webp, bmp, gif, svg, ico)
- Global output format selector: JPG | PNG | WebP | BMP
- Quality slider (shown only for JPG/WebP output)
- "Convert All" button
- Results: thumbnail + download button per image
- "Download All as ZIP" button

Conversion logic: Canvas API drawImage → toBlob with target MIME type.
For SVG input: draw SVG in Image element → Canvas.
For GIF: extract first frame only (note this in UI).

Add AdSense. SEO content: use cases (WebP for web, PNG for transparency, JPG for photos).
```

---

### B3. Image Cropper

**Copilot Prompt:**
```
Using _template.html, build image-cropper.html:

Page title: "Crop Image Online Free — Crop Photo to Any Size"

Load Cropper.js from CDN:
https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.1/cropper.min.js
https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.1/cropper.min.css

Tool UI:
- Image upload (single file: jpg, png, webp, gif)
- After upload: initialize Cropper.js with the image
- Aspect ratio presets (buttons): Free | 1:1 | 4:3 | 16:9 | 9:16 | 3:2 | 2:3
- Custom ratio inputs: W : H
- Output size display: shows crop dimensions in pixels (live update)
- Crop controls: rotate left/right, flip H/V, zoom +/-
- "Download Cropped Image" button
- Output format: Same | JPG | PNG | WebP

Integration: Cropper.js getCroppedCanvas() → toBlob() → download.

Add AdSense. Add related tools.
```

---

### B4. Background Remover

**Copilot Prompt:**
```
Using _template.html, build bg-remover.html:

Page title: "Remove Image Background Online Free"

Implementation approach: Use the browser's built-in ML API where available,
with a manual selection fallback.

Primary method — CSS Magic Wand (manual, no ML):
- Upload image, display on canvas
- "Click to select background color" mode: user clicks background area
- Flood-fill algorithm removes similar colors (adjustable tolerance slider: 0-100)
- "Add to selection" / "Remove from selection" brush tool
- Result shown with transparent checkered background
- Download as PNG (preserves transparency)

Secondary method — AI via API (optional, disabled by default):
- Add toggle "Use AI (beta)" which calls remove.bg API
- Input field for user's own remove.bg API key (stored in localStorage)
- Note: "Get free API key at remove.bg — 50 free images/month"

Fallback always available: the flood-fill manual method.

Show before/after slider comparison of result.
Add AdSense. Add related tools.
```

---

### B5. Color Palette Generator

**Copilot Prompt:**
```
Using _template.html, build color-palette.html:

Page title: "Color Palette Generator — Extract Colors from Image Online"

Two modes (tabs):

MODE 1 — Extract from Image:
- Image upload or paste URL
- Draw image on canvas, sample pixels using k-means clustering 
  (implement simple k-means in JS, k=5 by default, adjustable 2-10)
- Display extracted palette: color swatches with HEX, RGB, HSL values
- "Copy HEX" button per color
- "Export Palette as CSS variables" button
- "Export as JSON" button

MODE 2 — Generate Palette:
- Color wheel / hue input
- Harmony type: Complementary | Analogous | Triadic | Tetradic | Monochromatic | Split-Complementary
- Generates 5 colors mathematically
- Same display and export options

Extras:
- "Lock" individual colors when regenerating
- WCAG contrast checker: drag two colors, shows pass/fail for AA and AAA

Add AdSense. SEO: "color palette for web design, brand colors, UI design"
```

---

### B6. Image to Base64 Converter

**Copilot Prompt:**
```
Using _template.html, build image-base64.html:

Page title: "Image to Base64 Converter Online — Encode/Decode Image Base64"

Two modes:

MODE 1 — Image → Base64:
- Upload image (or paste URL)
- Output: base64 string in textarea (auto-selected for easy copy)
- Copy button
- Show: CSS data URI format: url("data:image/png;base64,...")
- Show: HTML img src format: <img src="data:image/png;base64,...">
- File size info: original vs base64 size (base64 is ~33% larger)

MODE 2 — Base64 → Image:
- Textarea input for base64 string
- Auto-detect format from data URI prefix or assume JPG
- Preview decoded image
- Download as file

Add AdSense. Related dev tools sidebar.
```

---

## SECTION C — DEVELOPER TOOLS (`dev-domain.com`)

> These target developers — expect tech-savvy users, good for dev tool AdSense CPM.

### C1. JSON Formatter & Validator

**Copilot Prompt:**
```
Using _template.html, build json-formatter.html:

Page title: "JSON Formatter & Validator Online — Pretty Print & Minify JSON"

Tool UI (two-column code editor layout):
Left panel — Input:
- Large textarea (monospace font, minimum 400px tall)
- Toolbar: Clear | Paste from clipboard | Load from URL (fetch + CORS proxy via allorigins.win)
- Character/line count

Right panel — Output:
- Formatted JSON display (syntax highlighted using a hand-rolled CSS + JS highlighter — 
  no library needed, just wrap keys, strings, numbers, booleans in <span> with classes)
- Toolbar: Copy | Download as .json | Minify toggle

Features:
- Live validation as user types (debounced 300ms)
- Error display: red border + "Line X: Unexpected token Y" message
- Format button: pretty-print with 2-space indent
- Minify button: compact to single line
- Tree view toggle: collapsible JSON tree (recursive JS + DOM, no library)
- JSON path finder: click any value in tree → show its JSON path
- Size stats: keys count, depth, raw size, minified size

Keyboard shortcuts: Ctrl+Enter to format, Ctrl+M to minify, Ctrl+K to copy.

Add AdSense. Add related tools: YAML↔JSON, JSON Schema Validator, Base64, Regex.
```

---

### C2. YAML ↔ JSON Converter

**Copilot Prompt:**
```
Using _template.html, build yaml-json.html:

Load js-yaml from CDN:
https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js

Page title: "YAML to JSON Converter Online — JSON to YAML Free"

Tool UI — side by side:
- Left: YAML editor textarea with syntax hints
- Right: JSON output (formatted, syntax highlighted)
- Direction toggle button (swap left/right content for JSON→YAML)
- Convert button + auto-convert toggle (debounced)
- Error messages shown below respective panel
- Copy buttons for both panels
- Download buttons for both panels

Add AdSense. Related: JSON Formatter, Base64, Regex Tester.
```

---

### C3. HTML Formatter / Minifier

**Copilot Prompt:**
```
Using _template.html, build html-formatter.html:

Load js-beautify from CDN:
https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.1/beautify-html.min.js
https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.1/beautify-css.min.js
https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.1/beautify.min.js

Page title: "HTML/CSS/JS Formatter & Minifier Online Free"

Tabs: HTML | CSS | JavaScript

For each tab:
- Input textarea (large, monospace)
- Options panel:
  - Indent size: 2 / 4 / Tab
  - Max line length (for JS/CSS wrap)
- Buttons: Format (beautify) | Minify
- Output textarea (read-only)
- Stats: original size | formatted size | minified size
- Copy and Download buttons

Minification logic:
- HTML: strip comments, collapse whitespace between tags
- CSS: strip comments, collapse whitespace, use js-beautify minify options
- JS: basic minification using js-beautify with compress options

Add AdSense. Related tools: JSON Formatter, Regex, Base64.
```

---

### C4. CSS to Tailwind Converter (Lookup Tool)

**Copilot Prompt:**
```
Using _template.html, build css-tailwind.html:

Page title: "CSS to Tailwind Class Finder — CSS Property Lookup Tool"

Tool: CSS property → Tailwind class lookup
This is a reference lookup tool, not a full converter (which would require ML).

UI:
- Search box: type a CSS property or value (e.g. "font-size 16px", "flex", "margin-top")
- Live search results showing: CSS equivalent | Tailwind class | Example usage
- Searchable, filterable table of ALL common Tailwind classes organized by category:
  Layout | Flexbox | Grid | Spacing | Typography | Colors | Background | Border | Effects

Data: Hardcode a comprehensive JSON mapping of ~300 most common Tailwind classes.
Each entry: { tailwind: "p-4", css: "padding: 1rem", category: "spacing", description: "..." }

Also add:
- "px to rem" quick reference table
- Tailwind config reference: default breakpoints, colors, spacing scale
- "What's new in Tailwind v4" static summary

Add AdSense. Related: HTML Formatter, CSS Minifier.
```

---

### C5. Regex Tester

**Copilot Prompt:**
```
Using _template.html, build regex-tester.html:

Page title: "Regex Tester Online — Test Regular Expressions with Explanation"

Tool UI (three sections):

SECTION 1 — Pattern Input:
- Regex input field (monospace, large)
- Flags checkboxes: g (global) | i (case insensitive) | m (multiline) | s (dotall) | u (unicode)
- Quick insert buttons: \d | \w | \s | ^ | $ | .* | .+ | \b (inserts at cursor position)
- Real-time validation: red border if regex syntax is invalid, show error

SECTION 2 — Test String:
- Large textarea
- Matches highlighted inline (use contenteditable div with dynamic span injection)
- Match count badge: "7 matches"
- Named groups: listed below if used

SECTION 3 — Results:
- Match list: shows each match with index position, full match, capture groups
- Table: Match # | Index | Length | Match | Groups
- Replace mode: input field for replacement string, preview replaceAll result

SECTION 4 — Regex Explanation (bonus):
- Static lookup: explain common tokens (\d, \w, etc.)
- Show a parse tree breakdown of the user's regex (split by | and parentheses visually)

Common patterns library (collapsible):
- Email, URL, IP address, date, phone number (India), Aadhaar, PAN, IFSC, UPI ID,
  HTML tag, hex color, credit card number (masked), password strength

Keyboard shortcuts: Ctrl+Enter to run.

Add AdSense. Related: JSON Formatter, Base64, HTML Formatter.
```

---

### C6. Base64 Encoder / Decoder

**Copilot Prompt:**
```
Using _template.html, build base64.html:

Page title: "Base64 Encoder Decoder Online Free — Text & File"

Modes (tabs):

TAB 1 — Text:
- Input textarea, Encode button, Decode button
- Output textarea with copy button
- Auto-detect mode toggle (detect if input is base64 and choose operation)
- URL-safe base64 option (replace + with - and / with _)
- Show: character count in | character count out | compression ratio

TAB 2 — File:
- File upload (any file type, max 10MB)
- Encode: show base64 string + data URI, copy button, download .txt
- Decode: paste base64 → download original file
- Show original file size vs base64 size

TAB 3 — Image (shortcut for common use case):
- Same as image-base64.html but embedded here as a tab for convenience
- Link to full image-base64.html tool for "more options"

Add AdSense. Related: JSON Formatter, Hash Generator, URL Encoder.
```

---

### C7. Hash Generator

**Copilot Prompt:**
```
Using _template.html, build hash-generator.html:

Page title: "MD5 SHA1 SHA256 Hash Generator Online — Free Hash Calculator"

Use the browser's built-in SubtleCrypto API (window.crypto.subtle).
Note: MD5 is NOT in SubtleCrypto — implement MD5 in pure JS (small algorithm, ~50 lines).

Tool UI:

TAB 1 — Text Hash:
- Input textarea
- Encoding selector: UTF-8 | UTF-16
- Output: table showing all hashes simultaneously:
  | Algorithm | Hash Value | Copy |
  | MD5       | ...        | 📋   |
  | SHA-1     | ...        | 📋   |
  | SHA-256   | ...        | 📋   |
  | SHA-384   | ...        | 📋   |
  | SHA-512   | ...        | 📋   |
- "Compare Hash" input: paste expected hash, shows ✅ Match or ❌ No Match

TAB 2 — File Hash:
- File upload (any type, no size limit — processed in chunks using FileReader)
- Show progress bar for large files
- Same output table as above
- Useful for: verifying downloaded file integrity

TAB 3 — HMAC:
- Text input + Secret key input
- Algorithm selector: HMAC-SHA256 | HMAC-SHA512
- Output: HMAC value + copy button

Add AdSense. SEO: "check file integrity, verify download, password hashing"
Related: Base64, Password Generator.
```

---

### C8. URL Encoder / Decoder + Parser

**Copilot Prompt:**
```
Using _template.html, build url-tools.html:

Page title: "URL Encoder Decoder Online — Parse & Build URLs Free"

TAB 1 — Encode / Decode:
- Input textarea, two buttons: Encode (encodeURIComponent) | Decode (decodeURIComponent)
- Output with copy button
- Option: Full URL encode vs Component encode
- Show diff: highlight which characters changed

TAB 2 — URL Parser:
- Paste any URL
- Break it apart into visual components:
  Protocol | Username | Password | Hostname | Port | Path | Query String | Fragment
- Query string shown as key-value table (editable)
- "Rebuild URL" button reconstructs URL from edited components

TAB 3 — URL Builder:
- Form: Protocol dropdown, Host input, Path input, 
  Dynamic query params (add/remove key-value rows)
- Output: built URL + copy button
- UTM builder shortcut: pre-fill utm_source, utm_medium, utm_campaign fields

Add AdSense. Related: Base64, JSON Formatter.
```

---

### C9. Diff Checker

**Copilot Prompt:**
```
Using _template.html, build diff-checker.html:

Load diff library from CDN:
https://cdnjs.cloudflare.com/ajax/libs/diff/5.2.0/diff.min.js

Page title: "Text Diff Checker Online — Compare Two Texts Side by Side"

Tool UI:
- Two textareas side by side: "Original Text" | "Modified Text"
- Diff mode selector: Word | Character | Line
- "Compare" button + auto-compare toggle (debounced 500ms)

Results (below or inline, user toggle):
- Side-by-side view: both texts shown with:
  - Red background + strikethrough for deletions
  - Green background for additions
  - Line numbers
- Unified view: single output like git diff
- Stats bar: X lines added | Y lines removed | Z unchanged | similarity %

Also add:
- "Swap" button (swap left/right)
- "Clear" both button
- Copy diff as text button (unified format)
- Sample text button (load demo texts for trying tool)

SEO content: "Compare code versions, document revisions, find text changes"
Add AdSense. Related: JSON Formatter, HTML Formatter.
```

---

### C10. Cron Expression Explainer

**Copilot Prompt:**
```
Using _template.html, build cron-explainer.html:

Page title: "Cron Expression Generator & Explainer Online"

Tool UI:
- Large input: cron expression (e.g. "0 9 * * 1-5")
- Support both 5-field (standard) and 6-field (with seconds) cron
- Real-time explanation in plain English below:
  "Runs at 9:00 AM, Monday through Friday"
- Next 10 run times listed as a table (calculate in JS using date math)
- Validation: highlight invalid fields in red, show error per field

Visual builder (alternative to typing):
- 5 dropdowns/inputs, one per cron field: Minute | Hour | Day | Month | Weekday
- Each has: specific value | range | step | */any | presets
- Building in the visual editor updates the cron string live

Preset library (buttons):
"Every minute", "Every hour", "Daily at midnight", "Every weekday at 9 AM", 
"Weekly on Sunday", "Monthly on 1st", "Every 15 minutes", "Twice daily"

Also show: cron expression for popular tools: Linux crontab, AWS EventBridge, 
GitHub Actions schedule, Kubernetes CronJob

Add AdSense. Related: Regex Tester, Unix Timestamp.
```

---

### C11. Unix Timestamp Converter

**Copilot Prompt:**
```
Using _template.html, build unix-timestamp.html:

Page title: "Unix Timestamp Converter Online — Epoch Time to Date"

Tool UI:

SECTION 1 — Current Time:
- Live display updating every second: Current Unix Timestamp (seconds + milliseconds)
- Current date/time in multiple formats: ISO 8601, UTC, Local, RFC 2822
- "Copy current timestamp" button

SECTION 2 — Convert Timestamp → Date:
- Input: Unix timestamp (seconds or milliseconds — auto-detect based on length)
- Output: formatted date in multiple timezones
- Timezone selector (use Intl.supportedValuesOf('timeZone') for list)
- Show: relative time ("3 days ago", "in 2 hours") using simple JS

SECTION 3 — Convert Date → Timestamp:
- Date + time inputs
- Timezone selector  
- Output: Unix timestamp in seconds + milliseconds
- "Use current date/time" button

SECTION 4 — Timestamp Calculator:
- Add/subtract duration from timestamp: N seconds/minutes/hours/days/weeks/months/years
- Output: resulting timestamp + human date

Add AdSense. Related: Cron Explainer, Regex Tester.
```

---

## SECTION D — TEXT TOOLS (`text-domain.com`)

### D1. Text Case Converter (Standalone Full Tool)

**Copilot Prompt:**
```
Using _template.html, build text-case.html:

Page title: "Text Case Converter Online — UPPER, lower, Title, camelCase, snake_case"

Tool UI:
- Large textarea input
- Case conversion buttons (each converts live):
  UPPERCASE | lowercase | Title Case | Sentence case | 
  camelCase | PascalCase | snake_case | kebab-case | 
  CONSTANT_CASE | dot.case | Train-Case | Alternating CaSe |
  Reverse text | Mirror text | ROT13
- Each button shows example below it: "hello world → HELLO WORLD"
- Output shown in textarea below with copy button
- History: last 5 conversions (sessionStorage)

Add word/char stats below output.
Add AdSense. Related: Word Counter, Lorem Ipsum Generator.
```

---

### D2. Lorem Ipsum Generator

**Copilot Prompt:**
```
Using _template.html, build lorem-ipsum.html:

Page title: "Lorem Ipsum Generator Online — Generate Placeholder Text Free"

Tool UI:
- Type selector: Words | Sentences | Paragraphs
- Count input: 1-100
- Starting text toggle: "Start with 'Lorem ipsum dolor sit amet...'"
- Include HTML paragraph tags toggle
- Generate button (also auto-generates on page load)
- Output textarea + Copy button + Regenerate button (uses different random seed)

Extras (tabs):
- Standard Lorem Ipsum
- Lorem Ipsum Variations: Cicero original Latin, "Lorem Ipsum" with random words shuffled
- Custom Lorem: user pastes their own word list → generates pseudo-lorem from it
- HTML Lorem: generates with <p>, <h1>, <ul>, <strong> tags for realistic HTML placeholder

Add AdSense. Related: Word Counter, Text Case Converter.
```

---

### D3. Markdown to HTML Converter

**Copilot Prompt:**
```
Using _template.html, build markdown-html.html:

Load marked.js from CDN:
https://cdnjs.cloudflare.com/ajax/libs/marked/9.1.6/marked.min.js

Page title: "Markdown to HTML Converter Online Free — Live Preview"

Tool UI (three-panel layout):
- Left panel: Markdown editor textarea (monospace, with line numbers)
  - Toolbar: Bold | Italic | Heading | Link | Image | Code | Table | List
  - Each button wraps selection in appropriate markdown syntax
- Middle panel: Live HTML preview (styled, updates on change, debounced 200ms)
- Right panel: HTML source output (syntax highlighted) + Copy button

Features:
- GFM (GitHub Flavored Markdown) support via marked options
- Toggle: show/hide HTML source panel
- Fullscreen mode for preview
- Dark/light preview theme toggle
- "Copy HTML" and "Download .html" buttons
- Word count for markdown input

Add AdSense. Related: HTML Formatter, Text Case Converter.
```

---

### D4. Text Repeater

**Copilot Prompt:**
```
Using _template.html, build text-repeater.html:

Page title: "Text Repeater Online — Repeat Text N Times"

Simple but surprisingly high traffic tool.

Tool UI:
- Input text area
- Repeat count: number input (1-10000)
- Separator: None | Newline | Comma | Space | Custom (text input)
- Prefix per repetition: optional text prepended
- Suffix per repetition: optional text appended
- Number each repetition: toggle (adds 1. 2. 3. prefix)
- "Generate" button + live preview for small counts
- Output textarea + Copy + Download as .txt

Also add:
- "Generate numbered list": 1 to N of custom text
- "Repeat pattern": ABAB or AABB type pattern generators for testing

High traffic because: developers testing forms, social media posts, content testing.

Add AdSense.
```

---

## SECTION E — MATH & SCIENCE (`math-domain.com`)

### E1. Scientific Calculator

**Copilot Prompt:**
```
Using _template.html, build scientific-calculator.html:

Page title: "Scientific Calculator Online — Advanced Math Calculator Free"

Build a full scientific calculator UI (no library) with:
- Display: input expression + result (like Casio fx layout)
- Basic: 0-9, +, -, ×, ÷, =, C, CE, ±, %
- Scientific: sin, cos, tan, asin, acos, atan (with DEG/RAD toggle)
- Powers: x², x³, xⁿ, √, ∛, ⁿ√
- Logarithms: log (base 10), ln (natural), log₂
- Constants: π, e, φ (golden ratio)
- Memory: M+, M-, MR, MC
- Factorial (n!), combinations (nCr), permutations (nPr)
- Modulo
- Parentheses support
- History: last 20 calculations shown in scrollable list (click to restore)

Expression evaluation: use Function() or a safe shunting-yard algorithm 
(implement shunting-yard — do NOT use eval() for security)

Keyboard support: all number keys and operators work.

Second mode (toggle): Programmer calculator
- Shows result in DEC | HEX | OCT | BIN simultaneously
- Bitwise ops: AND, OR, XOR, NOT, <<, >>

Add AdSense. Related: Percentage Calculator, Unit Converter.
```

---

### E2. Matrix Calculator

**Copilot Prompt:**
```
Using _template.html, build matrix-calculator.html:

Page title: "Matrix Calculator Online — Add, Multiply, Inverse, Determinant"

Tool UI:
- Matrix A: grid input (rows × cols selectors, 1-6 each), auto-rendered input cells
- Matrix B: same
- Operations (buttons):
  Matrix A only: Determinant | Inverse | Transpose | Rank | Row Echelon Form | 
                 Eigenvalues (2×2 and 3×3 only) | Trace
  A and B together: Add (A+B) | Subtract (A-B) | Multiply (A×B) | 
                    Scalar multiply (A × k)

Result: show step-by-step working for determinant and inverse (collapsible)

All math implemented in vanilla JS (no library). Include:
- Gaussian elimination for inverse and row echelon
- Cofactor expansion for determinant up to 4×4
- For larger: LU decomposition

Display matrix as formatted table with brackets.
Input validation: highlight incompatible dimensions before operation.

Add AdSense. Related: Scientific Calculator, Percentage Calculator.
```

---

### E3. Percentage & Statistics Calculator

**Copilot Prompt:**
```
Using _template.html, build statistics.html:

Page title: "Statistics Calculator Online — Mean, Median, Mode, Standard Deviation"

TAB 1 — Descriptive Statistics:
- Data input: textarea (paste comma or newline separated numbers)
- Calculate button (or auto on paste)
- Output table:
  Count | Sum | Min | Max | Range
  Mean | Median | Mode(s) | Geometric Mean | Harmonic Mean
  Variance (pop & sample) | Std Dev (pop & sample) | 
  Coefficient of Variation | Skewness | Kurtosis
  Q1 | Q2 (median) | Q3 | IQR | Outliers (1.5×IQR method)
- Simple ASCII bar chart / histogram of distribution (canvas)

TAB 2 — Probability:
- Normal distribution: given mean, SD → probability in range
- Binomial: n, p, k → P(X=k), P(X≤k)
- Poisson: λ, k → probability
- Show formula used

TAB 3 — Regression (simple linear):
- Input: X,Y pairs (two column textarea)
- Output: slope, intercept, R², regression equation
- Scatter plot on canvas with regression line

Add AdSense. Related: Scientific Calculator, Matrix Calculator.
```

---

## SECTION F — SEO & WEBMASTER TOOLS (`seo-domain.com`)

### F1. Meta Tag Generator

**Copilot Prompt:**
```
Using _template.html, build meta-tag-generator.html:

Page title: "Meta Tag Generator Online — SEO Meta Tags, Open Graph, Twitter Cards"

Tool: Form → auto-generates all meta tags

Form fields:
- Page Title (with character counter, warn at 60, error at 70)
- Meta Description (warn at 150, error at 160)
- Keywords (comma-separated, note they're largely ignored by Google)
- Author | Robots (index/follow dropdowns) | Canonical URL | Language
- Open Graph: og:title | og:description | og:image URL | og:type | og:url
- Twitter Card: card type | site @handle | creator @handle
- Viewport (pre-filled) | Charset (pre-filled)
- Schema type: WebPage | Article | Product | LocalBusiness

Output:
- Code block showing all generated <meta> and <link> tags
- Copy All button
- Live preview: shows how page would appear in Google search results (SERP snippet mockup)
- Shows how it looks in Facebook/Twitter share (OG preview mockup)

Validation warnings highlighted in yellow.

Add AdSense. Related: Robots.txt Generator, Sitemap Generator.
```

---

### F2. Robots.txt Generator

**Copilot Prompt:**
```
Using _template.html, build robots-txt-generator.html:

Page title: "Robots.txt Generator Online Free — Create robots.txt File"

Tool UI:
- Add rules form:
  - User-agent: text input (or dropdown: * | Googlebot | Bingbot | GPTBot | etc.)
  - Allow paths: dynamic list (add/remove)
  - Disallow paths: dynamic list
  - Crawl delay: optional number
- Sitemap URL input (add multiple)
- "Add Another User-Agent Block" button

Output:
- Generated robots.txt content (live update)
- Copy button
- Download as robots.txt button

Reference section below:
- Common paths to disallow table: /admin/, /wp-admin/, /private/, etc.
- Explanation of each directive
- "What bots should I block?" — list of known AI scrapers (GPTBot, CCBot, etc.) 
  with toggle to add all to disallow

Add AdSense. Related: Meta Tag Generator, Sitemap Generator.
```

---

### F3. Sitemap XML Generator

**Copilot Prompt:**
```
Using _template.html, build sitemap-generator.html:

Page title: "XML Sitemap Generator Online Free — Create sitemap.xml"

Tool UI:
- Base URL input (e.g. https://yourdomain.com)
- Add URLs: dynamic table with columns:
  URL path | Last Modified (date picker) | Change Frequency (dropdown) | Priority (0.1-1.0)
- "Add Row" button | "Remove Row" button | drag to reorder
- Bulk import: paste list of URLs (one per line) → auto-parse into table
- Max URLs warning at 50,000 (Google's limit per sitemap)

Output:
- Generated XML (live update)
- Copy button
- Download as sitemap.xml button
- Validate button: checks basic XML well-formedness

Also generate: 
- Sitemap index file if multiple sitemaps needed
- HTML sitemap (plain text linked list)

Add AdSense. Related: Meta Tag Generator, Robots.txt Generator.
```

---

### F4. Open Graph Preview Tool

**Copilot Prompt:**
```
Using _template.html, build og-preview.html:

Page title: "Open Graph Preview Tool — See How Links Look on Social Media"

Tool:
- URL input
- "Fetch OG Tags" button → use allorigins.win CORS proxy to fetch HTML, 
  then parse og: meta tags from response
- Parse: og:title, og:description, og:image, og:type, twitter:card, etc.

Display previews:
1. Facebook/LinkedIn style card (large image + title + description + domain)
2. Twitter/X summary card
3. Twitter/X summary with large image card
4. WhatsApp link preview style
5. Discord embed style
6. Google search snippet (title + description)

Each preview is a styled mockup div (not iframe) that looks like the real platform UI.

"Edit manually" toggle: allows editing fetched values to test hypothetical changes.

Add AdSense. Related: Meta Tag Generator.
```

---

## SECTION G — NETWORK & MISC TOOLS

### G1. IP Address Lookup

**Copilot Prompt:**
```
Using _template.html, build ip-lookup.html:

Page title: "IP Address Lookup — Find Location, ISP, Timezone of Any IP"

Tool:
- Auto-detect user's IP using: https://api.ipify.org?format=json (free, no key)
- IP info from: https://ipapi.co/{IP}/json/ (free, 1000 req/day — cache in sessionStorage)

Display for user's own IP:
- IP address (v4 and v6 if available)
- City | Region | Country | Postal Code
- Latitude / Longitude
- ISP / Organization / ASN
- Timezone + current time in that timezone
- Currency of country
- Flag emoji + country name
- Map link (Google Maps)
- Is VPN/Proxy: show if detected

Lookup other IPs:
- Input field for any IP or domain
- "Lookup" button → fetches info for that IP
- Resolve domain to IP first using: https://dns.google/resolve?name={domain}&type=A

Add AdSense. SEO: "what is my IP, find IP location, IP geolocation"
```

---

### G2. QR Code Generator

**Copilot Prompt:**
```
Using _template.html, build qr-generator.html:

Load QRCode.js from CDN:
https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js

Page title: "QR Code Generator Online Free — Create Custom QR Codes"

Content type tabs:
- URL | Plain Text | Email | Phone | SMS | WiFi | vCard | WhatsApp | UPI Payment (India)

For each type, show relevant form fields:
- URL: just URL input
- WiFi: SSID, password, security type (WPA/WEP/none), hidden toggle
- vCard: name, phone, email, company, website, address
- UPI: UPI ID, payee name, amount (optional), note (optional) — generates UPI deep link QR

QR options:
- Size: 128px to 1024px (slider)
- Error correction: L | M | Q | H
- Foreground color picker
- Background color picker
- Logo overlay: upload small image to center in QR (canvas API)

Output:
- Live preview of QR (updates on change)
- Download as PNG button
- Download as SVG button

QR Scanner (bonus tab):
- Use device camera (getUserMedia) to scan a QR code
- Decode using: https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js
- Show decoded content + clickable link if URL

Add AdSense. UPI QR is especially relevant for India audience.
```

---

### G3. Stopwatch & Timer Suite

**Copilot Prompt:**
```
Using _template.html, build timer-suite.html:

Page title: "Online Stopwatch, Timer & Countdown — Free Tools"

Three tools in tabs:

TAB 1 — Stopwatch:
- Large display: HH:MM:SS.ms
- Buttons: Start | Stop | Reset | Lap
- Lap list table: Lap # | Lap Time | Total Time | +/- vs previous lap
- Keyboard: Space = start/stop, L = lap, R = reset

TAB 2 — Countdown Timer:
- Input: Hours, Minutes, Seconds
- Presets: 1 min | 5 min | 10 min | 25 min (Pomodoro) | 30 min | 1 hr
- Large countdown display
- Progress ring (SVG circle animation)
- Sound alert at zero: browser beep via AudioContext (no file needed)
- Option: loop timer

TAB 3 — World Clock:
- Show current time in: IST, UTC, EST, PST, GMT, Dubai, Singapore, London, Tokyo
- Add custom timezone from dropdown
- Live updating every second
- Date shown for next-day timezones

Design: make this page visually striking — use large monospace font, dark theme.

Add AdSense. Related: Unix Timestamp Converter.
```

---

## DEPLOYMENT EXTENSIONS

### New entries for DNS Setup
```
# Additional CNAME records for new subdomains:
pdf     → username-pdf.pages.dev
img     → username-img.pages.dev
dev     → username-dev.pages.dev
text    → username-text.pages.dev
math    → username-math.pages.dev
seo     → username-seo.pages.dev
```

### New GitHub Actions workflow template
```yaml
# Works for all 6 new sites — change projectName per repo
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: pdf-site   # ← change this per repo
          directory: .
```

---

## UPDATED MASTER TOOL COUNT

| Domain | Tools | Est. Monthly Visitors |
|---|---|---|
| calc.yourdomain.com | 3 | 40K–80K |
| tools.yourdomain.com | 5 | 30K–60K |
| compare.yourdomain.com | 5 pages | 20K–50K |
| specs.yourdomain.com | 2 | 15K–40K |
| deals.yourdomain.com | 1 | 10K–30K |
| **pdf-domain.com** | **7** | **80K–200K** |
| **img-domain.com** | **6** | **60K–150K** |
| **dev-domain.com** | **11** | **100K–250K** |
| **text-domain.com** | **4** | **40K–100K** |
| **math-domain.com** | **3** | **30K–80K** |
| **seo-domain.com** | **4** | **25K–60K** |
| **misc tools** | **3** | **30K–80K** |
| github.io | 4 | 15K–30K |
| **TOTAL** | **~58 tools** | **~500K–1.2M/mo** |

---

## QUICK BUILD ORDER (Highest ROI first)

1. `pdf-merger.html` — PDF Merge is the #1 searched PDF tool globally
2. `json-formatter.html` — Massive dev audience, high CPM ads
3. `qr-generator.html` — Universal demand, UPI angle for India
4. `regex-tester.html` — Sticky tool, devs bookmark it
5. `image-compressor.html` — WhatsApp culture drives huge India traffic
6. `scientific-calculator.html` — Students = huge volume
7. `diff-checker.html` — Developers use daily
8. `unix-timestamp.html` — Devs Google this constantly
9. `og-preview.html` — Marketers, bloggers, strong SEO
10. `ip-lookup.html` — "What is my IP" is one of the highest-volume tech queries globally
