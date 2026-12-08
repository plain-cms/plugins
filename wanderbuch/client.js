// wanderbuch — page-turn buttons for the booklet. Without this file the pages
// still scroll sideways and snap; this only adds ← / → and a page count.
for (const book of document.querySelectorAll('[data-wb]')) {
  const strip = book.querySelector('.wb-pages');
  const pages = [...strip.querySelectorAll('.wb-page')];
  const nav = book.querySelector('.wb-nav');
  const prev = nav.querySelector('[data-wb-prev]');
  const next = nav.querySelector('[data-wb-next]');
  const at = nav.querySelector('[data-wb-at]');
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  const step = () => (pages[1] ? pages[1].offsetLeft - pages[0].offsetLeft : strip.clientWidth);
  const perView = () => Math.max(1, Math.round(strip.clientWidth / step()));
  const current = () => Math.round(strip.scrollLeft / step());

  const update = () => {
    const i = current();
    const shown = perView();
    at.textContent = shown > 1 && i + 1 < pages.length ? `${i + 1}–${Math.min(i + shown, pages.length)}` : String(i + 1);
    prev.disabled = i <= 0;
    next.disabled = i + shown >= pages.length;
  };
  const go = (dir) => strip.scrollTo({ left: (current() + dir * perView()) * step(), behavior: smooth() });

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  strip.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  addEventListener('resize', update);
  nav.hidden = false;
  update();
}
