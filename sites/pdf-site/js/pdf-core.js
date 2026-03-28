/**
 * pdf-core.js — Shared PDF Utilities Module
 *
 * Provides:
 * - Dynamic CDN loader for pdf-lib and PDF.js
 * - File helpers (read, download, format)
 * - PDF page rendering to canvas
 * - Drag-and-drop zone setup
 */

// CDN URLs (pinned versions)
const CDN = {
  pdfLib: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
  pdfJs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfJsWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  fflate: 'https://cdnjs.cloudflare.com/ajax/libs/fflate/0.8.2/fflate.min.js'
};

// Track loaded libraries
const _loaded = {};

/**
 * Load a script from CDN. Returns a promise that resolves when loaded.
 * @param {string} url - CDN URL
 * @param {string} key - Unique key to prevent double-loading
 * @returns {Promise<void>}
 */
function loadScript(url, key) {
  if (_loaded[key]) return _loaded[key];
  _loaded[key] = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Failed to load: ${url}`));
    document.head.appendChild(script);
  });
  return _loaded[key];
}

/**
 * Load pdf-lib library.
 * After loading, window.PDFLib is available.
 * @returns {Promise<typeof PDFLib>}
 */
export async function loadPdfLib() {
  await loadScript(CDN.pdfLib, 'pdfLib');
  return window.PDFLib;
}

/**
 * Load PDF.js library.
 * After loading, window.pdfjsLib is available.
 * @returns {Promise<typeof pdfjsLib>}
 */
export async function loadPdfJs() {
  await loadScript(CDN.pdfJs, 'pdfJs');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN.pdfJsWorker;
  return window.pdfjsLib;
}

/**
 * Load fflate library for zip creation.
 * @returns {Promise<typeof fflate>}
 */
export async function loadFflate() {
  await loadScript(CDN.fflate, 'fflate');
  return window.fflate;
}

/**
 * Read a File object as ArrayBuffer.
 * @param {File} file
 * @returns {Promise<ArrayBuffer>}
 */
export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Download a Blob as a file.
 * @param {Blob} blob
 * @param {string} filename
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Download raw bytes as a file.
 * @param {Uint8Array} bytes
 * @param {string} filename
 * @param {string} [mimeType='application/pdf']
 */
export function downloadBytes(bytes, filename, mimeType = 'application/pdf') {
  const blob = new Blob([bytes], { type: mimeType });
  downloadBlob(blob, filename);
}

/**
 * Format file size in human-readable form.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = (bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1);
  return `${size} ${units[i]}`;
}

/**
 * Render a PDF page to a canvas element using PDF.js.
 * @param {Object} pdfJsDoc - PDF.js document proxy
 * @param {number} pageNum - 1-based page number
 * @param {HTMLCanvasElement} canvas
 * @param {number} [scale=1] - Render scale
 * @returns {Promise<void>}
 */
export async function renderPdfPageToCanvas(pdfJsDoc, pageNum, canvas, scale = 1) {
  const page = await pdfJsDoc.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const dpr = window.devicePixelRatio || 1;

  canvas.width = viewport.width * dpr;
  canvas.height = viewport.height * dpr;
  canvas.style.width = viewport.width + 'px';
  canvas.style.height = viewport.height + 'px';

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  await page.render({
    canvasContext: ctx,
    viewport: viewport
  }).promise;
}

/**
 * Set up a drop zone element for file drag-and-drop.
 * @param {HTMLElement} el - The drop zone element
 * @param {Function} onFilesDropped - Callback(files: FileList)
 * @param {string} [accept] - Comma-separated mime types (e.g., 'application/pdf')
 */
export function setupDropZone(el, onFilesDropped, accept) {
  // Find or create hidden file input
  let input = el.querySelector('input[type="file"]');
  if (!input) {
    input = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    if (accept) input.accept = accept;
    el.appendChild(input);
  }

  // Click to open file picker
  el.addEventListener('click', (e) => {
    if (e.target === input) return;
    input.click();
  });

  input.addEventListener('change', () => {
    if (input.files.length > 0) {
      onFilesDropped(input.files);
    }
  });

  // Drag events
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('dragover');
  });

  el.addEventListener('dragleave', (e) => {
    e.preventDefault();
    el.classList.remove('dragover');
  });

  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      onFilesDropped(e.dataTransfer.files);
    }
  });
}

/**
 * Get page count from a PDF file using pdf-lib.
 * @param {ArrayBuffer} arrayBuffer
 * @returns {Promise<number>}
 */
export async function getPageCount(arrayBuffer) {
  const PDFLib = await loadPdfLib();
  const doc = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  return doc.getPageCount();
}

/**
 * Generate a thumbnail for the first page of a PDF.
 * Returns a data URL.
 * @param {ArrayBuffer} arrayBuffer
 * @param {number} [maxWidth=150]
 * @returns {Promise<string>} data URL
 */
export async function generateThumbnail(arrayBuffer, maxWidth = 150) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const page = await pdf.getPage(1);

  const unscaledViewport = page.getViewport({ scale: 1 });
  const scale = maxWidth / unscaledViewport.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  await page.render({
    canvasContext: canvas.getContext('2d'),
    viewport
  }).promise;

  return canvas.toDataURL('image/jpeg', 0.7);
}
