// page-scanner.js -- Discovers all index.html pages in the sites/ directory.
//
// Exports:
//   getAllPages()     - All index.html paths (landing + tool pages)
//   getToolPages()    - Only tool pages (inside subdirectories, not site root index.html)
//   getLandingPages() - Only site hub/landing pages
//   getSiteDirs()     - All site directory names

import { globSync } from 'glob';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SITES_DIR = path.join(ROOT, 'sites');

// Get all index.html files under sites/, excluding _shared/ copies.
// Returns array of { filePath, siteName, toolName, isLanding, relativePath }
export function getAllPages() {
  const pattern = path.join(SITES_DIR, '**/index.html');
  const files = globSync(pattern, { ignore: ['**/_shared/**'] });

  return files.map(filePath => {
    const rel = path.relative(SITES_DIR, filePath);
    const parts = rel.split(path.sep);
    const siteName = parts[0];
    const isLanding = parts.length === 2; // e.g. "tools-site/index.html"
    const toolName = isLanding ? null : parts.slice(1, -1).join('/');

    return {
      filePath,
      siteName,
      toolName,
      isLanding,
      relativePath: rel,
    };
  }).sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

// Get only tool pages (not site root landing pages).
export function getToolPages() {
  return getAllPages().filter(p => !p.isLanding);
}

// Get only landing/hub pages.
export function getLandingPages() {
  return getAllPages().filter(p => p.isLanding);
}

// Get all site directory names.
export function getSiteDirs() {
  const dirs = globSync(path.join(SITES_DIR, '*/'), { ignore: [] });
  return dirs.map(d => path.basename(d)).sort();
}

export { ROOT, SITES_DIR };
