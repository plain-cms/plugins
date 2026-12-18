// downloads — the counter: a Cloudflare Worker in front of the host your installers are on.
//
// It passes each file through unchanged and adds one to a total in D1: the UTC day, the file,
// the country, and whether a browser, the app's own updater or a crawler asked. It keeps no
// IP address, no user agent and no time of day, so there is nothing in it about one person.
//
// The download comes first: the count is written after the file has gone out, a database that
// fails costs a count and never a download, and if this code throws, Cloudflare serves the
// file as if the Worker were not there (passThroughOnException).
//
// GET /downloads/report?days=N answers the admin's screen, for people with push access to ADMIN_REPO.

const REPORT = '/downloads/report';
const PLATFORMS = { dmg: 'Mac', pkg: 'Mac', exe: 'Windows', msi: 'Windows', msix: 'Windows', appimage: 'Linux', deb: 'Linux', rpm: 'Linux', flatpak: 'Linux', flatpakref: 'Linux', snap: 'Linux', apk: 'Android', zip: 'Other', gz: 'Other', xz: 'Other' };
const UPDATER = /sparkle|squirrel|electron/i;
const CRAWLER = /(?<!cu)bot\b|crawl|spider|slurp|facebookexternalhit|preview|headless|monitor|scan|curl|wget|python|java\/|go-http|libwww|okhttp|axios|node|undici/i;
const DAY = 86400000;

export default {
  async fetch(request, env, ctx) {
    ctx.passThroughOnException();
    const url = new URL(request.url);
    if (url.pathname === REPORT) return report(request, env, url);
    if (url.hostname.endsWith('.workers.dev')) return new Response('Not found.', { status: 404 }); // no host behind this address

    const response = await fetch(request);
    const file = fileName(url.pathname);
    const part = served(request, response);
    if (!platformOf(file) || !part || !response.body) return response;

    // FixedLengthStream keeps Content-Length; pipeTo settles when the last byte is out, or the visitor has gone.
    const length = Number(response.headers.get('Content-Length'));
    const { readable, writable } = length && !response.headers.get('Content-Encoding') ? new FixedLengthStream(length) : new TransformStream();
    const sent = response.body.pipeTo(writable).then(() => true, () => false);
    ctx.waitUntil(sent.then((all) => count(env.DB, {
      day: dayKey(Date.now()), file, country: request.cf?.country || 'XX', via: viaOf(request.headers.get('User-Agent')),
      completed: all && part === 'whole' ? 1 : 0,
    })).catch((error) => console.error(`not counted: ${error.message}`)));
    return new Response(readable, response);
  },
};

const dayKey = (time) => new Date(time).toISOString().slice(0, 10);
const extension = (file) => file.split('.').pop().toLowerCase();

/** The last part of the path, capped; '' if it is not a name a person would give a file. */
export function fileName(pathname) {
  let name = pathname.split('/').pop();
  try { name = decodeURIComponent(name); } catch { return ''; }
  return /^[\w .+()@-]{1,120}$/.test(name) ? name : '';
}

export const platformOf = (file) => (file.includes('.') && Object.hasOwn(PLATFORMS, extension(file)) ? PLATFORMS[extension(file)] : '');
export const versionOf = (file) => file.match(/\d+(?:\.\d+)+/)?.[0] || 'No version';

/** 'web' (a browser), 'app' (the app's own updater) or 'bot' (says so itself, or says nothing). Homebrew is a person. */
export function viaOf(userAgent) {
  if (!userAgent) return 'bot';
  if (UPDATER.test(userAgent)) return 'app';
  return !/homebrew/i.test(userAgent) && CRAWLER.test(userAgent) ? 'bot' : 'web';
}

/** 'whole', 'start' (the first part of the file) or '' (nothing to count: HEAD, an error, not changed, a later part of a resumed download). */
export function served(request, response) {
  if (request.method !== 'GET') return '';
  if (response.status === 200) return 'whole';
  const range = response.status === 206 && (response.headers.get('Content-Range') || '').match(/^bytes 0-(\d+)\/(\d+)$/);
  return range ? (Number(range[1]) + 1 === Number(range[2]) ? 'whole' : 'start') : '';
}

const count = (db, r) => db.prepare(
  `INSERT INTO downloads (day, file, country, via, started, completed) VALUES (?1, ?2, ?3, ?4, 1, ?5)
   ON CONFLICT (day, file, country, via) DO UPDATE SET started = started + 1, completed = completed + ?5`,
).bind(r.day, r.file, r.country, r.via, r.completed).run();

async function report(request, env, url) {
  const headers = { 'Access-Control-Allow-Origin': env.ADMIN_ORIGIN, 'Access-Control-Allow-Headers': 'Authorization', Vary: 'Origin', 'Cache-Control': 'no-store' };
  const answer = (body, status = 200) => Response.json(body, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET') return answer({ error: 'Only GET.' }, 405);
  const refused = await refusal((request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), env.ADMIN_REPO);
  if (refused) return answer({ error: refused.error }, refused.status);

  const asked = Number(url.searchParams.get('days'));
  const days = Number.isInteger(asked) && asked >= 1 && asked <= 3650 ? asked : 30;
  try {
    const { results } = await env.DB.prepare('SELECT day, file, country, via, started, completed FROM downloads WHERE day >= ?1')
      .bind(dayKey(Date.now() - (days - 1) * DAY)).all();
    return answer(summary(results, days));
  } catch (error) {
    console.error(`no report: ${error.message}`);
    return answer({ error: 'The database did not answer. Has schema.sql been run on it?' }, 500);
  }
}

/** The report: `web` and `app` are completed downloads, `started` every request for a file, `crawlers` apart from all of them. */
export function summary(rows, days) {
  const zero = () => ({ web: 0, app: 0, started: 0, completed: 0, crawlers: 0 });
  const add = (into, r) => {
    if (r.via === 'bot') { into.crawlers += r.started; return; }
    into.started += r.started;
    into.completed += r.completed;
    into[r.via] += r.completed;
  };
  const totals = zero();
  for (const r of rows) add(totals, r);
  const by = (keyOf) => {
    const groups = new Map();
    for (const r of rows) {
      const key = keyOf(r);
      if (!groups.has(key)) groups.set(key, { key, ...zero() });
      add(groups.get(key), r);
    }
    return [...groups.values()].sort((a, b) => b.completed - a.completed || b.started - a.started);
  };
  return {
    days, totals,
    byDay: by((r) => r.day).sort((a, b) => (a.key < b.key ? 1 : -1)),
    byCountry: by((r) => r.country), byVersion: by((r) => versionOf(r.file)),
    byPlatform: by((r) => platformOf(r.file) || 'Other'), byFile: by((r) => r.file),
  };
}

// Who may read: GitHub says whether this token can push to the site's repository. A yes is kept in
// memory for a minute, under the token's hash; the token itself is never kept.
const allowed = new Map();
async function refusal(token, repo) {
  if (!token) return { status: 401, error: 'Sign in with GitHub to see this.' };
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${repo} ${token}`)))].join();
  if (allowed.get(hash) > Date.now()) return null;
  const response = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'plain-downloads' },
  }).catch(() => null);
  if (response?.status === 401) return { status: 401, error: 'GitHub did not accept this sign-in.' };
  if (!response || response.status >= 500) return { status: 502, error: 'GitHub did not answer.' };
  const { permissions } = response.ok ? await response.json() : {};
  if (!permissions?.push) return { status: 403, error: 'Only people who can push to this site’s repository can see its downloads.' };
  allowed.clear();
  allowed.set(hash, Date.now() + 60000);
  return null;
}
