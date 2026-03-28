#!/usr/bin/env node

// run-a3.js -- Runs all A3 SEO Validation tests with a clean summary.
// Usage: node tests/run-a3.js

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TEST_FILE = path.join(__dirname, 'structural', 'a3-seo.test.js');

const sections = [
  { id: 'A3\\.1',  name: 'A3.1 Sitemap.xml Validation' },
  { id: 'A3\\.2',  name: 'A3.2 Robots.txt Validation' },
  { id: 'A3\\.3a', name: 'A3.3a Canonical in Sitemap' },
  { id: 'A3\\.3b', name: 'A3.3b No Duplicate Canonicals' },
  { id: 'A3\\.3c', name: 'A3.3c Canonical Uses HTTPS' },
  { id: 'A3\\.4a', name: 'A3.4a analytics.js Imported' },
  { id: 'A3\\.4b', name: 'A3.4b GA4 ID Not Placeholder' },
];

console.log('');
console.log('╔══════════════════════════════════════════════════════════════╗');
console.log('║           A3 — SEO VALIDATION TESTS                         ║');
console.log('║           Sitemap, Robots, Canonical, Analytics             ║');
console.log('╚══════════════════════════════════════════════════════════════╝');
console.log('');

let totalPass = 0;
let totalFail = 0;
const results = [];

for (const section of sections) {
  try {
    const output = execSync(
      `node --test --test-name-pattern='${section.id}' "${TEST_FILE}" 2>&1`,
      { cwd: ROOT, encoding: 'utf-8', timeout: 60000 }
    );
    const pass = parseInt((output.match(/# pass\s+(\d+)/) || output.match(/ℹ pass (\d+)/) || [, '0'])[1]);
    const fail = parseInt((output.match(/# fail\s+(\d+)/) || output.match(/ℹ fail (\d+)/) || [, '0'])[1]);
    totalPass += pass;
    totalFail += fail;
    results.push({ ...section, pass, fail });
  } catch (e) {
    // Node test runner exits with code 1 if there are failures
    const output = e.stdout || e.stderr || '';
    const pass = parseInt((output.match(/# pass\s+(\d+)/) || output.match(/ℹ pass (\d+)/) || [, '0'])[1]);
    const fail = parseInt((output.match(/# fail\s+(\d+)/) || output.match(/ℹ fail (\d+)/) || [, '0'])[1]);
    totalPass += pass;
    totalFail += fail;
    results.push({ ...section, pass, fail });
  }
}

// Print table
const pad = (s, n) => String(s).padEnd(n);
const padr = (s, n) => String(s).padStart(n);

console.log('┌──────────────────────────────────────┬────────┬────────┬────────┐');
console.log('│ Section                              │  Pass  │  Fail  │ Status │');
console.log('├──────────────────────────────────────┼────────┼────────┼────────┤');

for (const r of results) {
  const status = r.fail === 0 ? '  ✅  ' : '  ❌  ';
  console.log(`│ ${pad(r.name, 37)}│ ${padr(r.pass, 5)}  │ ${padr(r.fail, 5)}  │${status} │`);
}

console.log('├──────────────────────────────────────┼────────┼────────┼────────┤');
const totalStatus = totalFail === 0 ? '  ✅  ' : '  ⚠️  ';
console.log(`│ ${pad('TOTAL', 37)}│ ${padr(totalPass, 5)}  │ ${padr(totalFail, 5)}  │${totalStatus} │`);
console.log('└──────────────────────────────────────┴────────┴────────┴────────┘');
console.log('');

if (totalFail > 0) {
  console.log(`⚠ ${totalFail} test(s) failed. Run individual sections for details:`);
  console.log('');
  for (const r of results.filter(r => r.fail > 0)) {
    const shortId = r.name.split(' ')[0].toLowerCase();
    console.log(`  npm run test:${shortId}`);
  }
  console.log('');
  console.log('  Or run all with verbose output:');
  console.log('  npm run test:a3:full');
  console.log('');
}

process.exit(totalFail > 0 ? 1 : 0);
