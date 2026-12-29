// Unit tests for the aggregated reporting export and the .xlsx writer.
// Run with:  npm run test:unit

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSummary } from '../src/lib/analytics.js';
import { buildReport, reportCsv, reportXlsx, csvCell } from '../src/lib/reportingExport.js';
import { buildXlsx, columnName, crc32 } from '../src/lib/xlsx.js';

const users = [
  { id: 'u1', name: 'Ayşe Demir', email: 'ayse@example.com', country: 'TR', ageGroup: '25_34', employmentStatus: 'business_owner', sector: 'tourism' },
  { id: 'u2', name: 'Eleni P.', email: 'eleni@example.com', country: 'GR', ageGroup: '18_24', employmentStatus: 'student' },
  { id: 'u3', name: 'Marco R.', email: 'marco@example.com', country: 'TR', ageGroup: 'prefer_not' },
  { id: 'u4', name: 'No Answers', email: 'none@example.com' },
  // Not a listed code: must be counted as not answered, never printed.
  { id: 'u5', name: 'Odd', email: 'odd@example.com', country: 'ZZZ', sector: '<b>x</b>' }
];
const done = (uid, unitId) => ({ uid, unitId, completed: true });
const progress = [
  ...Array.from({ length: 23 }, (_, i) => done('u1', `${Math.floor(i / 5) + 1}.${(i % 5) + 1}`)),
  { ownerUid: 'u2', unitId: '1.1', completed: false }, // uid only in the path
  done('u3', '1.1'),
  done('ghost', '1.2') // a learner whose profile is gone: not counted
];
const certificates = [{ uid: 'u1', code: 'CREDIT-2026-AB12-C3D', learnerName: 'Ayşe Demir' }];
const data = { users, progress, engagement: [], certificates };

const report = buildReport(data, buildSummary(data), new Date('2026-12-30T10:00:00Z'));
const table = (key) => report.breakdowns.find((b) => b.key === key).rows;
const row = (key, group) => table(key).find((r) => r[0] === group);

test('summary figures', () => {
  const s = Object.fromEntries(report.summary);
  assert.equal(s['Registered learners'], 5);
  assert.equal(s['Started learning (submitted at least one activity)'], 3);
  assert.equal(s['Completed at least one unit'], 2);
  assert.equal(s['Completed 75% or more of the 30 units'], 1);
  assert.equal(s['Certificates issued'], 1);
  assert.equal(s['Answered at least one profile question'], 3);
});

test('breakdown by country: largest first, unknown codes counted as not answered', () => {
  assert.deepEqual(table('country').map((r) => r[0]), ['Türkiye', 'Greece', 'Not answered', 'Total']);
  assert.deepEqual(row('country', 'Türkiye'), ['Türkiye', 2, 2, 1, 1]);
  assert.deepEqual(row('country', 'Greece'), ['Greece', 1, 1, 0, 0]);
  assert.deepEqual(row('country', 'Not answered'), ['Not answered', 2, 0, 0, 0]);
  assert.deepEqual(row('country', 'Total'), ['Total', 5, 3, 1, 1]);
});

test('short lists keep every option, zeros included', () => {
  assert.equal(table('ageGroup').length, 7 + 1 + 1 + 1); // groups, prefer not, not answered, total
  assert.deepEqual(row('ageGroup', '25–34'), ['25–34', 1, 1, 1, 1]);
  assert.deepEqual(row('ageGroup', '65+'), ['65+', 0, 0, 0, 0]);
  assert.deepEqual(row('ageGroup', 'Prefer not to say'), ['Prefer not to say', 1, 1, 0, 0]);
  assert.deepEqual(row('sector', 'Not answered'), ['Not answered', 4, 2, 0, 0]);
  for (const b of report.breakdowns) {
    const sum = b.rows.slice(0, -1).reduce((n, r) => n + r[1], 0);
    assert.equal(sum, users.length, `${b.key} rows add up to every learner`);
  }
});

test('nothing personal reaches the files', () => {
  const csv = reportCsv(report);
  const xlsx = new TextDecoder().decode(reportXlsx(report));
  for (const u of users) {
    for (const value of [u.name, u.email, u.id]) {
      assert.ok(!csv.includes(value), `CSV contains ${value}`);
      assert.ok(!xlsx.includes(`>${value}<`), `XLSX contains ${value}`);
    }
  }
  assert.ok(!csv.includes('CREDIT-2026-AB12-C3D') && !xlsx.includes('CREDIT-2026-AB12-C3D'));
  assert.ok(!csv.includes('<b>') && !xlsx.includes('<b>x'));
});

test('CSV: byte-order mark, quoting, formula injection', () => {
  const csv = reportCsv(report);
  assert.ok(csv.startsWith('\uFEFFBreakdown,Group,'));
  assert.ok(csv.includes('Country of residence,Türkiye,2,2,1,1\r\n'));
  assert.equal(csvCell('=HYPERLINK("http://x")'), '"\'=HYPERLINK(""http://x"")"');
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-1'), "'-1");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(csvCell('a, b'), '"a, b"');
  assert.equal(csvCell(-3), '-3');
  assert.equal(csvCell(null), '');
});

test('xlsx helpers', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926); // standard check value
  assert.deepEqual([0, 25, 26, 701, 702].map(columnName), ['A', 'Z', 'AA', 'ZZ', 'AAA']);
  const bytes = buildXlsx([
    { name: 'Data: 2026/12 [final]?', rows: [['a', 'b'], ['x & <y>', 1.5]] },
    { name: 'data: 2026/12 [final]?', rows: [['c']] }
  ]);
  const text = new TextDecoder().decode(bytes);
  assert.deepEqual([...bytes.slice(0, 4)], [0x50, 0x4b, 0x03, 0x04]);
  assert.ok(text.includes('name="Data  2026 12  final"'), 'forbidden sheet-name characters replaced');
  assert.ok(text.includes('name="data  2026 12  final 2"'), 'duplicate sheet names made unique');
  assert.ok(text.includes('x &amp; &lt;y&gt;') && text.includes('<v>1.5</v>'));
  assert.throws(() => buildXlsx([]), /at least one sheet/);
});
