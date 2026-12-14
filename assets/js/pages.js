---
---
// Ctrl+T (macOS) or Ctrl+K (anywhere) opens a list of every page on the site.
//
// Jekyll renders this file: the list below is filled in at build time from
// site.pages (the markdown pages) and every published .html file (the
// standalone apps), so a new page shows up without touching this file.
// Titles for the apps and pages to leave out live in _data/pages.yml.
//
// _layouts/default.html loads it for the Jekyll pages; each standalone app
// loads it with <script src="/assets/js/pages.js" defer></script>.
(() => {
  if (window.__sitePages) return;
  window.__sitePages = true;

  const pages = [
    {%- for p in site.pages -%}
      {%- comment -%}
        Go by the source file, not the URL: permalink /:slug.html gives pages
        URLs like /aib. This keeps .md/.html and drops main.scss, feed.xml, ...
      {%- endcomment -%}
      {%- assign u = p.url | replace: 'index.html', '' -%}
      {%- assign ext = p.name | split: '.' | last -%}
      {%- if ext == 'md' or ext == 'markdown' or ext == 'html' -%}
        {%- unless p.name contains '404' or site.data.pages.hide contains u -%}
          {%- assign t = p.title | default: site.data.pages.titles[u] -%}
          {%- if u == '/' -%}{%- assign t = t | default: site.title -%}{%- endif -%}
    { url: {{ u | jsonify }}, title: {{ t | strip | jsonify }} },
        {%- endunless -%}
      {%- endif -%}
    {%- endfor -%}
    {%- for f in site.static_files -%}
      {%- if f.extname == '.html' -%}
        {%- assign u = f.path | replace: 'index.html', '' -%}
        {%- unless f.path contains '/dist/' or f.path contains '/node_modules/' or site.data.pages.hide contains u -%}
    { url: {{ u | jsonify }}, title: {{ site.data.pages.titles[u] | jsonify }} },
        {%- endunless -%}
      {%- endif -%}
    {%- endfor -%}
  ].sort((a, b) => (a.url === '/' ? -1 : b.url === '/' ? 1 : a.url.localeCompare(b.url)));

  // GitHub Pages serves /aib.html at /aib too, and /countdown/ as /countdown/index.html.
  const norm = (u) => u.replace(/(index)?\.html$/, '').replace(/\/$/, '');
  const here = norm(location.pathname);
  const width = Math.max(...pages.map((p) => p.url.length));

  let dialog, input, list, status;
  let shown = [];
  let sel = 0;

  function build() {
    const host = document.createElement('div');
    host.id = 'site-pages';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        dialog {
          box-sizing: border-box;
          width: min(40rem, calc(100vw - 2rem));
          max-height: min(32rem, calc(100vh - 16vh - 2rem));
          margin: 12vh auto auto;
          padding: 0;
          border: 1px solid #000;
          background: #fff;
          color: #000;
          font: 16px/1.4 Menlo, Monaco, Consolas, "Courier New", monospace;
        }
        dialog[open] { display: flex; flex-direction: column; }
        dialog::backdrop { background: rgb(0 0 0 / 0.2); }
        input {
          all: unset;
          box-sizing: border-box;
          width: 100%;
          padding: 0.7rem 1rem 0.7rem calc(1rem + 2ch);
          border-bottom: 1px solid #000;
        }
        input::placeholder { color: #888; }
        ul { list-style: none; margin: 0; padding: 0.4rem 0; overflow-y: auto; }
        a {
          display: flex;
          gap: 1ch;
          padding: 0.15rem 1rem;
          color: blue;
          text-decoration: none;
          white-space: nowrap;
        }
        a::before { content: ""; flex: none; width: 1ch; }
        /* the second content adds what screen readers say for the "*";
           browsers without that syntax drop it and keep the first */
        a[aria-current]::before { content: "*"; content: "*" / "current page:"; color: #000; }
        .u { flex: none; width: ${width + 1}ch; }
        .t { color: #000; overflow: hidden; text-overflow: ellipsis; }
        [aria-selected="true"] a { background: yellow; }
        .none { padding: 0.15rem 1rem 0.15rem calc(1rem + 2ch); color: #888; }
        /* read by screen readers only: out of flow, clipped to nothing */
        .sr {
          position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
          overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap;
        }
        /* the site's own dark mode is invert(1) on body; this sits outside body */
        @media (prefers-color-scheme: dark) { dialog { filter: invert(1); } }
      </style>
      <dialog aria-label="Pages">
        <input type="text" role="combobox" aria-label="Filter pages" aria-controls="list"
               aria-expanded="true" aria-autocomplete="list" autocomplete="off" spellcheck="false">
        <ul id="list" role="listbox" aria-label="Pages"></ul>
        <div class="sr" role="status"></div>
      </dialog>`;
    // Outside body: a filter on body (the theme's dark mode) would otherwise
    // invert this a second time.
    document.documentElement.append(host);

    dialog = root.querySelector('dialog');
    input = root.querySelector('input');
    list = root.querySelector('ul');
    status = root.querySelector('[role="status"]');
    input.placeholder = `${pages.length} pages`;

    // Keystrokes typed in here must not reach the page's own shortcuts
    // (hanasu records on Space, taberu answers on Space/Enter, ...).
    for (const type of ['keydown', 'keypress', 'keyup']) {
      dialog.addEventListener(type, (e) => e.stopPropagation());
    }
    dialog.addEventListener('keydown', onKey);
    input.addEventListener('input', () => {
      sel = 0;
      render();
      // Screen readers hear how many pages are left after each keystroke.
      const n = shown.length;
      status.textContent = n ? `${n} page${n === 1 ? '' : 's'}` : 'no match';
    });
    list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li && +li.dataset.i !== sel) {
        sel = +li.dataset.i;
        mark(false);
      }
    });
    list.addEventListener('click', (e) => {
      if (e.target.closest('a') && !(e.metaKey || e.ctrlKey || e.shiftKey)) dialog.close();
    });
    // The content fills the dialog, so a click that lands on it is on the backdrop.
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  function render() {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    shown = pages.filter((p) => {
      const text = `${p.url} ${p.title || ''}`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
    list.replaceChildren(
      ...shown.map((p, i) => {
        const li = document.createElement('li');
        li.id = `o${i}`;
        li.setAttribute('role', 'option');
        li.dataset.i = i;
        const a = document.createElement('a');
        a.href = p.url;
        a.tabIndex = -1;
        if (norm(p.url) === here) a.setAttribute('aria-current', 'page');
        const u = document.createElement('span');
        u.className = 'u';
        u.textContent = p.url;
        const t = document.createElement('span');
        t.className = 't';
        t.textContent = p.title || '';
        a.append(u, t);
        li.append(a);
        return li;
      }),
    );
    if (!shown.length) {
      const li = document.createElement('li');
      li.className = 'none';
      li.setAttribute('role', 'none'); // a listbox holds options only; the status says it
      li.textContent = 'no match';
      list.append(li);
    }
    mark(true);
  }

  function mark(scroll) {
    list.querySelectorAll('[role="option"]').forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === sel));
    });
    const cur = shown.length ? list.children[sel] : null;
    if (cur && scroll) cur.scrollIntoView({ block: 'nearest' });
    if (cur) input.setAttribute('aria-activedescendant', cur.id);
    else input.removeAttribute('aria-activedescendant');
  }

  function onKey(e) {
    if (e.isComposing) return; // mid-hangul/kana composition: Enter only commits it
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!shown.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
      mark(true);
    } else if (e.key === 'Enter' && shown[sel]) {
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) {
        window.open(shown[sel].url, '_blank', 'noopener');
      } else {
        location.assign(shown[sel].url);
      }
      dialog.close();
    }
  }

  function open() {
    if (!dialog) build();
    input.value = '';
    status.textContent = '';
    sel = 0;
    render();
    dialog.showModal();
    input.focus();
  }

  // Ctrl+T, plus Ctrl+K for Windows/Linux: there the browser keeps Ctrl+T (new
  // tab) for itself and pages never see it. Ctrl, not Cmd, so the browser's
  // Cmd+T/Cmd+K stay as they are on macOS. Capture on window so this runs
  // before any page's own key handling.
  const is = (e, k) => e.code === `Key${k.toUpperCase()}` || (e.key || '').toLowerCase() === k;
  window.addEventListener(
    'keydown',
    (e) => {
      if (!e.ctrlKey || e.metaKey || e.altKey) return;
      if (!is(e, 't') && !is(e, 'k')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (dialog && dialog.open) dialog.close();
      else open();
    },
    true,
  );
})();
