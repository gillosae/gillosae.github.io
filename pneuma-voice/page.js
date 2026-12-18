/* page.js — typeset the formulas, show chart tooltips on hover and keyboard focus, keep the section nav in step. */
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
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'svg', 'audio'],
        throwOnError: false
      });
    } catch (e) { if (window.console) console.error(e); }
  }

  function tips() {
    var tip = document.createElement('div');
    tip.className = 'tip';
    tip.hidden = true;
    tip.setAttribute('role', 'status');
    document.body.appendChild(tip);
    function show(el, x, y) {
      tip.textContent = el.getAttribute('data-tip');
      tip.hidden = false;
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var left = Math.min(Math.max(8, x + 14), window.innerWidth - w - 8);
      var top = y + 18 + h > window.innerHeight ? y - h - 12 : y + 18;
      tip.style.left = left + 'px';
      tip.style.top = Math.max(8, top) + 'px';
    }
    function hide() { tip.hidden = true; }
    var marks = document.querySelectorAll('.chart [data-tip]');
    Array.prototype.forEach.call(marks, function (el) {
      el.addEventListener('pointermove', function (ev) { show(el, ev.clientX, ev.clientY); });
      el.addEventListener('pointerleave', hide);
      el.addEventListener('focus', function () {
        var r = el.getBoundingClientRect();
        show(el, r.left + r.width / 2, r.top + r.height / 2);
      });
      el.addEventListener('blur', hide);
    });
    window.addEventListener('scroll', hide, { passive: true });
  }

  function navSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.topnav ol a'));
    if (!links.length || !window.IntersectionObserver) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var current = null;
      links.forEach(function (a) { var id = a.getAttribute('href').slice(1); if (visible[id] && !current) current = id; });
      links.forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('href').slice(1) === current)); });
    }, { rootMargin: '-56px 0px -55% 0px' });
    links.forEach(function (a) { var s = document.getElementById(a.getAttribute('href').slice(1)); if (s) io.observe(s); });
  }

  function oneAudio() {
    document.addEventListener('play', function (ev) {
      var all = document.querySelectorAll('audio');
      Array.prototype.forEach.call(all, function (a) { if (a !== ev.target) a.pause(); });
    }, true);
  }

  function start() { math(); tips(); navSpy(); oneAudio(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}());
