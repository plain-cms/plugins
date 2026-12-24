# language-offer

A small note at the bottom of the page, in the visitor's own language: *Lire en français · Non
merci*. It appears when their browser prefers a language that this page exists in.

- Nobody is moved to another language without having asked for it once, so shared links open what
  they say, and search engines see every version.
- Whoever accepts gets that language again the next time they come in through the original. A link
  to a certain translation always opens that translation.
- Whoever says no is not asked again. Choosing from a language menu counts as an answer too.

Client-only, and only an addition: without JavaScript the note is not there, and the page is the
same. It makes **no network calls**. The answer is kept in the browser's `localStorage` under
`language-offer`, as a language code or `-`, and never leaves the device. You may want to say so in
your privacy page.

## Usage

Add `"language-offer"` to `plugins` on a site with two or more `site.languages`. The theme must
write `hreflang` links in `<head>`, as every theme that ships with plain does.

The note speaks Arabic, Chinese, Czech, Danish, Dutch, English, Finnish, French, German, Greek,
Hungarian, Italian, Japanese, Korean, Norwegian, Polish, Portuguese, Romanian, Spanish, Swedish,
Turkish, Ukrainian and Vietnamese. For any other language give the words yourself.

Restyle it through `.language-offer` in your theme. It is fixed to the corner, so the page doesn't
move when it appears.

It goes well with [translation-kit](../translation-kit/), which makes a language menu, but doesn't
need it. The bundled `language-switcher` works beside it as well.

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `remember` | `true` | `false`: a chosen language isn't opened by itself the next time. The offer still isn't repeated. |
| `words` | `{}` | The offer and the refusal per language: `{ "lb": ["Op Lëtzebuergesch liesen", "Nee merci"] }`. |
