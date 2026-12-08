// page-history — swap the snapshot in place when a commit is picked.
// Without JavaScript every commit is a link to its own version page, so this
// is only a shortcut: one fetch of versions.json, then no more page loads.
const root = document.querySelector('[data-page-history]');
if (root) {
  const body = root.querySelector('[data-ph-body]');
  const hashOut = root.querySelector('[data-ph-hash]');
  const dateOut = root.querySelector('[data-ph-date]');
  let versions = null;

  const load = async () => {
    if (!versions) {
      const res = await fetch(root.dataset.pageHistory);
      if (!res.ok) throw new Error(`versions.json: ${res.status}`);
      versions = await res.json();
    }
    return versions;
  };

  const render = (lines) => {
    body.replaceChildren(...lines.map(({ k, s }) => {
      const p = document.createElement('p');
      if (k !== 'p') p.className = k === 'li' ? 'ph-li' : `ph-${k}`;
      p.textContent = s;
      return p;
    }));
  };

  const select = async (item, push) => {
    const hash = item.dataset.hash;
    body.classList.add('ph-loading');
    try {
      const all = await load();
      if (!all[hash]) return false;
      render(all[hash]);
      root.querySelectorAll('.ph-commit.ph-selected').forEach((el) => el.classList.remove('ph-selected'));
      item.classList.add('ph-selected');
      hashOut.textContent = hash;
      dateOut.textContent = item.dataset.date;
      if (push) history.replaceState(null, '', `#v-${hash}`);
      return true;
    } catch {
      return false;
    } finally {
      body.classList.remove('ph-loading');
    }
  };

  root.addEventListener('click', async (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a');
    const item = event.target.closest('.ph-commit');
    if (!item || (link && !link.classList.contains('ph-subject'))) return;
    if (!body.offsetParent) return; // panel hidden (narrow screen): follow the link
    event.preventDefault();
    const ok = await select(item, true);
    if (!ok && link) location.href = link.href; // fall back to the version page
  });

  const fromHash = location.hash.match(/^#v-([0-9a-f]+)$/);
  const start = fromHash && root.querySelector(`.ph-commit[data-hash="${fromHash[1]}"]`);
  if (start && body.offsetParent) select(start, false);
}
