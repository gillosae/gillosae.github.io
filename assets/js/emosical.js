// Emosical page: the emotion wheel (Figure 6). Pointing at a segment lights up its
// branch, from the primary emotion out to the tertiary ones, and names it below the wheel.
// The wheel is also listed in full under the figure, so nothing here is required to read it.
(() => {
  const wheel = document.querySelector('svg.wheel');
  if (!wheel) return;
  const segs = Array.from(wheel.querySelectorAll('.seg'));
  const read = document.querySelector('.wheel-read');
  const name = read.querySelector('b');
  const where = read.querySelector('span');
  const idle = [name.textContent, where.textContent];
  // words that sit on two branches of the wheel
  const twice = {};
  segs.forEach((s) => { (twice[s.dataset.name] = twice[s.dataset.name] || []).push(s); });

  let active = null;
  const set = (seg) => {
    if (seg === active) return;
    active = seg;
    if (!seg) {
      wheel.classList.remove('is-active');
      segs.forEach((s) => s.classList.remove('on'));
      [name.textContent, where.textContent] = idle;
      return;
    }
    const k = seg.dataset.k;
    const same = twice[seg.dataset.name].length > 1 ? twice[seg.dataset.name] : [seg];
    const keys = same.map((s) => s.dataset.k);
    segs.forEach((s) => {
      const sk = s.dataset.k;
      const on = keys.some((key) => key === sk || key.startsWith(sk + '/') || sk.startsWith(key + '/'));
      s.classList.toggle('on', on);
    });
    wheel.classList.add('is-active');
    name.textContent = seg.dataset.name;
    const depth = k.split('/').length;
    if (depth === 1) where.textContent = 'primary emotion';
    else if (same.length > 1) where.textContent = 'on two branches';
    else where.textContent = seg.dataset.path;
  };

  wheel.addEventListener('pointerover', (e) => {
    const seg = e.target.closest('.seg');
    if (seg) set(seg);
  });
  wheel.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(null); });
  document.addEventListener('pointerdown', (e) => { if (!wheel.contains(e.target)) set(null); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(null); });
})();
