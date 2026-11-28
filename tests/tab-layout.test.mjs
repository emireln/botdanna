// Tests the tab layout. Where the tabs sit is saved on the profile (in the account, or on this device without one). A
// profile with no layout, or one the app does not know, keeps the tabs at the bottom. The one choice an older version
// kept on the device is read once, moved into the profile, and then removed.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
let server;
let prefs;
let layouts;
let store;
const realWindow = globalThis.window;

before(async () => {
  server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
  prefs = await server.ssrLoadModule('/src/lib/preferences.ts');
  layouts = await server.ssrLoadModule('/src/lib/tabLayout.ts');
});

after(async () => {
  await server?.close();
  globalThis.window = realWindow;
});

beforeEach(() => {
  store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
    },
  };
});

test('a profile with no layout keeps the tabs at the bottom', () => {
  assert.equal(layouts.tabLayoutOf(null), 'bottom');
  assert.equal(layouts.tabLayoutOf(undefined), 'bottom');
  assert.equal(layouts.tabLayoutOf({}), 'bottom');
});

test('a profile keeps any of the three layouts it has chosen', () => {
  assert.equal(layouts.tabLayoutOf({ tab_layout: 'bottom' }), 'bottom');
  assert.equal(layouts.tabLayoutOf({ tab_layout: 'top' }), 'top');
  assert.equal(layouts.tabLayoutOf({ tab_layout: 'sidebar' }), 'sidebar');
});

test('a layout the app does not know keeps the tabs at the bottom', () => {
  assert.equal(layouts.tabLayoutOf({ tab_layout: 'sideways' }), 'bottom');
  assert.equal(layouts.tabLayoutOf({ tab_layout: 3 }), 'bottom');
});

test('the old device choice is read back while it is kept, and a value that is not a layout is ignored', () => {
  assert.equal(prefs.readLegacyTabLayout(), null);
  store.set('botdanna.tabs', 'top');
  assert.equal(prefs.readLegacyTabLayout(), 'top');
  store.set('botdanna.tabs', 'sideways');
  assert.equal(prefs.readLegacyTabLayout(), null);
});

test('clearing the old device choice removes it, and nothing else', () => {
  store.set('botdanna.tabs', 'sidebar');
  store.set('botdanna.sounds', '{}');
  prefs.clearLegacyTabLayout();
  assert.deepEqual([...store.keys()], ['botdanna.sounds']);
});

test('without storage (no window, as in a server), there is no old choice and nothing breaks', () => {
  globalThis.window = undefined;
  assert.equal(prefs.readLegacyTabLayout(), null);
  assert.doesNotThrow(() => prefs.clearLegacyTabLayout());
});
