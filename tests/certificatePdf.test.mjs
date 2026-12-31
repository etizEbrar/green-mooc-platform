// Unit tests for the browser-independent parts of src/lib/certificatePdf.js.
// Run with: npm run test:unit

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  loadPdfLibraries,
  PDF_TOOLS_UNAVAILABLE,
  fitToPage,
  certificateFileName,
  A4_LANDSCAPE_MM
} from '../src/lib/certificatePdf.js';

// The three cases share the module-level cache, so they run in this order.
test('PDF tools: a failed load is reported with its own code and not cached', async () => {
  const cause = new TypeError('Importing a module script failed.');
  await assert.rejects(
    loadPdfLibraries(() => Promise.reject(cause)),
    (err) => err.code === PDF_TOOLS_UNAVAILABLE && err.cause === cause
  );

  // The next call tries again instead of replaying the failure.
  const libs = [{ default: 'html2canvas' }, { jsPDF: 'jsPDF' }];
  let calls = 0;
  const loaded = await loadPdfLibraries(() => {
    calls += 1;
    return Promise.resolve(libs);
  });
  assert.equal(calls, 1);
  assert.equal(loaded, libs);

  // Once loaded, the modules are reused: a later deploy cannot take them away.
  const again = await loadPdfLibraries(() => Promise.reject(new Error('must not be called')));
  assert.equal(again, libs);
});

test('PDF page: the capture fills A4 landscape and stays centred', () => {
  const { width, height, x, y } = fitToPage(2246, 1588);
  assert.ok(width <= A4_LANDSCAPE_MM.width + 1e-9 && height <= A4_LANDSCAPE_MM.height + 1e-9);
  assert.ok(Math.abs(width - A4_LANDSCAPE_MM.width) < 0.5 || Math.abs(height - A4_LANDSCAPE_MM.height) < 0.5);
  assert.ok(Math.abs(x * 2 + width - A4_LANDSCAPE_MM.width) < 1e-9);
  assert.ok(Math.abs(y * 2 + height - A4_LANDSCAPE_MM.height) < 1e-9);
});

test('PDF file name: accents are dropped and odd input falls back to the code', () => {
  assert.equal(
    certificateFileName('Ayşe Öztürk', 'CREDIT-2026-1O56-HFZ'),
    'CREDIT-certificate-ayse-ozturk-CREDIT-2026-1O56-HFZ'
  );
  assert.equal(certificateFileName('  ', 'CREDIT-2026-AAAA-BBB'), 'CREDIT-certificate-CREDIT-2026-AAAA-BBB');
});
