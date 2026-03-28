#!/usr/bin/env node

// run-a4.js -- Runs all A4 performance tests with a clean summary.
//
// Usage:
//   node tests/run-a4.js              # A4.2 only (fast, no server)
//   node tests/run-a4.js --lighthouse # A4.2 + A4.1 Lighthouse audit
//   node tests/run-a4.js --lhci       # A4.2 + lhci autorun (CI mode)

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const runLighthouse = args.includes('--lighthouse');
const runLhci = args.includes('--lhci');

console.log('');
console.log('╔══════════════════════════════════════════════════════════════╗');
console.log('║           A4 — PERFORMANCE AUDIT TESTS                      ║');
console.log('║           Resource checks + Lighthouse scoring               ║');
console.log('╚══════════════════════════════════════════════════════════════╝');
console.log('');

// ─── Phase 1: A4.2 Static Resource Checks ───
const sections = [
  { id: 'A4\\.2a', name: 'A4.2a No render-blocking resources' },
  { id: 'A4\\.2b', name: 'A4.2b CDN versioned URLs' },
  { id: 'A4\\.2c', name: 'A4.2c Image dimensions' },
  { id: 'A4\\.2d', name: 'A4.2d No document.write()' },
];

const TEST_FILE = path.join(__dirname, 'performance', 'a4-performance.test.js');

let totalPass = 0;
let totalFail = 0;
const results = [];

console.log('─── A4.2 Resource Loading (static) ─────────────────────────');
console.log('');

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
    const output = e.stdout || e.stderr || '';
    const pass = parseInt((output.match(/# pass\s+(\d+)/) || output.match(/ℹ pass (\d+)/) || [, '0'])[1]);
    const fail = parseInt((output.match(/# fail\s+(\d+)/) || output.match(/ℹ fail (\d+)/) || [, '0'])[1]);
    totalPass += pass;
    totalFail += fail;
    results.push({ ...section, pass, fail });
  }
}

// Print A4.2 table
const pad = (s, n) => String(s).padEnd(n);
const padr = (s, n) => String(s).padStart(n);

console.log('┌──────────────────────────────────────────┬────────┬────────┬────────┐');
console.log('│ Check                                    │  Pass  │  Fail  │ Status │');
console.log('├──────────────────────────────────────────┼────────┼────────┼────────┤');

for (const r of results) {
  const status = r.fail === 0 ? '  ✅  ' : '  ❌  ';
  console.log(`│ ${pad(r.name, 41)}│ ${padr(r.pass, 5)}  │ ${padr(r.fail, 5)}  │${status} │`);
}

console.log('├──────────────────────────────────────────┼────────┼────────┼────────┤');
const subtotalStatus = totalFail === 0 ? '  ✅  ' : '  ⚠️  ';
console.log(`│ ${pad('A4.2 SUBTOTAL', 41)}│ ${padr(totalPass, 5)}  │ ${padr(totalFail, 5)}  │${subtotalStatus} │`);
console.log('└──────────────────────────────────────────┴────────┴────────┴────────┘');
console.log('');

// ─── Phase 2: A4.1 Lighthouse (optional) ───
let lighthouseExitCode = 0;

if (runLighthouse) {
  console.log('─── A4.1 Lighthouse Scores ──────────────────────────────────');
  console.log('');
  try {
    execSync(
      `node "${path.join(__dirname, 'performance', 'a4-lighthouse.js')}"`,
      { cwd: ROOT, encoding: 'utf-8', timeout: 600000, stdio: 'inherit' }
    );
  } catch (e) {
    lighthouseExitCode = 1;
  }
} else if (runLhci) {
  console.log('─── A4.1 Lighthouse CI (lhci autorun) ─────────────────────');
  console.log('');
  try {
    execSync('npx lhci autorun', {
      cwd: ROOT,
      encoding: 'utf-8',
      timeout: 600000,
      stdio: 'inherit',
    });
  } catch (e) {
    lighthouseExitCode = 1;
  }
} else {
  console.log('ℹ Skipping A4.1 Lighthouse audit (add --lighthouse or --lhci flag to include)');
  console.log('');
}

// ─── Final Summary ───
const overallFail = totalFail + lighthouseExitCode;

if (overallFail > 0) {
  console.log(`⚠ ${overallFail > totalFail ? 'A4.1 + ' : ''}${totalFail} A4.2 test(s) failed.`);
  console.log('');
  console.log('  Run individual checks for details:');
  console.log('    npm run test:a4.2           # All resource checks');
  console.log('    npm run test:a4.2a          # Render-blocking resources');
  console.log('    npm run test:a4.2b          # CDN versioned URLs');
  console.log('    npm run test:a4.2c          # Image dimensions');
  console.log('    npm run test:a4.2d          # No document.write()');
  if (runLighthouse || runLhci) {
    console.log('    npm run test:lighthouse     # Lighthouse audit');
  }
}

console.log('');
process.exit(overallFail > 0 ? 1 : 0);
