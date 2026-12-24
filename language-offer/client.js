// language-offer — a small note, in the visitor's own language, that this page exists in it.
//
// The versions of the page are the hreflang links in <head>; the languages a visitor reads are
// the browser's. The answer is kept in localStorage and never leaves the device. Nobody is moved
// to another language without having asked for it once.

const WORDS = {
  ar: ['اقرأ هذه الصفحة بالعربية', 'لا، شكرًا'], cs: ['Číst česky', 'Ne, děkuji'], da: ['Læs på dansk', 'Nej tak'],
  de: ['Auf Deutsch lesen', 'Nein danke'], el: ['Διαβάστε στα ελληνικά', 'Όχι, ευχαριστώ'], en: ['Read in English', 'No thanks'],
  es: ['Leer en español', 'No, gracias'], fi: ['Lue suomeksi', 'Ei kiitos'], fr: ['Lire en français', 'Non merci'],
  hu: ['Olvassa magyarul', 'Nem, köszönöm'], it: ['Leggi in italiano', 'No, grazie'], ja: ['日本語で読む', '閉じる'],
  ko: ['한국어로 읽기', '닫기'], nb: ['Les på norsk', 'Nei takk'], nl: ['Lees in het Nederlands', 'Nee, bedankt'],
  no: ['Les på norsk', 'Nei takk'], pl: ['Czytaj po polsku', 'Nie, dziękuję'], pt: ['Ler em português', 'Não, obrigado'],
  ro: ['Citește în română', 'Nu, mulțumesc'], sv: ['Läs på svenska', 'Nej tack'], tr: ['Türkçe oku', 'Hayır, teşekkürler'],
  uk: ['Читати українською', 'Ні, дякую'], vi: ['Đọc bằng tiếng Việt', 'Không, cảm ơn'], zh: ['阅读中文版', '不用了'],
};
const KEY = 'language-offer', STAY = '-'; // STAY: asked once, and content with the page as it was

/** Of the versions a page has, the one for the first language a visitor reads: "pt-BR" takes "pt-br", else "pt". */
export function bestFor(wanted, codes) {
  for (const tag of wanted) {
    const want = tag.toLowerCase(), main = want.split('-')[0];
    const found = codes.find((code) => code.toLowerCase() === want) || codes.find((code) => code.toLowerCase().split('-')[0] === main);
    if (found) return found;
  }
  return null;
}

function start() {
  const options = JSON.parse(document.getElementById('plugin-options')?.textContent || '{}')['language-offer'] || {};
  const here = document.documentElement.lang, versions = new Map();
  let first = null; // the version that others are translations of
  for (const link of document.querySelectorAll('link[rel="alternate"][hreflang]')) {
    const path = new URL(link.href).pathname;
    if (link.hreflang === 'x-default') first = path; else versions.set(link.hreflang, path);
  }
  first ??= versions.values().next().value;

  // Private windows and strict settings may refuse storage. Then nothing is remembered.
  const recall = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const keep = (value) => { try { localStorage.setItem(KEY, value); } catch { /* asked again next time */ } };

  // A language menu, wherever it comes from, is an answer too.
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[hreflang]');
    if (link && versions.has(link.hreflang)) keep(link.hreflang);
  });
  if (versions.size < 2) return;

  const chosen = recall(), go = (code) => location.replace(versions.get(code) + location.search + location.hash);
  if (chosen) {
    const inside = document.referrer && new URL(document.referrer).origin === location.origin;
    // Only on the way in, and only from the original: a link to a certain translation means that translation.
    if (options.remember !== false && chosen !== here && versions.has(chosen) && versions.get(here) === first && !inside) go(chosen);
    return;
  }

  const code = bestFor(navigator.languages || [navigator.language], [...versions.keys()]);
  if (!code || code === here) return;
  const [offer, no] = options.words?.[code] || WORDS[code] || WORDS[code.split('-')[0]] || [];
  if (!offer) return;

  const note = document.createElement('aside'), link = document.createElement('a'), close = document.createElement('button');
  note.className = 'language-offer'; note.lang = code;
  if (/^(ar|he|fa|ur)\b/.test(code)) note.dir = 'rtl';
  note.setAttribute('aria-label', offer);
  Object.assign(link, { href: versions.get(code) + location.search + location.hash, hreflang: code, textContent: offer });
  Object.assign(close, { type: 'button', textContent: no });
  close.addEventListener('click', () => { keep(STAY); note.remove(); });
  note.append(link, close);
  document.body.append(note);
}

if (typeof document !== 'undefined') start();
