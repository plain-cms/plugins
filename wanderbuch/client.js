// wanderbuch — turns the booklet's pages like paper. Without this file the
// pages scroll sideways and snap; with it the booklet shows one spread at a
// time (two pages on a wide screen, one on a narrow one). A page can be
// dragged with a mouse or a finger — it bends and curls under the pointer,
// and finishes the turn or settles back when let go — or turned with ← / →
// and the arrow keys. Reduced motion: dragging still works, nothing animates
// by itself.
const TURN_MS = 760;

for (const book of document.querySelectorAll('[data-wb]')) {
  const strip = book.querySelector('.wb-pages');
  const pages = [...strip.querySelectorAll('.wb-page')];
  const nav = book.querySelector('.wb-nav');
  const prevBtn = nav.querySelector('[data-wb-prev]');
  const nextBtn = nav.querySelector('[data-wb-next]');
  const at = nav.querySelector('[data-wb-at]');
  let first = 0;       // index of the left-most page on show
  let cols = 1;        // pages per spread
  let turning = null;  // the turn in progress, if any

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Show exactly the pages of the spread that starts at `from`. */
  function show(from) {
    first = from;
    pages.forEach((p, i) => {
      p.classList.toggle('wb-on', i >= first && i < first + cols);
      p.classList.remove('wb-top', 'wb-flap');
      p.style.transform = p.style.clipPath = '';
      p.style.removeProperty('--wb-shade');
    });
    if (typeof flap !== 'undefined') flap.classList.remove('wb-on');
    const last = Math.min(first + cols, pages.length);
    at.textContent = last - first > 1 ? `${first + 1}–${last}` : String(first + 1);
    prevBtn.disabled = first <= 0;
    nextBtn.disabled = first + cols >= pages.length;
  }

  function layout() {
    if (turning) return;
    const two = book.clientWidth >= 704; // the same 44rem as client.css's container query
    cols = two ? 2 : 1;
    book.classList.toggle('wb-two', two);
    show(two ? first - (first % 2) : first);
  }

  /**
   * A turn, drawn at any point between 0 (not begun) and 1 (done), as a soft
   * page: it folds along a line, the part beyond the fold curls over and shows
   * the page's back, and the page underneath is uncovered behind it. The free
   * edge sits where the finger is; the fold is halfway between it and the edge
   * the page lifted from. On a spread the back of the turning page is the next
   * page; on a single page it is plain paper.
   */
  function begin(dir) {
    const target = first + dir * cols;
    if (target < 0 || target >= pages.length) return null;
    const was = pages.slice(first, first + cols);
    const now = pages.slice(target, target + cols);
    const W = pages[first].offsetWidth;
    const g = cols === 2 ? pages[first + 1]?.offsetLeft - pages[first].offsetLeft - W || 4 : 0;
    const t = { dir, target, p: 0, W, g, R: cols === 2 ? 2 * W + g : W };
    if (cols === 1) {
      // Forward: this page lifts off the next. Back: the previous page comes down onto this one.
      t.mover = dir > 0 ? was[0] : now[0];
      t.under = dir > 0 ? now[0] : was[0];
    } else {
      t.lifts = dir > 0 ? was[was.length - 1] : was[0];
      t.lands = dir > 0 ? now[0] : now[now.length - 1];
      t.under = now.find((p) => p !== t.lands);
    }
    t.under.classList.add('wb-on');
    return t;
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  /** Darkening that peaks at `at` px: along the fold on a curling page, or the shadow it casts. */
  const shade = (side, at, width, depth) => `linear-gradient(to ${side}, rgba(0,0,0,0) ${px(at - width)}, rgba(0,0,0,${depth}) ${px(at)}, rgba(0,0,0,0) ${px(at + 0.5)})`;
  /** The curling back of a page: a touch darker than paper, with an edge where it lifts and shading into the fold. */
  const back = (side, at, depth) => `linear-gradient(to ${side}, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.05) 8px, rgba(0,0,0,0.05) ${px(Math.max(8, at - 70))}, rgba(0,0,0,${depth}) ${px(at)}, rgba(0,0,0,0) ${px(at + 0.5)})`;
  const cast = (side, at, depth) => `linear-gradient(to ${side}, rgba(0,0,0,0) ${px(at)}, rgba(0,0,0,${depth}) ${px(at + 0.5)}, rgba(0,0,0,0) ${px(at + 48)})`;

  function set(el, { on = true, top = 0, clip = '', move = '', tint = '' }) {
    el.classList.toggle('wb-on', on);
    el.classList.toggle('wb-top', top === 1);
    el.classList.toggle('wb-flap', top === 2);
    el.style.clipPath = clip;
    el.style.transform = move;
    el.style.setProperty('--wb-shade', tint || 'none');
  }

  function draw(t, p) {
    t.p = p;
    const { W, g, R } = t;
    const curl = Math.sin(Math.PI * p); // how much the paper bends: most mid-turn
    if (cols === 1) {
      // One page: forward it peels off to the left; back, it is the same peel played in reverse.
      const q = t.dir > 0 ? p : 1 - p;
      const x = W - 2 * q * W;            // the free edge
      const f = W - q * W;                // the fold
      const left = Math.max(x, 0);
      set(t.mover, { top: 1, clip: `inset(0 ${px(W - f)} 0 0)`, tint: shade('right', f, 36, 0.10 + 0.12 * curl), on: f > 0 });
      set(t.under, { tint: cast('right', f, 0.28 * curl) });
      flap.style.width = px(Math.max(0, f - left));
      flap.style.transform = `translateX(${px(left)})`;
      flap.style.setProperty('--wb-shade', back('right', f - left, 0.12 + 0.16 * curl));
      flap.classList.toggle('wb-on', f - left > 0.5);
      return;
    }
    if (t.dir > 0) {
      // Forward: the right page folds back towards the spine, its back (the next left page) curling over.
      const x = R * (1 - p);
      const f = (x + R) / 2;
      const vb = clamp(f - (W + g), 0, W);
      const vc = clamp(f - x, 0, W);
      set(t.lifts, { top: 1, on: vb > 0, clip: `inset(0 ${px(W - vb)} 0 0)`, tint: shade('right', vb, 36, 0.08 + 0.12 * curl) });
      set(t.lands, { top: 2, on: vc > 0.5, move: `translateX(${px(x)})`, clip: `inset(0 ${px(W - vc)} 0 0)`, tint: back('right', vc, 0.10 + 0.16 * curl) });
      set(t.under, { tint: cast('right', f - (W + g), 0.30 * curl) });
    } else {
      // Back: the left page folds towards the spine from the other side.
      const x = R * p;
      const f = x / 2;
      const vc = clamp(W - f, 0, W);
      const vb = clamp(x - f, 0, W);
      set(t.lifts, { top: 1, on: vc > 0, clip: `inset(0 0 0 ${px(W - vc)})`, tint: shade('left', vc, 36, 0.08 + 0.12 * curl) });
      set(t.lands, { top: 2, on: vb > 0.5, move: `translateX(${px(x - R)})`, clip: `inset(0 0 0 ${px(W - vb)})`, tint: back('left', vb, 0.10 + 0.16 * curl) });
      set(t.under, { tint: cast('left', W - f, 0.30 * curl) });
    }
  }

  // The back of a single page: plain paper, shown only while a page is curling.
  const flap = document.createElement('div');
  flap.className = 'wb-page-back';
  flap.setAttribute('aria-hidden', 'true');
  strip.append(flap);

  /** Carry a turn from where it is to 1 (finish) or 0 (settle back). */
  function run(t, to, ms) {
    return new Promise((resolve) => {
      const from = t.p;
      const span = Math.abs(to - from);
      const duration = still() ? 0 : ms * span;
      const start = performance.now();
      const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
      const frame = (now) => {
        const k = duration ? Math.min(1, (now - start) / duration) : 1;
        draw(t, from + (to - from) * ease(k));
        if (k < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    }).then(() => {
      show(to === 1 ? t.target : first);
      turning = null;
    });
  }

  function turn(dir) {
    if (turning) return;
    const t = begin(dir);
    if (!t) return;
    turning = t;
    run(t, 1, TURN_MS);
  }

  prevBtn.addEventListener('click', () => turn(-1));
  nextBtn.addEventListener('click', () => turn(1));
  strip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });

  // Dragging: mouse, pen or finger. Sideways movement turns; up and down still scrolls the page.
  let drag = null;
  strip.addEventListener('pointerdown', (e) => {
    if (turning || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: null, moved: false, vx: 0, lastX: e.clientX, lastT: e.timeStamp };
  });
  strip.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.t) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) {
        if (Math.abs(dy) > 12) drag = null; // a vertical scroll, not a turn
        return;
      }
      drag.t = begin(dx < 0 ? 1 : -1);
      if (!drag.t) { drag = null; return; } // nothing that way
      turning = drag.t;
      drag.moved = true;
      strip.setPointerCapture(e.pointerId);
      book.classList.add('wb-dragging');
    }
    // The page's free edge follows the pointer: across the spread, or twice a single page's width.
    const width = drag.t.R * (cols === 2 ? 1 : 2) * 0.9;
    draw(drag.t, Math.max(0, Math.min(1, (drag.t.dir > 0 ? -dx : dx) / width)));
    const dt = e.timeStamp - drag.lastT;
    if (dt > 0) drag.vx = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX;
    drag.lastT = e.timeStamp;
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    book.classList.remove('wb-dragging');
    if (!d.t) return;
    // A flick in the turn's direction finishes it, as does dragging past a third of the way.
    const flick = (d.t.dir > 0 ? -d.vx : d.vx) > 0.5;
    const done = e.type !== 'pointercancel' && (d.t.p > 0.35 || flick);
    run(d.t, done ? 1 : 0, TURN_MS);
    if (d.moved) strip.addEventListener('click', (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true });
  };
  strip.addEventListener('pointerup', release);
  strip.addEventListener('pointercancel', release);

  book.classList.add('wb-js');
  strip.setAttribute('aria-label', strip.getAttribute('aria-label').split(' — ')[0]);
  new ResizeObserver(layout).observe(book);
  nav.hidden = false;
  layout();
}
