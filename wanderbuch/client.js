// wanderbuch — turns the booklet's pages like paper. Without this file the
// pages scroll sideways and snap; with it the booklet shows one spread at a
// time (two pages on a wide screen, one on a narrow one) and ← / →, the arrow
// keys and a swipe turn the page over the spine. Reduced motion: no animation.
const TURN_MS = 760;

for (const book of document.querySelectorAll('[data-wb]')) {
  const strip = book.querySelector('.wb-pages');
  const pages = [...strip.querySelectorAll('.wb-page')];
  const nav = book.querySelector('.wb-nav');
  const prev = nav.querySelector('[data-wb-prev]');
  const next = nav.querySelector('[data-wb-next]');
  const at = nav.querySelector('[data-wb-at]');
  let first = 0;      // index of the left-most page on show
  let cols = 1;       // pages per spread
  let busy = false;

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Show exactly the pages of the spread that starts at `from`. */
  function show(from) {
    first = from;
    pages.forEach((p, i) => p.classList.toggle('wb-on', i >= first && i < first + cols));
    const last = Math.min(first + cols, pages.length);
    at.textContent = last - first > 1 ? `${first + 1}–${last}` : String(first + 1);
    prev.disabled = first <= 0;
    next.disabled = first + cols >= pages.length;
  }

  function layout() {
    const two = book.clientWidth >= 704; // the same 44rem as client.css's container query
    cols = two ? 2 : 1;
    book.classList.toggle('wb-two', two);
    show(two ? first - (first % 2) : first);
  }

  /** One half of a turn: a page swings about its spine edge. */
  const swing = (el, origin, from, to, easing) => el.animate(
    [{ transformOrigin: origin, transform: `rotateY(${from}deg)`, filter: `brightness(${from ? 0.82 : 1})` },
     { transformOrigin: origin, transform: `rotateY(${to}deg)`, filter: `brightness(${to ? 0.82 : 1})` }],
    { duration: TURN_MS / 2, easing, fill: 'forwards' },
  ).finished;

  async function turn(dir) {
    const target = first + dir * cols;
    if (busy || target < 0 || target >= pages.length) return;
    if (still()) return show(target);
    busy = true;
    if (cols === 1 && dir < 0) {
      // One page at a time, going back: the previous page swings back down onto this one.
      const back = pages[target];
      back.classList.add('wb-on', 'wb-top', 'wb-turning');
      await swing(back, 'left center', -90, 0, 'cubic-bezier(.25,.6,.55,1)');
      back.classList.remove('wb-top', 'wb-turning');
      back.getAnimations().forEach((a) => a.cancel());
      show(target);
      busy = false;
      return;
    }
    const was = pages.slice(first, first + cols);
    const now = pages.slice(target, target + cols);
    // The page that lifts, the page that lands, and what lies beneath them.
    const lifts = dir > 0 ? was[was.length - 1] : was[0];
    const lands = cols === 2 ? (dir > 0 ? now[0] : now[now.length - 1]) : now[0];
    const under = now.filter((p) => p !== lands);
    under.forEach((p) => p.classList.add('wb-on'));
    if (cols === 1) lands.classList.add('wb-on');
    lifts.classList.add('wb-top', 'wb-turning');
    // Forward, the right page lifts at its left edge (the spine); back, the left page at its right.
    const spineOfLift = dir > 0 ? 'left center' : 'right center';
    await swing(lifts, spineOfLift, 0, dir > 0 ? -90 : 90, 'cubic-bezier(.45,0,.75,.4)');
    lifts.classList.remove('wb-on', 'wb-top', 'wb-turning');
    lifts.getAnimations().forEach((a) => a.cancel());
    if (cols === 2) {
      lands.classList.add('wb-on', 'wb-top', 'wb-turning');
      await swing(lands, dir > 0 ? 'right center' : 'left center', dir > 0 ? 90 : -90, 0, 'cubic-bezier(.25,.6,.55,1)');
      lands.classList.remove('wb-top', 'wb-turning');
      lands.getAnimations().forEach((a) => a.cancel());
    }
    show(target);
    busy = false;
  }

  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  strip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });
  let startX = null;
  strip.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  strip.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) turn(dx < 0 ? 1 : -1);
  });

  book.classList.add('wb-js');
  strip.setAttribute('aria-label', strip.getAttribute('aria-label').split(' — ')[0]);
  new ResizeObserver(layout).observe(book);
  nav.hidden = false;
  layout();
}
