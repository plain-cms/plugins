// page-history plugin — publish a page's own git history as a page.
//
// For each page listed in "pages", the build reads `git log --follow` for its
// source file and writes, at that entry's "url":
//   - a timeline: every commit, newest first, with what changed in its words
//   - one page per version (url/<short-hash>/), showing the page as it stood
//   - versions.json, which client.js uses to swap versions in place
// The repository already is the page's history; this just makes it readable.
// Works with JavaScript off: every version is a real page with a real link.

import fs from 'node:fs';
import path from 'node:path';
import { readHistory, toLines, diffLines } from './history.js';
import { publishBar } from './bar.js';

export default {
  afterBuild(distPath, site, options) {
    const entries = Array.isArray(options.pages) ? options.pages : [];
    if (!entries.length) return warn('no pages to track — add one under pluginOptions["page-history"].pages, e.g. {"page": "pages/about", "url": "/about/history/"}.');
    const root = options.root || process.cwd();
    for (const entry of entries) publish(distPath, site, { ...options, ...entry }, root);
  },
};

function publish(distPath, site, opt, root) {
  const item = findPage(site, opt.page);
  if (!item) return warn(`no page called "${opt.page}" — use "collection/slug", e.g. "pages/about".`);
  const url = normalizeUrl(opt.url || `${item.url}history/`);
  const { commits, shallow, error } = readHistory(root, item.file);
  if (error) return warn(`${item.file}: ${error} — history not published.`);
  if (shallow) warn(`this is a shallow clone, so ${item.file} shows only ${commits.length} commit(s). In CI, check out with "fetch-depth: 0".`);
  if (!commits.length) return warn(`${item.file} has no commits yet — history not published.`);

  const skip = opt.skipClasses || [];
  const chronological = [...commits].reverse();
  let prev = [];
  const versions = chronological.map((c) => {
    const lines = toLines(c.source, skip);
    const changes = diffLines(prev, lines);
    prev = lines;
    return { ...c, lines, changes };
  }).reverse(); // newest first again

  const strip = opt.subjectPattern ? new RegExp(opt.subjectPattern) : null;
  for (const v of versions) {
    const own = (opt.subjects || {})[v.short];
    const cleaned = strip ? v.subject.replace(strip, '').trim() : v.subject;
    v.subject = own || (cleaned ? cleaned[0].toUpperCase() + cleaned.slice(1) : v.subject);
  }
  if (opt.bar) {
    // The bar replaces the timeline: versions live on the page itself.
    const problem = publishBar(distPath, site, opt, item, versions, url);
    if (problem) warn(problem);
    return;
  }
  const hidden = new Set(opt.hideCommits || []);
  const since = String(opt.since || '');
  const shown = versions.filter((v) => !hidden.has(v.short) && (!since || v.date >= since) && (!opt.hideUnchanged || v.changes.length || v === versions[versions.length - 1]));
  const live = normalizeUrl(opt.liveUrl || item.url);
  const title = opt.title || `${item.title} — history`;
  const ctx = { site, url, live, opt, shown, versions, item };

  write(distPath, url, site.renderPage('page', { page: {
    title,
    description: opt.description || `Every change to “${item.title}”, from its git history.`,
    lede: opt.lede || '',
    url,
    content: timeline(ctx),
  } }));

  shown.forEach((v, idx) => {
    const html = site.renderPage('page', { page: {
      title: `${title} · ${v.date}`,
      description: v.subject,
      url: `${url}${v.short}/`,
      content: versionPage(ctx, v, shown[idx + 1], shown[idx - 1]),
    } });
    write(distPath, `${url}${v.short}/`, html.replace('</head>', '<meta name="robots" content="noindex, follow">\n</head>'));
  });

  const json = Object.fromEntries(shown.map((v) => [v.short, v.lines]));
  fs.writeFileSync(path.join(distPath, url.slice(1), 'versions.json'), JSON.stringify(json) + '\n');
  addToSitemap(distPath, site.config.site.url + url, shown[0].date);
}

/** The history page: the timeline on one side, the page as it stands on the other. */
function timeline({ url, live, opt, shown, versions, item }) {
  const first = versions[versions.length - 1];
  const head = shown[0];
  const items = shown.map((v, idx) => commitItem({ url, opt }, v, idx === 0)).join('\n');
  return `<div class="ph" data-page-history="${esc(url)}versions.json">
<p class="ph-intro">${shown.length} ${shown.length === 1 ? 'change' : 'changes'} since ${esc(first.date)}, straight from <code>git log</code>. Pick one to read the page as it stood that day. <a href="${esc(live)}">Read the current version →</a></p>
<div class="ph-layout">
<ol class="ph-timeline">
${items}
</ol>
<aside class="ph-snapshot" aria-label="The page at the selected version">
<div class="ph-snapshot-bar"><span>${esc(opt.fileLabel || path.basename(item.file))}</span><span class="ph-at">@ <span data-ph-hash>${esc(head.short)}</span> · <span data-ph-date>${esc(head.date)}</span></span></div>
<div class="ph-snapshot-body" data-ph-body>
${snapshot(head.lines)}
</div>
</aside>
</div>
</div>`;
}

function commitItem({ url, opt }, v, isHead) {
  const max = Number(opt.maxChanges ?? 6);
  const extra = v.changes.length - max;
  const hashHtml = opt.commitUrl
    ? `<a class="ph-hash" href="${esc(opt.commitUrl.replace('{hash}', v.hash))}">${esc(v.short)}</a>`
    : `<span class="ph-hash">${esc(v.short)}</span>`;
  return `<li class="ph-commit${v.changes.length ? '' : ' ph-quiet'}${isHead ? ' ph-selected' : ''}" id="v-${esc(v.short)}" data-hash="${esc(v.short)}" data-date="${esc(v.date)}">
<div class="ph-meta">${hashHtml}<span>${esc(v.date)}</span>${isHead ? '<span class="ph-head">HEAD</span>' : ''}</div>
<a class="ph-subject" href="${esc(url)}${esc(v.short)}/">${esc(v.subject)}</a>
${changesList(v.changes.slice(0, max))}${extra > 0 ? `\n<p class="ph-more"><a href="${esc(url)}${esc(v.short)}/">+ ${extra} more ${extra === 1 ? 'change' : 'changes'}</a></p>` : ''}
</li>`;
}

function versionPage({ url, live }, v, older, newer) {
  const nav = [
    older ? `<a href="${esc(url)}${esc(older.short)}/">← ${esc(older.date)}</a>` : '<span></span>',
    `<a href="${esc(url)}">All changes</a>`,
    newer ? `<a href="${esc(url)}${esc(newer.short)}/">${esc(newer.date)} →</a>` : `<a href="${esc(live)}">Current version →</a>`,
  ].join('');
  return `<div class="ph ph-version">
<nav class="ph-nav" aria-label="Versions">${nav}</nav>
<p class="ph-meta"><span class="ph-hash">${esc(v.short)}</span><span>${esc(v.date)}</span></p>
<p class="ph-subject-plain">${esc(v.subject)}</p>
<h2>What changed</h2>
${changesList(v.changes)}
<h2>The page as it stood</h2>
<div class="ph-snapshot"><div class="ph-snapshot-body">
${snapshot(v.lines)}
</div></div>
</div>`;
}

function changesList(changes) {
  if (!changes.length) return '<p class="ph-none">No text changes — layout or styling only.</p>';
  return `<ul class="ph-diff">\n${changes.map((c) => {
    if (c.t === '~') {
      return `<li class="ph-edit">${c.parts.map((x) => (x.t === '=' ? esc(x.s) : x.t === '-' ? `<del>${esc(clip(x.s, 160))}</del>` : `<ins>${esc(clip(x.s, 160))}</ins>`)).join(' ')}</li>`;
    }
    return `<li class="${c.t === '+' ? 'ph-add' : 'ph-del'}"><span aria-hidden="true">${c.t} </span><span class="ph-sr">${c.t === '+' ? 'Added: ' : 'Removed: '}</span>${esc(clip(c.s))}</li>`;
  }).join('\n')}\n</ul>`;
}

function snapshot(lines) {
  return lines.map((l) => (l.k === 'p' ? `<p>${esc(l.s)}</p>` : l.k === 'li' ? `<p class="ph-li">${esc(l.s)}</p>` : `<p class="ph-${l.k}">${esc(l.s)}</p>`)).join('\n');
}

const clip = (s, n = 220) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function findPage(site, ref) {
  const want = String(ref || '').trim().replace(/^\/+|\/+$/g, '');
  if (!want || !site.collections) return null;
  const all = Object.values(site.collections).flat();
  const [from, ...rest] = want.split('/');
  return (site.collections[from] || []).find((i) => i.slug === rest.join('/'))
    || all.find((i) => i.url === normalizeUrl(want))
    || (site.collections.pages || []).find((i) => i.slug === want)
    || null;
}

function write(distPath, url, html) {
  const target = path.join(distPath, url.slice(1), 'index.html');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}

function addToSitemap(distPath, loc, lastmod) {
  const file = path.join(distPath, 'sitemap.xml');
  if (!fs.existsSync(file)) return;
  const xml = fs.readFileSync(file, 'utf8');
  if (xml.includes(`<loc>${esc(loc)}</loc>`)) return;
  fs.writeFileSync(file, xml.replace('</urlset>', `  <url><loc>${esc(loc)}</loc><lastmod>${esc(lastmod)}</lastmod></url>\n</urlset>`));
}

function normalizeUrl(url) {
  const clean = String(url || '').trim().replace(/^\/*/, '/').replace(/\/*$/, '/');
  return clean === '/' ? '/' : clean;
}

const warn = (message) => console.log(`  ⚠ page-history: ${message}`);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
