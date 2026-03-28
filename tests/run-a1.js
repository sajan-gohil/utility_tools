#!/usr/bin/env node

// run-a1.js -- Runs all A1 structural tests with a clean summary.
// Usage: node tests/run-a1.js

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TEST_FILE = path.join(__dirname, 'structural', 'a1-structural.test.js');

const sections = [
  { id: 'A1\\.1', name: 'A1.1 Meta Tag Completeness' },
  { id: 'A1\\.2', name: 'A1.2 Open Graph & Twitter Card' },
  { id: 'A1\\.3', name: 'A1.3 Schema.org JSON-LD' },
  { id: 'A1\\.4', name: 'A1.4 Page Structure' },
  { id: 'A1\\.5', name: 'A1.5 Ad Slot Presence' },
  { id: 'A1\\.6', name: 'A1.6 Shared Asset Imports' },
];

console.log('');
console.log('╔══════════════════════════════════════════════════════════════╗');
console.log('║           A1 — STRUCTURAL INTEGRITY TESTS                   ║');
console.log('║           Static HTML checks across all pages               ║');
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
    const pass = parseInt((output.match(/ℹ pass (\d+)/) || [, '0'])[1]);
    const fail = parseInt((output.match(/ℹ fail (\d+)/) || [, '0'])[1]);
    totalPass += pass;
    totalFail += fail;
    results.push({ ...section, pass, fail });
  } catch (e) {
    // Node test runner exits with code 1 if there are failures
    const output = e.stdout || e.stderr || '';
    const pass = parseInt((output.match(/ℹ pass (\d+)/) || [, '0'])[1]);
    const fail = parseInt((output.match(/ℹ fail (\d+)/) || [, '0'])[1]);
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
    console.log(`  npm run test:${r.name.slice(0, 4).toLowerCase()}`);
  }
  console.log('');
  console.log('  Or run full output:');
  console.log('  node --test tests/structural/a1-structural.test.js');
  console.log('');
  process.exit(1);
} else {
  console.log('✅ All structural tests passed!');
  console.log('');
}
