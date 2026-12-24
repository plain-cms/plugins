// globe — a small globe that turns under a finger, with a pin on one place.
//
//   <div data-globe="47.37, 8.54" data-globe-label="Zurich, Switzerland">Zurich, Switzerland</div>
//
// Whatever is inside the element is what a visitor sees without this file, and what stays if the
// browser gives no canvas. The coastlines are in this file, so nothing is fetched.

/** Coastlines on a 720 × 360 map, from Natural Earth's 1:110m land (public domain), simplified. */
const LAND = 'M241 340l-1 2-11-1zM42 339l-4 0-5-2 5 0zM270 336l2 1 1 3-14 2-7-1 11-5zM162 324l6 1-7 0-6-1zM223 322l-1 2-4 1-8-1 2-1 4-1 1-3 2-1zM0 349l20-1 24 3 30-1-21-3 1-3-8-2 13 1 8-2-6-2-12-1-5-2-1-2 14 1 11-2 0-2 2-1 62-3 3 2 24 2 1-1-5-2-2-3 14 2 13 0 2-2 26 3 14-2 4-2-3-5 2-5 9-5 10-2 1 1-9 2-1 1 1 1-7 4 7 5 2 6-19 6-13 0 7 3-9 1 0 1 3 2 34 5 3 1 16-3 14 1 29-3-2-2-12 0-1-2 32-6 9-2-1-2 11-4 21 0 15-3 7 2 5-2 27 1 10-2 4-2 9 3 32-8 14 4 5-1 10 1 1 2-3 3 2 0-2 3 4 1 8-5 7-1 11-5 8 0 2-2 3 2 13 1 7-1 7-3 6 3 15-2 13 3 6-2 24-1 0-1 5 3 16 0 7 3 11 0 14 4 19 2-3 4-7 2-5 3 2 4 5 2-10 0-4 4 19 6 18 1zM224 288l6 1-6 2-9-2-4-3 7 2 3-3zM243 282l1 2-5 1-1-1zM501 279l-4 1 1-3 3 1zM651 262l6 0-2 4-3 1-3-5zM706 262l2 1-3 4 1 1-3 0-2 4-4 1-4-1 1-2zM709 252l5 4 3-1-5 8-2 0 0-3-2-1 1-4-4-6 4 2zM460 207l1 4-2 0-5 19-3 1-3-1-1-7 2-3 0-8 6-3 3-5zM647 208l4 2 2 8 5 3 1 4 2 0 5 7 1 4-1 7-7 13-6 2-3-2-3 2-6-2-2-4-3-1 0-2-2 2 2-5-4 4-3-5-6-2-11 1-5 4-7 0-7 2-3-2 2-4-3-7-2-5 1 1-1-2 1 2-1-4 1-5 0 1 5-4 9-2 4-6 2 1-1-1 4-5 3 0 5 2 2-5 4-1-1-1 1-1 6 2 2 0 1 1-3 5 9 5 3-5 1-8 2 0zM609 200l-2 0 1-1 4-2 3 0zM577 194l5-1 9 4-10-1-10-2 1-2zM664 191l-5 2-2-2 3-1 2 1 2-3zM621 186l1 2-5-1-1 0 0-1zM628 182l1 4 2 1 6-4 12 5 6 4-1 3 3 3 5 3-6-1-7-5-4 4-7-3-3 1 2-2-1-4-9-4-1 1-2-2 3-2-3 0-3-2 4-1zM610 177l-3 3-7 0 2 3 5-2-4 3 3 7-2 0 1-2-2 0-1-4-1 1 0 5-2 0 0-4-1-1 2-7 2-2zM617 178l0 4-2-1 0-5zM572 192l-3 0-4-4-8-12-6-6 0-1 4 1 13 10-1 1 5 5zM596 176l2 2-2 0-4 10-2 0-3-2-7 0-2-7 1-3 2 1 5-3 7-8 5 3-3 5zM613 163l0 3-1 1 0-2-1 1 0 3-3-1-1-4-1 1-2 1 1-2 6-2 0-2zM522 168l-1 0-1-2 0-6 2 1 2 4zM608 159l-2 3-1-1 1-2 2-1zM603 143l1 0 1 3-2 2 0 3 5 1 0 3-1-1-6-2 1-1-2-1 0-3 1 1 0-5zM215 140l5 1 3 2-5 0-1 2-6-2 4 0-2-2zM581 143l-4 0 0-2 3-1 2 1zM201 134l11 5-8 1 2-1-5-2-5-2-6 1 5-2zM602 134l-1 2-1-2 1-3 3-1zM629 112l-1 2-3 0 1-2zM391 104l-1 3-2-1-3-2zM378 98l1 4-2 0-1-4zM642 106l-1 4-7 1-2 2-2-2-8 1 2 2-3 4-2-5 6-4 6 0 2-4 2 1 4-2 2-6 2-1 1 3zM648 92l3-1 0 2-5 3-3-1-1 2-2 0 0-2 3-2 1-4zM113 83l-4-1-6-4 5 1zM248 79l-2 1 2 0 6 3 0 4-2-1 0-2-3 2-2-1-6 0 4-6 3-2zM95 72l2 0-1 2 2 2-2-1-2-3zM647 79l2 3-3-1-1 3 2 4-2-1-1 1 0-7-1-5 0-3 2-1-1 0zM346 75l-6 1 2-2-1-2 4-2 4 1zM54 66l-3 0 1-2 4 1zM354 63l-2 2 4 0-2 3 2 0 5 6 2 1 0 2-15 3 5-3-4-1 3-1-1-2 3 0 0-1-4-2 0-2-1 1-1-3 2-3zM190 49l10 4-5 0-1-1-5 2-3-1 2-4zM331 47l0 1 2 2-10 3-9-1 2-1-4-1 4 0-5-1 2-2 6 2zM208 46l-2-1 2-2 2 1zM0 42l10 4 1 1 0-1 5 0 4 2-5 1-1 2-11-2 0-1-3 0 1 1-1 1zM720 50l-5 1 4 3-1 1-11 2-6 3-3-1-11 1-3 4 2 1 0 3-3 1 1 1-3 1-1 3-3 0-3 4-3-9 1-3 15-8 2-3-9 4-1-3-6 1-5 3 2 2-7 0 0-1-3 0-16 1-14 9 6 1 4 0 3 4-3 7-4 4-6 6-3 1-2-1-10 7 4 6-1 4-5 1-1-4 2-1-5-2 2-3-2-1-7 2 2-3-1-1-7 4-1 1 3 2 7 0 0 1-7 4 6 7-1 2 1 1-1 4-6 7-5 3-10 3-1 2-1 0 0-2-3 0-5 3-1 2 7 7 1 4-1 4-8 6 0-3-3-1-2-3-3-1 0-2-2 0-2 9 8 7 2 8-5-3-3-7-3-4 0 1 1-7-4-11-3 3-3-1 1-4-6-10-2 0 0 2-7 1-1 3-9 7-3 1-1 11-5 5-8-16-2-11-4 1-8-9-10 1-8-1-2-3-4 1-6-3-3-4-4 0 6 10 0-2 1 0 1 4 4 0 5-5 1 5 6 3-4 5-1 2-4 4-6 1-1 2-7 3-10 3-2-9-7-9-1-4-8-9 1-3-2 4-3-5 6 14 3 2 1 7 4 5 8 7-2 2 4 2 13-3 0 3-7 13-14 13-3 4 0 8 3 5 1 7-2 3-10 8 1 8-6 3 0 6-5 5-8 6-7 0-6 2-3-2 0-5-6-9-1-10-5-8 0-7 3-5-1-7-2-7-6-8 2-8-3-4-3 1-2 0-3-4-4 0-9 4-5-1-7 1-9-6-5-7-3-2-2-5 3-7-2-8 5-9 10-7 0-5 5-3 2-4 8 2 7-3 16-2 3 1-1 6 17 7 2-1 0-2 3-2 15 4 4-1 6 1 4-7 0-4-7 1-10-1-3-6 6-3 9-2 10 2 4 0 2-2-10-6 5-5-8 2 3 3-5 1-3-2 2-1-6-1-3 3-3 5 3 3-5 2-3-2-3 1 2 1-1 0-3-1 3 6-2-1 0 3-1 0-6-8 0-2-13-8-1 0 0 3 12 8-3-1 0 3-2 2-1-4-13-9-5 3-7 0 0 2-4 2-3 3 1 2-4 4-7 1-2-2-5 0-1-12 3-1 12 0 1-1 1-4-7-4 0-1 6 0-1-3 2 1 5-1 0-2 5-1 1-3 7-1 2-1-2-3 1-3 4-1 0 1 1 1-3 2 3 3 3-1 3 1 7-2 4 1 4-1 0-5 5 1 1-3-2-1 11-2-2-1-10 1-3-1 0-5 8-4-3-2-4 1-1 2-7 4-2 2 4 3-4 3-2 5-6 1-5-8-4 2-6 0-1-7 28-16 18-2 7 1-3 1 2 1 2-1 17 4 1 2-2 1-14 0 4 1 0 3 4 1-1-2 1 0 5 1 2-1-1-1 4-2 4 1 1-2-2-3 6 1 1 1-3 1 2 1 14-5 2 0-2 2 11-2 2 1 2-1-2-1 1-1 16 4 1-1-4-2-1-3 7-4 6 2-2 1 2 2-1 3 2 1-4 4 2 1 5-4-1-1 1-1-3-1 2-2-3-2 4-1-1-2 2 1 0 2 2 1-1-2 3-1 8 2-2-4 13-1-2-1 2-1 28-3 7-2 5 2 8 0 6 1-9 4 27 2 1-1 7 0 3 1 1 1-1 1 6 2 2-2 15 1-2-2 3-1 18 2 7 2 12 0 4 3 14 0 3 2 3-1-2-1 1-1 16 1 3 1zM458 97l3 2-2 1-1 2 0 3 7 2 3-1-2-8 3 0-2-2-1 2-1-4-4-3 5-2 0-1 0-2-4 0-9 5zM169 42l-6 0-3-1 2 0 2-1zM179 41l0 2 3-2 3 5 4-4 0-2 6 1 2 1-1 2 1 1-4 2-5 0-3 3-11 6-3 6 3 0 1 4 20 4 1 3 4 5 3-3-3-4 7-4-4-5 2-2-1-5 8 0 9 3 0 4 4 2 6-5 6 7-1 1 9 4 3 2 1 3-9 4-13 0-9 6 12-4 2 1-2 1 1 4 6 0 2-2 1 2-11 5-1 0 0-2 3-2-5 1-7 4 1 3-7 1 3 0-4 0-2 4-1-1 1 2-2 3-1-4 0 2-1 0 3 5-12 8 3 9-1 4-2-2-3-6-2-2-10-1 0 2-2 1-8-1-5 2-2 2-1 10 3 6 4 3 5-1 2-2 1-3 7-1-4 11 8 0 3 1-1 9 5 4 4-1 5 2 4-5 6-3 2 1-2 1 1 5 1-2-1-2 3-2 4 3 6 1 6-1-1 0 0 1 11 8 6 0 5 4 3 5-1 3 4 0 0 2 1-1 6 2 1 2 9 1 9 4 2 5-1 3-7 8-2 10-3 8-2 2-11 4-3 7-10 12-4 1-5-2 3 6-4 3-7 1 1 3-1 1-5 0 0 2 3 1-3 2-1 3-4 1 0 2 4 1-7 7 2 4-6 1-1 2-8-5 0-6 3-3-3-1 2-5 3 1 1-4-2-1 0 3-2-1 3-7-1-5 4-9 3-25-3-5-9-6-8-15-3-2 0-3 3-4-2-1 0-2 8-10-2-9-3-1-3 4-9-6 0-2-4-5-7-1-7-4-4 1-14-6-4-3-1-6-7-5 0-2-5-5-4-5-2-1 1 4 10 13-1 1-4-3-1-3-5-3 2-2-3-2-4-7-6-3-8-12 1-10-1-5 3 0 1 2-1-4-9-4-1-3-2-1-10-10-26-6-2 1 0 1-7 2 2-5-7 4 1 1-1 2-9 4-13 3 15-6 1-3-10 1 0-2-4-1-4-3 3-3 7-2-1-1 1-1-8 1-6-2 7-2 6 1-11-5 10-4 11-2 40 5 15-2 2-1 4 2 3-1 0 1 6-1 13 2 2 1-3 1 11 0 2 1 2-1-2-1 2 0 4-1 9 3 6-1 0-1 2 0 3 1 0 1 4-3-5-2 0-2 3-2 4 1 3 3-2 1zM132 34l-1 1 7 0 2-1 4 3 1-1-2-2 6 1 2 3 7 3-3 0 0 1-9 0-13 1-5-1-3-2 10-1-11 0-1-1 5-1-7 0 3-2zM207 34l-7 0-2-1 1-1zM187 34l1 1 7-3 4 3-1 1 6-2 8 3 4 0 8 3 2 2-4 1 14 3-4 4-5-3-3 0 0 2 7 4-1 2-8-2 6 3-10-2-8-3-7 0 1-2 8 0 2-4-12-5-19-1-2-1 2 0-3 0 0-2 3-3 5-1zM159 32l7 1-2 1 3 1 0 2-4 0-8-2 4 0-2-2zM174 34l-5 2-1-2 1-2 10 0zM119 37l-5 1-6-2 4-3-2-2 7 0 12 2-7 2zM173 30l-4 1-3-1 1-1zM650 29l-1 1-11 1-4-2 4-1zM163 27l2 0-1 3-6 0 0-1-3 0 0-2zM144 28l4 0-1 2-14 1 3-1-9 0-2 0 4-3 13 2-3-2zM475 39l-8-1-4-2 9-5-1-1 11-3 16 0-21 4-6 4 0 2zM171 26l11 3 16 0 2 0-1 2-24-1-3-3-6-1zM128 25l-2 2-9 1-3 0 4-2zM409 24l-4 1-4 0 2-1-1-1zM160 23l-8 0-3-2 4 1zM570 23l-11 1 5-3zM397 21l6 1-5 1-4 3-8-2-5-3zM411 19l4 1-3 1-15-1-2-1 6 0zM462 19l-7 1-5-1zM560 22l-10 0-8-3 10-2 8 3zM186 21l2 0-10 3-10-3-1-1 4-2 4-1zM223 14l13 1-11 2 4 0-11 3-12 1 3 1-1 0 1 1-9 3 4 0-5 2-18-1 3-1-1-2 7 1-6-2 6-2-4-2 10 0-11 0-8-3 24-2zM306 13l12 2-21 1 17 0 2 1-2 1 14-2 8 1-16 3 5 0-4 2 0 3 2 1-6 1 3 1 1 2-2 0 2 1-8 2 2 3-5-1 6 2 0 2-3 0-4-2 1 1-3 2 8 0-35 9-2 4-4 2 1 1-2 4-6-2-5-1-9-9 0-2-1 0 6-6-7 1 0-3 6 1-9-2 3-2-6-4-8-3-14 0-6-2 9-1-12-2 15-2-5-1 15-4 20-1 12 2-5-2 7-1z';
const TURN = Math.PI * 2, RAD = Math.PI / 180;
const LEAN = 23.4 * RAD;  // the axis leans as the Earth's does
const NOD = 16 * RAD;     // and the north comes a little towards you
const COAST = 1.1;        // seconds a push takes to die away to a third
const FASTEST = 9;        // radians a second
const HELLO = 2.6;        // the first time it is seen it comes round to its pin
const options = JSON.parse(document.getElementById('plugin-options')?.textContent || '{}').globe || {};
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** The map as pixels: sea, land and a fine net of lines. */
function paintMap(width, sea, land) {
  const sheet = Object.assign(document.createElement('canvas'), { width, height: width / 2 });
  const pen = sheet.getContext('2d', { willReadFrequently: true });
  pen.scale(width / 720, width / 720);
  pen.fillStyle = sea; pen.fillRect(0, 0, 720, 360);
  pen.strokeStyle = 'rgba(234, 240, 230, .2)'; pen.lineWidth = 1.2;
  pen.beginPath();
  for (let x = 0; x <= 720; x += 60) { pen.moveTo(x, 30); pen.lineTo(x, 330); }
  for (let y = 60; y <= 300; y += 60) { pen.moveTo(0, y); pen.lineTo(720, y); }
  pen.stroke();
  pen.fillStyle = land; pen.fill(new Path2D(LAND), 'evenodd');
  const map = pen.getImageData(0, 0, width, width / 2).data;
  // Some browsers scramble what a page reads back. Then the fallback stays. The middle of the Congo is one colour.
  const at = (y, x) => [...map.slice((y * width + x) * 4, (y * width + x) * 4 + 3)], spot = Math.round(95 / 360 * width);
  const one = at(spot, Math.round(200 / 360 * width)), two = at(spot, Math.round(201 / 360 * width));
  if (!map[3] || one.some((c, i) => Math.abs(c - two[i]) > 8)) throw new Error('the map cannot be read back');
  return map;
}

/** A ball that shows the map from any side. `paint(spin)` draws it; `find` says where a place is. */
function makeBall(canvas, size, sea, land) {
  const MAP = 1024, map = paintMap(MAP, sea, land), pen = canvas.getContext('2d');
  canvas.width = canvas.height = size;
  const r = size / 2 - 1, count = size * size, image = pen.createImageData(size, size), out = image.data;
  const col = new Float32Array(count), row = new Float32Array(count), cover = new Uint8Array(count);
  const shade = new Float32Array(count);
  const [sl, cl, sn, cn] = [Math.sin(LEAN), Math.cos(LEAN), Math.sin(NOD), Math.cos(NOD)];
  const dim = (light) => .42 + .58 * Math.min(1, Math.max(0, (light + .28) / .5));

  for (let i = 0; i < count; i++) {
    let x = (i % size + .5 - size / 2) / r, y = (size / 2 - Math.floor(i / size) - .5) / r;
    const far = Math.hypot(x, y);
    cover[i] = Math.round(255 * Math.min(1, Math.max(0, (1 - far) * r + .5)));
    if (!cover[i]) continue;
    if (far > .9995) { x *= .9995 / far; y *= .9995 / far; }
    const z = Math.sqrt(1 - x * x - y * y);
    shade[i] = dim(x * -.5 + y * .55 + z * .67); // light from the upper left
    const ax = x * cl - y * sl, up = x * sl + y * cl;  // undo the lean
    const ay = up * cn + z * sn, az = z * cn - up * sn; // undo the nod
    row[i] = Math.min(MAP / 2 - 1.001, (.5 - Math.asin(Math.max(-1, Math.min(1, ay))) / Math.PI) * MAP / 2);
    col[i] = (Math.atan2(ax, az) / TURN + .5) * MAP;
  }

  return {
    r: r / size,
    paint(spin) {
      const shift = (((-spin / TURN) % 1) + 1) * MAP;
      for (let i = 0; i < count; i++) {
        if (!cover[i]) continue;
        const u = col[i] + shift, u0 = Math.floor(u), fu = u - u0, v0 = Math.floor(row[i]), fv = row[i] - v0;
        const a = (v0 * MAP + u0 % MAP) * 4, b = (v0 * MAP + (u0 + 1) % MAP) * 4, down = MAP * 4;
        for (let c = 0; c < 3; c++) {
          const top = map[a + c] * (1 - fu) + map[b + c] * fu, low = map[a + down + c] * (1 - fu) + map[b + down + c] * fu;
          out[i * 4 + c] = (top * (1 - fv) + low * fv) * shade[i];
        }
        out[i * 4 + 3] = cover[i];
      }
      pen.putImageData(image, 0, 0);
    },
    /** Where a place stands on the picture, from the middle in shares of its width; `z` is above 0 on the near side. */
    find({ lat, lon }, spin) {
      const a = lon * RAD + spin, ax = Math.cos(lat * RAD) * Math.sin(a), ay = Math.sin(lat * RAD), az = Math.cos(lat * RAD) * Math.cos(a);
      const up = ay * cn - az * sn, z = ay * sn + az * cn;
      return { x: (ax * cl + up * sl) * r / size, y: -(up * cl - ax * sl) * r / size, z };
    },
  };
}

function globe(spot) {
  const [lat, lon] = spot.dataset.globe.split(',').map(Number), home = { lat, lon };
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new Error(`data-globe needs "latitude, longitude", not "${spot.dataset.globe}"`);
  const name = spot.dataset.globeLabel || spot.textContent.trim().replace(/\s+/g, ' ');
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'globe', title: name });
  button.setAttribute('aria-label', name);
  button.innerHTML = '<svg viewBox="0 0 150 190" aria-hidden="true"><path d="M42 178h66l-6-12H48z" fill="#C98F2B"/><path d="M71 138h8v30h-8z" fill="#C98F2B"/><path d="M36 180h78v7H36z" fill="#E9B44C"/><path d="M36 180h78v2H36z" fill="#F5D48A"/><path d="M100.400 17.300A64 64 0 0 1 49.600 134.700" fill="none" stroke="#E9B44C" stroke-width="6" stroke-linecap="round"/><circle cx="98" cy="22.900" r="4.500" fill="#F5D48A"/><circle cx="52" cy="129.100" r="4.500" fill="#C98F2B"/></svg><canvas></canvas><i class="globe-pin"></i>';
  const canvas = button.querySelector('canvas'), pin = button.querySelector('.globe-pin'), before = [...spot.childNodes];
  spot.replaceChildren(button);
  let ball;
  try {
    const wide = canvas.clientWidth || 118;
    ball = makeBall(canvas, Math.round(wide * Math.min(2.5, Math.max(1.5, devicePixelRatio || 1))), spot.dataset.globeSea || options.sea || '#1D6672', spot.dataset.globeLand || options.land || '#EAD9A0');
  } catch (error) { spot.replaceChildren(...before); throw error; }

  const rest = -(home.lon + 6) * RAD;
  let spin = still.matches ? rest : rest - HELLO * COAST, speed = 0, fresh = true, frame = 0, last = 0, held = null, dragged = false;

  function draw() {
    ball.paint(spin);
    const at = ball.find(home, spin), wide = canvas.clientWidth;
    pin.style.translate = `${(at.x * wide).toFixed(2)}px ${(at.y * wide).toFixed(2)}px`;
    pin.style.opacity = Math.min(1, Math.max(0, at.z * 9)).toFixed(2);
  }
  function roll(now) {
    frame = 0;
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
    if (!held) { spin += speed * COAST * (1 - Math.exp(-dt / COAST)); speed *= Math.exp(-dt / COAST); }
    if (Math.abs(speed) < .012) speed = 0;
    draw();
    if (speed && !held) frame = requestAnimationFrame(roll);
  }
  const wake = () => { fresh = false; if (!frame) { last = performance.now(); frame = requestAnimationFrame(roll); } };
  const push = (by) => {
    if (still.matches) spin += Math.sign(by) * 30 * RAD;
    else speed = Math.max(-FASTEST, Math.min(FASTEST, speed + by));
    wake();
  };

  button.addEventListener('pointerdown', (event) => {
    if (event.button || held) return;
    dragged = false; speed = 0; fresh = false;
    held = { id: event.pointerId, spin, from: event.clientX, top: event.clientY, x: event.clientX, at: event.timeStamp, reach: canvas.getBoundingClientRect().width * ball.r };
  });
  button.addEventListener('pointermove', (event) => {
    if (event.pointerId !== held?.id) return;
    if (!event.buttons) return letGo(event); // it was let go where we couldn't see it
    const over = Math.abs(event.clientX - held.from);
    if (!dragged && (over < 5 || over < Math.abs(event.clientY - held.top))) return; // more down than sideways scrolls the page
    if (!dragged) { dragged = true; button.setPointerCapture(held.id); button.classList.add('held'); }
    const by = (event.clientX - held.x) / held.reach, dt = Math.max(.004, (event.timeStamp - held.at) / 1000);
    spin += by; speed = speed * .4 + by / dt * .6;
    held.x = event.clientX; held.at = event.timeStamp;
    wake();
  });
  function letGo(event) {
    if (event.pointerId !== held?.id) return;
    if (still.matches || !dragged || event.timeStamp - held.at > 90) speed = 0; // it was held still before it was let go
    if (event.type === 'pointercancel') { speed = 0; spin = held.spin; draw(); } // the page took the finger to scroll
    speed = Math.max(-FASTEST, Math.min(FASTEST, speed));
    held = null; button.classList.remove('held');
    if (speed) wake();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, letGo);
  button.addEventListener('pointerleave', (event) => { if (!dragged) letGo(event); });
  button.addEventListener('click', (event) => { if (event.detail && dragged) { dragged = false; return; } push(5); });
  button.addEventListener('keydown', (event) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (way && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); push(way * 1.1); }
  });

  draw();
  if (!still.matches) new IntersectionObserver((seen, watch) => {
    if (!seen.some((entry) => entry.isIntersecting)) return;
    watch.disconnect();
    if (fresh) { speed = HELLO; wake(); }
  }, { threshold: .9 }).observe(button);
}

for (const spot of document.querySelectorAll('[data-globe]')) {
  try { globe(spot); } catch (error) { console.warn('globe:', error.message); }
}
