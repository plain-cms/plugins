// app-downloads — bring the visitor's own system to the front of the list (browser half).
// The list is complete without this file. Nothing about the visitor is kept or sent.

/** The system a browser says it runs on: mac, windows, linux, android or ios. */
export function systemFrom(agent, touch = 0) {
  if (/Android/.test(agent)) return 'android';
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && touch > 1)) return 'ios'; // an iPad calls itself a Mac
  return /Windows/.test(agent) ? 'windows' : /Macintosh/.test(agent) ? 'mac' : /Linux|X11/.test(agent) ? 'linux' : '';
}

/** Of the systems on offer, the one that fits. An ARM computer takes its own file, and Windows on ARM can run the other one too. */
export function pick(offered, system, arm) {
  if (arm && offered.includes(`${system}-arm`)) return `${system}-arm`;
  if (arm && system === 'linux') return null;
  return offered.includes(system) ? system : null;
}

async function start() {
  const all = [...document.querySelectorAll('.app-downloads')];
  if (!all.length) return;
  const system = systemFrom(navigator.userAgent, navigator.maxTouchPoints);
  let arm = /aarch64|arm64/i.test(navigator.userAgent);
  try { arm ||= (await navigator.userAgentData?.getHighEntropyValues(['architecture']))?.architecture === 'arm'; } catch { /* it stays unknown */ }
  for (const list of all) {
    const items = [...list.children], fits = pick(items.map((li) => li.dataset.system), system, arm);
    const mine = items.filter((li) => fits && li.dataset.system === fits);
    for (const li of mine) li.classList.add('yours');
    list.prepend(...mine);
    if (mine.length === 1) { const link = mine[0].querySelector('a'); link.textContent = list.dataset.download.replace('{system}', () => link.textContent); }
    if (!mine.length && /android|ios/.test(system) && navigator.share) {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'app-send', textContent: list.dataset.send });
      button.addEventListener('click', () => navigator.share({ title: document.title, url: location.href }).catch(() => {}));
      list.before(button);
    }
  }
}

if (typeof document !== 'undefined') start();
