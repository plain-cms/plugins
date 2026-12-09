// wanderbuch/labels.js — the booklet's printed words, per language. A site
// overrides any of them with the "labels" option ({"de": {"trade": "Beruf"}}).
// "stamps" is chosen with Intl.PluralRules, so a language lists the forms it uses.

export const LABELS = {
  en: { master: 'Master', place: 'Place', dates: 'Dates', trade: 'Trade', stamps: { one: 'stamp', other: 'stamps' }, today: 'today', since: 'since', page: 'Page', of: 'of', prev: 'Previous pages', next: 'Next pages', strip: 'Pages — scroll sideways', stamp: 'Stamp', yourStamp: 'Your stamp here', contact: 'Get in touch', bookOf: 'of' },
  de: { master: 'Meister', place: 'Ort', dates: 'Zeitraum', trade: 'Handwerk', stamps: { one: 'Stempel', other: 'Stempel' }, today: 'heute', since: 'seit', page: 'Seite', of: 'von', prev: 'Vorherige Seiten', next: 'Nächste Seiten', strip: 'Seiten — seitwärts blättern', stamp: 'Stempel', yourStamp: 'Ihr Stempel hier', contact: 'Kontakt aufnehmen', bookOf: 'von' },
  fr: { master: 'Maître', place: 'Lieu', dates: 'Dates', trade: 'Métier', stamps: { one: 'tampon', other: 'tampons' }, today: 'aujourd’hui', since: 'depuis', page: 'Page', of: 'sur', prev: 'Pages précédentes', next: 'Pages suivantes', strip: 'Pages — défiler sur le côté', stamp: 'Tampon', yourStamp: 'Votre tampon ici', contact: 'Me contacter', bookOf: 'de' },
  it: { master: 'Maestro', place: 'Luogo', dates: 'Date', trade: 'Mestiere', stamps: { one: 'timbro', other: 'timbri' }, today: 'oggi', since: 'dal', page: 'Pagina', of: 'di', prev: 'Pagine precedenti', next: 'Pagine successive', strip: 'Pagine — scorri di lato', stamp: 'Timbro', yourStamp: 'Il tuo timbro qui', contact: 'Contattami', bookOf: 'di' },
  es: { master: 'Maestro', place: 'Lugar', dates: 'Fechas', trade: 'Oficio', stamps: { one: 'sello', other: 'sellos' }, today: 'hoy', since: 'desde', page: 'Página', of: 'de', prev: 'Páginas anteriores', next: 'Páginas siguientes', strip: 'Páginas — desplázate de lado', stamp: 'Sello', yourStamp: 'Tu sello aquí', contact: 'Contactar', bookOf: 'de' },
  pt: { master: 'Mestre', place: 'Local', dates: 'Datas', trade: 'Ofício', stamps: { one: 'carimbo', other: 'carimbos' }, today: 'hoje', since: 'desde', page: 'Página', of: 'de', prev: 'Páginas anteriores', next: 'Páginas seguintes', strip: 'Páginas — deslize para o lado', stamp: 'Carimbo', yourStamp: 'O seu carimbo aqui', contact: 'Contactar', bookOf: 'de' },
  nl: { master: 'Meester', place: 'Plaats', dates: 'Periode', trade: 'Ambacht', stamps: { one: 'stempel', other: 'stempels' }, today: 'vandaag', since: 'sinds', page: 'Pagina', of: 'van', prev: 'Vorige pagina’s', next: 'Volgende pagina’s', strip: 'Pagina’s — opzij scrollen', stamp: 'Stempel', yourStamp: 'Jouw stempel hier', contact: 'Neem contact op', bookOf: 'van' },
  ro: { master: 'Meșter', place: 'Loc', dates: 'Perioadă', trade: 'Meserie', stamps: { one: 'ștampilă', few: 'ștampile', other: 'de ștampile' }, today: 'azi', since: 'din', page: 'Pagina', of: 'din', prev: 'Paginile anterioare', next: 'Paginile următoare', strip: 'Pagini — derulează lateral', stamp: 'Ștampilă', yourStamp: 'Ștampila ta aici', contact: 'Scrie-mi', bookOf: 'lui' },
  ru: { master: 'Мастер', place: 'Место', dates: 'Период', trade: 'Ремесло', stamps: { one: 'штамп', few: 'штампа', many: 'штампов', other: 'штампа' }, today: 'сегодня', since: 'с', page: 'Страница', of: 'из', prev: 'Предыдущие страницы', next: 'Следующие страницы', strip: 'Страницы — листайте вбок', stamp: 'Штамп', yourStamp: 'Здесь будет ваш штамп', contact: 'Связаться', bookOf: '—' },
};

/** The words for `lang` ("de", "de-CH" → "de"), English for anything missing. */
export function labelsFor(lang, overrides = {}) {
  const base = String(lang || 'en').toLowerCase().split('-')[0];
  return { ...LABELS.en, ...(LABELS[base] || {}), ...(overrides.en || {}), ...(base !== 'en' ? overrides[base] || {} : {}) };
}

/** "12 stamps", "12 Stempel", "12 штампов". */
export function countStamps(n, lang, words) {
  let form = 'other';
  try { form = new Intl.PluralRules(lang).select(n); } catch { /* unknown locale: "other" */ }
  return `${n} ${words.stamps[form] || words.stamps.other}`;
}
