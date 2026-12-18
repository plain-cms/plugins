// downloads — the admin's Downloads screen: the report of the plugin's counter (worker/worker.js).
//
// dataScreen fetches GET /downloads/report with the operator's GitHub sign-in and handles loading,
// errors and Refresh. Each choice of period is a fresh dataScreen in the place of the one before.
// The admin's stylesheet is engine-owned, so the few styles here are inline and use its tokens.

const PERIODS = [7, 30, 90, 365];
const KEY = 'plain.downloads.days'; // this browser remembers the last period
const DAY = 86400000;
const SECTION = 'margin-top:1.75rem';
const ZERO = { web: 0, app: 0, started: 0, completed: 0, crawlers: 0 };

const num = (n) => Number(n || 0).toLocaleString('en-US');
const remembered = () => { try { const d = Number(localStorage.getItem(KEY)); return PERIODS.includes(d) ? d : 30; } catch { return 30; } };
const remember = (d) => { try { localStorage.setItem(KEY, String(d)); } catch { /* private mode */ } };
const utcKey = (time) => new Date(time).toISOString().slice(0, 10);
const dayName = (key) => new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const sum = (rows) => rows.reduce((total, r) => Object.fromEntries(Object.keys(ZERO).map((f) => [f, total[f] + Number(r[f] || 0)])), ZERO);
const countryName = (code) => {
  if (!code || code === 'XX') return 'Unknown';
  if (code === 'T1') return 'Tor';
  try { return `${new Intl.DisplayNames(['en'], { type: 'region' }).of(code)} (${code})`; } catch { return code; }
};

function report(h, data, days) {
  const list = (rows) => (Array.isArray(rows) ? rows : []);
  const totals = { ...ZERO, ...data.totals };
  const updates = totals.app > 0; // an app that does not update itself has no use for the column

  const columns = [['Website', 'web'], ...(updates ? [['App updates', 'app']] : []), ['Started', 'started'], ['Crawlers', 'crawlers']];
  const table = (label, rows, name = String) => h('table', { class: 'data-table' },
    h('thead', {}, h('tr', {}, h('th', {}, label), columns.map(([title]) => h('th', { class: 'num' }, title)))),
    h('tbody', {}, rows.length
      ? rows.map((r) => h('tr', {}, h('td', {}, name(r.key)), columns.map(([, field]) => h('td', { class: 'num' }, num(r[field])))))
      : h('tr', {}, h('td', { class: 'muted', colspan: String(columns.length + 1) }, 'None in this period.'))));
  const fold = (title, ...body) => h('details', { style: 'margin:0.75rem 0;border:1px solid var(--border);border-radius:8px;padding:0.5rem 0.9rem' },
    h('summary', { style: 'cursor:pointer;font-weight:600' }, title), h('div', { style: 'margin-top:0.6rem' }, ...body));
  const top = (title, label, rows, n, name) => h('section', { style: SECTION }, h('h2', {}, title), table(label, rows.slice(0, n), name),
    rows.length > n ? fold(`${rows.length - n} more`, table(label, rows.slice(n), name)) : null);

  // Every UTC day of the period, newest first, the days without a download as zeros.
  const now = Date.now();
  const byKey = new Map(list(data.byDay).map((r) => [r.key, r]));
  const day = (i) => ({ ...ZERO, ...byKey.get(utcKey(now - i * DAY)), key: utcKey(now - i * DAY) });
  const daysAgo = (from, n) => Array.from({ length: n }, (_, i) => day(from + i));

  const card = (title, note, r, before) => h('div', { style: 'flex:1 1 13rem;border:1px solid var(--border);border-radius:8px;padding:0.8rem 1rem' },
    h('div', { style: 'font-weight:600' }, title, h('span', { class: 'muted', style: 'font-weight:400' }, ` · ${note}`)),
    h('div', { style: 'font-size:2.5rem;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums' }, num(r.web)),
    h('div', { class: 'muted' }, 'from the website', before ? `, ${num(before.r.web)} ${before.when}` : ''),
    updates ? h('div', {}, `${num(r.app)} app updates`) : null);

  const shown = daysAgo(0, Math.min(days, 14));
  const most = Math.max(1, ...shown.map((d) => d.web + d.app));
  const bar = (n, style) => h('div', { style: `width:${((n / most) * 100).toFixed(2)}%;${style}` });
  const bars = h('div', { style: 'display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:0.3rem 0.75rem;align-items:center' },
    shown.flatMap((d) => [
      h('div', { style: 'white-space:nowrap' }, dayName(d.key)),
      h('div', { style: 'display:flex;height:0.95rem;border-radius:3px;overflow:hidden;background:var(--bg)' },
        bar(d.web, 'background:var(--accent)'), bar(d.app, 'background:var(--muted);opacity:0.45')),
      h('div', { style: 'text-align:end;font-variant-numeric:tabular-nums' }, num(d.web), updates ? h('span', { class: 'muted' }, ` + ${num(d.app)}`) : null),
    ]));

  return h('div', {},
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:1rem;margin-top:1rem' },
      card('Today', 'so far, UTC', day(0)),
      card('Yesterday', dayName(day(1).key), day(1), { r: day(2), when: 'the day before' }),
      card('Last 7 days', 'today included', sum(daysAgo(0, 7)), days >= 14 ? { r: sum(daysAgo(7, 7)), when: 'the 7 before' } : null)),
    h('section', { style: SECTION }, h('h2', {}, `Last ${shown.length} days`),
      updates ? h('p', { class: 'muted' }, 'From the website, + app updates.') : null, bars),
    top('Countries', 'Country', list(data.byCountry), 8, countryName),
    top('Versions', 'Version', list(data.byVersion), 5),
    list(data.byPlatform).length > 1 ? top('Platforms', 'Platform', list(data.byPlatform), 5) : null,
    fold(`All of the last ${num(days)} days`,
      h('div', { class: 'stats' }, columns.map(([title, field]) => h('div', { class: 'stat' },
        h('div', { class: 'stat-value' }, num(totals[field])), h('div', { class: 'stat-label' }, title)))),
      table('File', list(data.byFile)), table('Day (UTC)', list(data.byDay), dayName)),
    fold('How downloads are counted',
      h('p', { class: 'muted' }, 'A download counts as one from the website, or as an app update, when the whole file has gone out. “Started” also counts those that broke off; a download that was paused and resumed is among them. Crawlers, link previews and scripts that name themselves are counted apart. One person who downloads twice is two downloads: the counter keeps totals only, never an IP address, so it cannot tell.')));
}

export default {
  screens: {
    downloads: ({ h, dataScreen, options }) => {
      const screenFor = (days) => {
        const screen = dataScreen({
          title: 'Downloads',
          path: `/downloads/report?days=${days}`,
          service: options.service || 'downloads',
          hint: 'The counter accepts a GitHub sign-in with push access to this site’s repository.',
          render: (data) => { remember(days); return report(h, data, days); },
        });
        // A report, not a set of small cards: its one card spans the screen. The choice of period
        // stands outside the report, so it can still be used when a load fails.
        const grid = screen.querySelector('.cards');
        if (grid) grid.style.gridTemplateColumns = 'minmax(0, 1fr)';
        const view = h('div', {}, screen);
        screen.querySelector('.screen-head')?.after(h('p', { class: 'update-actions' }, PERIODS.map((d) => h('button', {
          class: d === days ? 'primary' : null, 'aria-pressed': String(d === days),
          onclick: () => { if (d !== days) view.replaceWith(screenFor(d)); },
        }, `${d} days`))));
        return view;
      };
      return screenFor(remembered());
    },
  },
};
