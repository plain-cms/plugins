// node --test downloads/worker/
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { fileName, platformOf, versionOf, viaOf, served, summary } from './worker.js';

globalThis.FixedLengthStream ??= class extends TransformStream { constructor() { super(); } }; // Cloudflare's own
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
const ENV = { ADMIN_REPO: 'you/site', ADMIN_ORIGIN: 'https://example.com' };

/** Send one request through the Worker, with `origin` as the host behind it; returns the response, its text and what was counted. */
async function send(url, { origin, headers = { 'User-Agent': SAFARI }, method = 'GET', db, read = true } = {}) {
  const counted = [], waiting = [];
  const DB = db || { prepare: () => ({ bind: (...values) => ({ run: async () => { counted.push(values); } }) }) };
  const real = globalThis.fetch;
  globalThis.fetch = async (...args) => origin(...args);
  try {
    const request = new Request(url, { headers, method });
    const response = await worker.fetch(request, { ...ENV, DB }, { passThroughOnException() {}, waitUntil: (p) => waiting.push(p) });
    let text = null;
    if (read) text = await response.text(); else await response.body.cancel();
    await Promise.all(waiting);
    return { response, text, counted };
  } finally { globalThis.fetch = real; }
}
const image = (status = 200, headers = {}) => () => new Response('0123456789', { status, headers: { 'Content-Length': '10', ETag: '"a"', ...headers } });
const DMG = 'https://downloads.example.com/Example-1.2.0.dmg';

test('a whole file goes out unchanged and is one completed download', async () => {
  const { response, text, counted } = await send(DMG, { origin: image() });
  assert.equal(text, '0123456789');
  assert.equal(response.headers.get('Content-Length'), '10');
  assert.equal(response.headers.get('ETag'), '"a"');
  assert.deepEqual(counted, [[new Date().toISOString().slice(0, 10), 'Example-1.2.0.dmg', 'XX', 'web', 1]]);
});

test('a visitor who hangs up is started, not completed', async () => {
  const slow = () => new Response(new ReadableStream({ pull: (c) => new Promise((r) => setTimeout(r, 5)).then(() => c.enqueue(new Uint8Array(1))) }), { headers: { 'Content-Length': '10000' } });
  const { counted } = await send(DMG, { origin: slow, read: false });
  assert.equal(counted.length, 1);
  assert.equal(counted[0][4], 0);
});

test('parts: the first is a start, a later one is nothing, all of it is a download', async () => {
  const part = (range) => send(DMG, { origin: image(206, { 'Content-Range': range }) }).then((r) => r.counted.map((c) => c[4]));
  assert.deepEqual(await part('bytes 0-9/100'), [0]);
  assert.deepEqual(await part('bytes 90-99/100'), []);
  assert.deepEqual(await part('bytes 0-9/10'), [1]);
});

test('HEAD, a missing file and files that are no installer are passed on and not counted', async () => {
  assert.deepEqual((await send(DMG, { origin: () => new Response(null), method: 'HEAD' })).counted, []);
  const missing = await send(DMG, { origin: () => new Response('no', { status: 404 }) });
  assert.equal(missing.response.status, 404);
  assert.deepEqual(missing.counted, []);
  const feed = await send('https://downloads.example.com/appcast.xml', { origin: () => new Response('<rss/>') });
  assert.equal(feed.text, '<rss/>');
  assert.deepEqual(feed.counted, []);
});

test('a database that fails costs the count, never the download', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { text } = await send(DMG, { origin: image(), db: { prepare: () => { throw new Error('down'); } } });
  assert.equal(text, '0123456789');
});

test('who asked, and what for', () => {
  assert.equal(viaOf(SAFARI), 'web');
  assert.equal(viaOf('Example/1.1.2 Sparkle/2.9.0'), 'app');
  assert.equal(viaOf('Homebrew/5.0 (Macintosh; arm64 Mac OS X 26.1) curl/8.7.1'), 'web');
  assert.equal(viaOf('Mozilla/5.0 (Linux; Android 14; CUBOT KINGKONG 9) Chrome/130 Mobile Safari/537.36'), 'web');
  for (const ua of ['', null, 'curl/8.7.1', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'facebookexternalhit/1.1', 'node']) assert.equal(viaOf(ua), 'bot', String(ua));
  assert.equal(versionOf('Example-1.2.0.dmg'), '1.2.0');
  assert.equal(versionOf('Example.dmg'), 'No version');
  assert.equal(platformOf('Example.AppImage'), 'Linux');
  assert.equal(platformOf('appcast.xml'), '');
  assert.equal(platformOf('x.constructor'), '');
  assert.equal(fileName('/a/My%20App-1.0.dmg'), 'My App-1.0.dmg');
  assert.equal(fileName('/%3Cscript%3E.dmg'), '');
  assert.equal(fileName('/%E0.dmg'), '');
  assert.equal(served({ method: 'GET' }, new Response(null, { status: 304 })), '');
});

test('the report adds up, crawlers apart', () => {
  const row = (day, file, country, via, started, completed) => ({ day, file, country, via, started, completed });
  const r = summary([row('2026-12-17', 'E-1.0.dmg', 'CH', 'web', 3, 2), row('2026-12-18', 'E-1.1.dmg', 'CH', 'app', 4, 4), row('2026-12-18', 'E-1.1.exe', 'US', 'bot', 9, 9)], 30);
  assert.deepEqual(r.totals, { web: 2, app: 4, started: 7, completed: 6, crawlers: 9 });
  assert.deepEqual(r.byDay.map((d) => d.key), ['2026-12-18', '2026-12-17']);
  assert.deepEqual(r.byVersion.map((v) => [v.key, v.completed]), [['1.1', 4], ['1.0', 2]]);
  assert.deepEqual(r.byPlatform.map((p) => p.key), ['Mac', 'Windows']);
});

test('the report is for people who can push to the repository', async () => {
  const ask = (token, origin) => send('https://x.workers.dev/downloads/report?days=7', { headers: token ? { Authorization: `Bearer ${token}` } : {}, origin, db: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }) }) }) } });
  const github = (status, body) => () => Response.json(body, { status });
  assert.equal((await ask('', () => assert.fail('GitHub is not asked'))).response.status, 401);
  assert.equal((await ask('bad', github(401, {}))).response.status, 401);
  assert.equal((await ask('reader', github(200, { permissions: { pull: true, push: false } }))).response.status, 403);
  assert.equal((await ask('stranger', github(404, {}))).response.status, 403);
  const ok = await ask('owner', github(200, { permissions: { push: true } }));
  assert.equal(ok.response.status, 200);
  assert.equal(ok.response.headers.get('Access-Control-Allow-Origin'), 'https://example.com');
  assert.equal(JSON.parse(ok.text).days, 7);
  assert.equal((await ask('reader', github(200, { permissions: { push: false } }))).response.status, 403, 'a yes is for its own token only');
});

test('its workers.dev address serves the report and nothing else', async () => {
  assert.equal((await send('https://x.workers.dev/Example-1.2.0.dmg', { origin: () => assert.fail('would ask itself') })).response.status, 404);
});
