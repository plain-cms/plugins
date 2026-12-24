// app-downloads — the download and price lists of a page about an app (build half).
//
//   downloads:
//     - Mac | https://files.example/app.dmg | macOS 14 or later
//     - Windows on ARM | https://files.example/app-arm64.exe
//   editions:
//     - For one person | €39 | All your computers | https://buy.example/one
//
// <!-- downloads --> and <!-- editions --> in the page or its template become the lists. They are
// ordinary links; client.js only brings the visitor's own system to the front.

const WORDS = {
  en: { buy: 'Buy', download: 'Download for {system}', send: 'Send this page to my computer' },
  de: { buy: 'Kaufen', download: 'Für {system} herunterladen', send: 'Diese Seite an meinen Computer senden' },
  es: { buy: 'Comprar', download: 'Descargar para {system}', send: 'Enviar esta página a mi ordenador' },
  fr: { buy: 'Acheter', download: 'Télécharger pour {system}', send: 'Envoyer cette page à mon ordinateur' },
  pt: { buy: 'Comprar', download: 'Baixar para {system}', send: 'Enviar esta página para o meu computador' },
  ro: { buy: 'Cumpără', download: 'Descarcă pentru {system}', send: 'Trimite pagina pe calculatorul meu' },
};
const SIGNS = { '€': 'EUR', $: 'USD', '£': 'GBP', '¥': 'JPY' };
const NAMES = { mac: 'macOS', windows: 'Windows', linux: 'Linux', android: 'Android', ios: 'iOS' };

/** "a | b | c" → ["a", "b", "c"], always `size` long. */
export function cells(line, size) {
  const parts = String(line).split('|').map((part) => part.trim());
  return Array.from({ length: size }, (_, i) => parts[i] || '');
}

/** "€39" or "CHF 39.50" → { amount: "39.50", currency: "CHF" }, or null when it isn't a plain price. */
export function money(text) {
  const found = /^([€$£¥]|[A-Z]{3})\s*(\d+)(?:[.,](\d{2}))?$/.exec(String(text).trim());
  return found && { amount: found[3] ? `${found[2]}.${found[3]}` : found[2], currency: SIGNS[found[1]] || found[1] };
}

/** "€39" as a language writes it: "39 €" in German. */
export function priceIn(text, locale) {
  const { amount, currency } = money(text);
  const digits = amount.includes('.') ? 2 : 0;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(amount));
}

/** Which computers a line is for, from its first part. "" when it names no system. */
export function systemOf(label) {
  const text = label.toLowerCase(), arm = /\b(arm|arm64|aarch64)\b/.test(text) ? '-arm' : '';
  if (/\bwindows\b/.test(text)) return `windows${arm}`;
  if (/\blinux\b/.test(text)) return `linux${arm}`;
  if (/\bandroid\b/.test(text)) return 'android';
  if (/\b(iphone|ipad|ios)\b/.test(text)) return 'ios';
  return /\bmac(os)?\b/.test(text) ? 'mac' : '';
}

/** The lines of a list in the original, with a translation's words. The columns in `fixed` are never translated. */
function rows(item, original, field, size, fixed) {
  const base = (original[field] || []).map((line) => cells(line, size));
  if (item === original || !item[field]) return base;
  const words = item[field].map((line) => cells(line, size));
  if (words.length !== base.length) throw new Error(`${item.file}: "${field}" needs ${base.length} lines, as in ${original.file}`);
  return base.map((row, i) => row.map((cell, j) => (fixed.includes(j) ? cell : words[i][j] || cell)));
}

const slug = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Read both lists of a page. A translation needs its original beside it: prices and addresses are always the original's. */
export function parse(item, original = item, locale = 'en') {
  const files = rows(item, original, 'downloads', 3, [1]).map(([label, url, note], i) => {
    if (!/^(https:\/\/|\/(?!\/))/.test(url)) throw new Error(`${item.file}: download "${label}" needs an https:// address, or a path on this site, as its second part`);
    const first = cells(original.downloads[i], 1)[0]; // named by the original, so that all languages count as one
    return { label, url, note, system: systemOf(first), event: `download-${item.slug}-${slug(first)}` };
  });
  const editions = rows(item, original, 'editions', 4, [1, 3]).map(([label, price, note, url], i) => {
    if (!money(price)) throw new Error(`${item.file}: edition "${label}" needs a price like €39, $39 or CHF 39.50 as its second part, not "${price}"`);
    if (!/^https:\/\//.test(url)) throw new Error(`${item.file}: edition "${label}" needs its https:// checkout address as its fourth part`);
    return { label, price: item === original ? price : priceIn(price, locale), money: money(price), note, url, event: `buy-${item.slug}-${slug(cells(original.editions[i], 1)[0])}` };
  });
  return { files, editions };
}

const lists = new WeakMap(); // item → its two lists

export default {
  transformContent(item, site) {
    if (!item.downloads && !item.editions && !item.language) return;
    const { language, locales = {} } = site.config.site, code = item.language || language;
    const original = code === language ? item : site.collections[item.collection].find((other) => other.slug === item.slug) || item;
    const parsed = parse(item, original, locales[code] || code);
    if (!parsed.files.length && !parsed.editions.length) return;
    lists.set(item, parsed);
    // For templates that write their own lists: page.appDownloads.files and page.appDownloads.editions.
    Object.defineProperty(item, 'appDownloads', { value: parsed, enumerable: false, configurable: true });
  },

  renderPage(page, html, site, options) {
    const found = page && lists.get(page);
    if (!found) return html.replace(/<!-- (?:downloads|editions) -->/g, '');
    const { files, editions } = found, code = page.language || site.config.site.language;
    const words = { ...WORDS.en, ...WORDS[code.split('-')[0]], ...options.words?.[code] };
    const base = site.config.site.basePath || '';
    const count = (event) => (options.countClicks ? ` data-goatcounter-click="${escape(event)}"` : '');
    const note = (text) => (text ? ` <span class="note">${escape(text)}</span>` : '');
    const downloads = !files.length ? '' : `<ul class="app-downloads" data-download="${escape(words.download)}" data-send="${escape(words.send)}">${files.map((f) =>
      `<li data-system="${f.system}"><a href="${escape(f.url.startsWith('/') ? base + f.url : f.url)}"${count(f.event)}>${escape(f.label)}</a>${note(f.note)}</li>`).join('')}</ul>`;
    const prices = !editions.length ? '' : `<ul class="app-editions">${editions.map((e) =>
      `<li><strong>${escape(e.label)}</strong> <span class="price">${escape(e.price)}</span>${note(e.note)} <a href="${escape(e.url)}" aria-label="${escape(`${words.buy}: ${e.label}`)}"${count(e.event)}>${escape(words.buy)}</a></li>`).join('')}</ul>`;
    html = html.replace(/<!-- downloads -->/g, () => downloads).replace(/<!-- editions -->/g, () => prices);
    if (options.structuredData === false) return html;
    const systems = [...new Set(files.map((f) => NAMES[f.system.replace('-arm', '')]).filter(Boolean))];
    const data = {
      '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: page.title, ...(page.description ? { description: page.description } : {}),
      url: site.config.site.url.replace(/\/$/, '') + page.url, ...(systems.length ? { operatingSystem: systems.join(', ') } : {}), ...(page.version ? { softwareVersion: String(page.version) } : {}),
      ...(editions.length ? { offers: editions.map((e) => ({ '@type': 'Offer', name: e.label, price: e.money.amount, priceCurrency: e.money.currency, url: e.url })) } : {}),
    };
    return html.replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n</head>`);
  },
};
