/* Navigation, theme toggle and scroll reveal. No dependencies. */
(function () {
  'use strict';

  /* ---------- Theme toggle ---------- */

  var STORAGE_KEY = 'portfolio-theme';
  var ORDER = ['system', 'light', 'dark'];
  var STATE_LABEL = {
    system: 'Tema sistem',
    light: 'Tema terang',
    dark: 'Tema gelap'
  };
  var NEXT_LABEL = {
    system: 'Ganti ke tema terang',
    light: 'Ganti ke tema gelap',
    dark: 'Ikuti tema sistem'
  };
  var toggle = document.getElementById('theme-toggle');
  var icons = toggle ? toggle.querySelectorAll('[data-theme-icon]') : [];
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function readTheme() {
    try {
      var value = localStorage.getItem(STORAGE_KEY);
      return ORDER.indexOf(value) === -1 ? 'system' : value;
    } catch (e) {
      return 'system';
    }
  }

  var theme = readTheme();

  function resolveTheme(value) {
    return value === 'system' ? (systemDark.matches ? 'dark' : 'light') : value;
  }

  function applyTheme(value, persist) {
    theme = value;
    var resolved = resolveTheme(value);
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, value); } catch (e) {}
    }
    if (toggle) {
      toggle.setAttribute('aria-label', STATE_LABEL[value] + '. ' + NEXT_LABEL[value]);
    }
    icons.forEach(function (icon) {
      // SVGElement has no `hidden` property, so set the attribute directly.
      if (icon.getAttribute('data-theme-icon') === value) {
        icon.removeAttribute('hidden');
      } else {
        icon.setAttribute('hidden', '');
      }
    });
  }

  if (toggle) {
    applyTheme(theme, false);
    toggle.addEventListener('click', function () {
      var next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
      applyTheme(next, true);
    });
  }

  // Single owner of the OS-preference listener, on every page. `theme` is
  // kept fresh by applyTheme, so a manual choice is never overwritten.
  systemDark.addEventListener('change', function () {
    if (theme === 'system') applyTheme('system', false);
  });

  /* ---------- Mobile navigation ---------- */

  var menuButton = document.getElementById('menu-toggle');
  var sheet = document.getElementById('nav-sheet');

  function setMenu(open) {
    if (!menuButton || !sheet) return;
    sheet.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    document.body.classList.toggle('nav-open', open);
  }

  if (menuButton && sheet) {
    menuButton.addEventListener('click', function () {
      setMenu(sheet.hidden);
    });

    sheet.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !sheet.hidden) {
        setMenu(false);
        menuButton.focus();
      }
    });
  }

  /* ---------- Scroll reveal ---------- */

  var reveals = document.querySelectorAll('.reveal');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    // Mark what is already on screen before dropping the no-js class, so
    // nothing flashes hidden. If this script never runs, no-js keeps the
    // content visible.
    reveals.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('is-visible');
    });

    var groups = new WeakMap();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var parent = el.parentElement;
        var index = groups.get(parent) || 0;
        el.style.setProperty('--reveal-delay', Math.min(index, 3) * 60 + 'ms');
        groups.set(parent, index + 1);
        el.classList.add('is-visible');
        observer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

    reveals.forEach(function (el) { observer.observe(el); });
  }

  document.documentElement.classList.remove('no-js');

  /* ---------- Footer year ---------- */

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
