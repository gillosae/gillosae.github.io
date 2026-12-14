// Paper pages (_layouts/paper.html): section highlighting in the top bar, reading
// progress, tooltips for [data-tip] marks, and copy buttons ([data-copy="#id"]).
(() => {
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // ---- top bar: mark the section being read --------------------------------
  const links = $$('.toc a[href^="#"]');
  const sections = links
    .map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
    .filter(Boolean);
  if (sections.length) {
    const byId = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const setCurrent = (id) => {
      links.forEach((a) => a.removeAttribute('aria-current'));
      const a = byId.get(id);
      if (!a) return;
      a.setAttribute('aria-current', 'true');
      // keep the active link visible in the scrolling list (no page scroll)
      const list = a.closest('ol');
      if (list) {
        const l = a.offsetLeft, r = l + a.offsetWidth;
        if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) {
          list.scrollTo({ left: l - 24, behavior: 'smooth' });
        }
      }
    };
    const pick = () => {
      const y = window.scrollY + window.innerHeight * 0.3;
      let cur = null;
      for (const s of sections) if (s.offsetTop <= y) cur = s.id;
      setCurrent(cur);
    };
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; pick(); progress(); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    pick();
  }

  // ---- reading progress ------------------------------------------------------
  const bar = document.querySelector('.progress span');
  function progress() {
    if (!bar) return;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, window.scrollY / h) : 0})`;
  }
  if (!sections.length) window.addEventListener('scroll', () => requestAnimationFrame(progress), { passive: true });
  progress();

  // ---- tooltips --------------------------------------------------------------
  // Tooltips only repeat or extend what the figure already shows; every value is
  // also printed on the figure or in its table.
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip);
  let tipFor = null;
  const place = (x, y) => {
    const pad = 12, w = tip.offsetWidth, h = tip.offsetHeight;
    let left = x + pad, top = y - h - pad;
    if (left + w > window.innerWidth - 8) left = x - w - pad;
    if (top < 8) top = y + pad + 8;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${top}px`;
  };
  const show = (el, x, y) => {
    const text = el.getAttribute('data-tip');
    if (!text) return;
    if (tipFor !== el) { tip.textContent = text; tipFor = el; }
    place(x, y);
    tip.classList.add('on');
  };
  const hide = () => { tip.classList.remove('on'); tipFor = null; };
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el) show(el, e.clientX, e.clientY); else if (tipFor) hide();
  }, { passive: true });
  document.addEventListener('pointerleave', hide);
  window.addEventListener('scroll', () => { if (tipFor && !tipFor.matches(':focus')) hide(); }, { passive: true });
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    show(el, r.left + r.width / 2, r.top);
  });
  document.addEventListener('focusout', hide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });

  // ---- wide tables and figures -----------------------------------------------
  // When one is wider than the screen, say so under it, and make it a focusable
  // region so it can be scrolled from the keyboard. Code blocks get the keyboard
  // access but no note.
  const scrollers = $$('.table-wrap, .scroll-x, pre:not([aria-hidden="true"])');
  const markScrollers = () => scrollers.forEach((el) => {
    const over = el.scrollWidth > el.clientWidth + 2;
    const isCode = el.tagName === 'PRE';
    let note = el.nextElementSibling;
    if (!isCode && (!note || !note.classList.contains('scroll-note')) && over) {
      note = document.createElement('p');
      note.className = 'scroll-note';
      note.setAttribute('aria-hidden', 'true');
      note.textContent = 'Scroll sideways to see all of it →';
      el.after(note);
    }
    if (note && note.classList.contains('scroll-note')) note.hidden = !over;
    if (over) {
      el.setAttribute('tabindex', '0');
      if (!el.hasAttribute('role')) {
        const cap = el.closest('figure')?.querySelector('figcaption b');
        el.setAttribute('role', 'region');
        el.setAttribute('aria-label', cap ? cap.textContent.replace(/\.$/, '') : isCode ? 'Code' : 'Wide content');
      }
    } else {
      el.removeAttribute('tabindex');
    }
  });
  markScrollers();
  window.addEventListener('resize', () => requestAnimationFrame(markScrollers));
  if (document.fonts) document.fonts.ready.then(markScrollers);

  // ---- copy buttons ----------------------------------------------------------
  $$('[data-copy]').forEach((btn) => {
    const target = document.querySelector(btn.getAttribute('data-copy'));
    if (!target) return;
    const label = btn.querySelector('.label') || btn;
    const idle = label.textContent;
    const status = btn.parentElement.querySelector('[role="status"]');
    btn.addEventListener('click', async () => {
      const text = target.innerText.trim();
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (err) {
        const sel = window.getSelection(), range = document.createRange();
        range.selectNodeContents(target); sel.removeAllRanges(); sel.addRange(range);
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        sel.removeAllRanges();
      }
      label.textContent = ok ? 'Copied' : 'Press ⌘C';
      if (status) status.textContent = ok ? 'Citation copied to the clipboard.' : 'Copy failed; select the text and copy it.';
      setTimeout(() => { label.textContent = idle; }, 1600);
    });
  });
})();
