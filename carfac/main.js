/* main.js — start the figures, typeset the formulas, keep the section nav in step with scrolling. */
(function () {
  'use strict';

  function math() {
    if (typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(document.querySelector('main') || document.body, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        ignoredClasses: ['fig', 'figure-live', 'no-math'],
        throwOnError: false
      });
    } catch (e) { if (window.console) console.error(e); }
  }

  function navSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.topnav ol a'));
    if (!links.length || !window.IntersectionObserver) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var current = null;
      links.forEach(function (a) { var id = a.getAttribute('href').slice(1); if (visible[id] && !current) current = id; });
      links.forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('href').slice(1) === current)); });
    }, { rootMargin: '-56px 0px -55% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  function start() {
    if (window.KIT && window.CARFAC && window.LAB) window.KIT.boot();
    math();
    navSpy();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}());
