// Summary runner for A2 -- Cross-Linking Audit
// Usage: node tests/run-a2.js

import { execSync } from 'node:child_process';

const sections = [
  { name: 'A2.1  Related Tools Sidebar', pattern: 'A2\\.1 --' },
  { name: 'A2.1b You Might Also Like',   pattern: 'A2\\.1b' },
  { name: 'A2.2  Footer Network Links',  pattern: 'A2\\.2' },
  { name: 'A2.3  Breadcrumb Navigation', pattern: 'A2\\.3' },
  { name: 'A2.4  Network-Links.json',    pattern: 'A2\\.4' },
  { name: 'A2.5  Dead Link Detection',   pattern: 'A2\\.5' },
];

console.log('\n══════════════════════════════════════════════════');
console.log('   A2 CROSS-LINKING AUDIT -- Section Results');
console.log('══════════════════════════════════════════════════\n');

let totalPass = 0;
let totalFail = 0;

for (const s of sections) {
  try {
    const out = execSync(
      `node --test --test-name-pattern="${s.pattern}" tests/structural/a2-crosslinks.test.js 2>&1`,
      { encoding: 'utf-8', cwd: process.cwd() }
    );
    const passMatch = out.match(/ℹ pass\s+(\d+)/);
    const failMatch = out.match(/ℹ fail\s+(\d+)/);
    const pass = passMatch ? parseInt(passMatch[1]) : 0;
    const fail = failMatch ? parseInt(failMatch[1]) : 0;
    totalPass += pass;
    totalFail += fail;
    const icon = fail === 0 ? '✅' : '❌';
    console.log(`  ${icon}  ${s.name.padEnd(32)} pass: ${String(pass).padStart(4)}   fail: ${String(fail).padStart(3)}`);
  } catch (e) {
    const out = e.stdout || e.stderr || '';
    const passMatch = out.match(/ℹ pass\s+(\d+)/);
    const failMatch = out.match(/ℹ fail\s+(\d+)/);
    const pass = passMatch ? parseInt(passMatch[1]) : 0;
    const fail = failMatch ? parseInt(failMatch[1]) : 0;
    totalPass += pass;
    totalFail += fail;
    const icon = '❌';
    console.log(`  ${icon}  ${s.name.padEnd(32)} pass: ${String(pass).padStart(4)}   fail: ${String(fail).padStart(3)}`);
  }
}

console.log('\n──────────────────────────────────────────────────');
console.log(`  TOTAL:                                 pass: ${String(totalPass).padStart(4)}   fail: ${String(totalFail).padStart(3)}`);
console.log('══════════════════════════════════════════════════\n');
