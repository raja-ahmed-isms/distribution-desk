import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('sidebar initializes module visibility before deriving navigation', async () => {
  const shell = await read('../../frontend/src/components/Shell.jsx');
  assert.ok(shell.indexOf('useState(user.role===\'ADMIN\'?null:{})') < shell.indexOf('const visibleNav = nav.filter'));
  assert.match(shell, /navReady\?visibleNav\.map/);
});

test('returns page uses the backend route slug', async () => {
  const workspace = await read('../../frontend/src/pages/Workspace.jsx');
  assert.match(workspace, /page==='Returns & Adjustments'\?'returns-adjustments'/);
});

test('login branding is exposed through a limited public endpoint', async () => {
  const auth = await read('../src/routes/auth.js');
  assert.match(auth, /router\.get\('\/branding'/);
  assert.match(auth, /'companyName','appName','loginTitle','loginSubtitle','logoImage'/);
});

test('company settings expose persisted login and invoice customization fields', async () => {
  const data = await read('../src/routes/data.js');
  for (const key of ['appName','loginTitle','loginSubtitle','logoImage','invoiceTemplate','showInvoiceLogo','invoiceTerms']) {
    assert.ok(data.includes(`'${key}'`), `missing ${key}`);
  }
});

test('sidebar uses one stable scroll container and respects reduced motion', async () => {
  const css = await read('../../frontend/src/styles.css');
  assert.match(css, /\.html-style-shell \.sidebar\{height:100dvh;min-height:100dvh;overflow:hidden/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});
