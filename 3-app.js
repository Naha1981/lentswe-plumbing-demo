/* Lentswe Plumbing — demo build
   One progress value drives the whole hero: 0 at the top of the
   scene, 1 when it has scrolled through. Everything else is a
   pure function of that number, so a dropped frame costs nothing. */

(function () {
  'use strict';

  var scene = document.getElementById('scene');
  var stage = document.getElementById('stage');
  var layers = Array.prototype.slice.call(document.querySelectorAll('.layer'));
  var copies = Array.prototype.slice.call(document.querySelectorAll('.copy'));
  var water = document.getElementById('water');
  var wipe = document.getElementById('wipe');
  var bar = document.getElementById('bar');
  var nav = document.getElementById('nav');
  var hint = document.getElementById('scrollhint');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var WIPE1 = 0.435, WIPE2 = 0.875;      /* swap points, hidden by the wipe */
  var INK = '#0d2b36', BONE = '#f0ece3';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function bell(x, c, w) {
    var d = Math.abs(x - c) / w;
    return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(d * Math.PI);
  }

  var ticking = false, lastP = -1;

  function frame() {
    ticking = false;

    var rect = scene.getBoundingClientRect();
    var span = scene.offsetHeight - window.innerHeight;
    var p = span > 0 ? clamp(-rect.top / span, 0, 1) : 0;

    if (Math.abs(p - lastP) < 0.0004) return;
    lastP = p;

    /* which scene is on top: it flips at the peak of a wipe, so the
       change is never visible */
    var active = p < WIPE1 ? 1 : p < WIPE2 ? 2 : 3;

    if (!reduce) {
      layers.forEach(function (layer, i) {
        var on = i + 1 === active;
        layer.style.opacity = on ? '1' : '0';
        var img = layer.firstElementChild;
        if (!img) return;
        var lp = on ? clamp((p - (i === 0 ? 0 : i === 1 ? WIPE1 : WIPE2)) / 0.4, 0, 1) : 0;
        img.style.transform =
          'translate3d(0,' + (-3 + lp * 6).toFixed(2) + '%,0) scale(' + (1.09 + lp * 0.05).toFixed(3) + ')';
      });

      /* the water layer: fastest thing on screen, dies at the first swap */
      var wOp = smooth(0.02, 0.1, p) * (1 - smooth(0.3, 0.42, p));
      water.style.opacity = (wOp * 0.92).toFixed(3);
      water.style.transform =
        'translate3d(0,' + ((0.3 - p) * 62).toFixed(2) + '%,0) scale(' + (1.02 + p * 0.6).toFixed(3) + ')';

      /* the two colour wipes */
      var w1 = bell(p, WIPE1, 0.05), w2 = bell(p, WIPE2, 0.055);
      wipe.style.opacity = Math.max(w1, w2).toFixed(3);
      wipe.style.background = w2 > w1 ? BONE : INK;

      /* copy: each block owns a slice of the scroll */
      var o1 = 1 - smooth(0.26, 0.35, p);
      var o2 = smooth(0.5, 0.57, p) * (1 - smooth(0.75, 0.82, p));
      var o3 = smooth(0.89, 0.945, p);
      [o1, o2, o3].forEach(function (o, i) {
        var el = copies[i];
        if (!el) return;
        el.style.opacity = o.toFixed(3);
        el.style.transform = 'translate3d(0,' + ((1 - o) * 22).toFixed(1) + 'px,0)';
        el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
      });
    } else {
      layers.forEach(function (l, i) { l.style.opacity = i === 0 ? '1' : '0'; });
      copies.forEach(function (c, i) { c.style.opacity = i === 0 ? '1' : '0'; });
      copies.forEach(function (c) { c.style.pointerEvents = 'auto'; });
    }

    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (hint) hint.classList.toggle('is-gone', p > 0.04);

    /* the bar goes solid once the hero is behind us */
    var solid = window.scrollY > scene.offsetHeight - window.innerHeight - 120;
    nav.classList.toggle('is-solid', solid);
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { lastP = -1; onScroll(); });
  frame();

  /* ---------------- pick your callout ---------------- */

  var OPTIONS = {
    leak: {
      label: 'Leak or drip',
      desc: 'One fitting, one visit. Most of these are under an hour, and the callout comes off the bill if you go ahead.',
      std: 450, night: 700
    },
    burst: {
      label: 'Burst pipe',
      desc: 'Emergency isolation and repair, day or night. Includes the clean-up and the first metre of replacement pipe.',
      std: 950, night: 1200
    },
    geyser: {
      label: 'Geyser',
      desc: 'Drain, remove, replace and reconnect. Price is for a standard 150 litre unit; a heat pump is quoted separately.',
      std: 6800, night: 7100
    }
  };

  var state = { opt: 'leak', when: 'std' };
  var descEl = document.getElementById('pickdesc');
  var btn = document.getElementById('bookbtn');
  var priceStd = document.getElementById('pricestd');
  var priceNight = document.getElementById('pricenight');

  function rand(n) { return 'R' + n.toLocaleString('en-ZA').replace(/,/g, '\u00a0'); }

  function paint() {
    var o = OPTIONS[state.opt];
    descEl.textContent = o.desc;
    priceStd.textContent = rand(o.std);
    priceNight.textContent = rand(o.night);
    btn.textContent = 'Book this callout — ' + rand(o[state.when]);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (chip) {
    chip.addEventListener('click', function () {
      document.querySelectorAll('.chip').forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      state.opt = chip.dataset.opt;
      paint();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.size'), function (size) {
    size.addEventListener('click', function () {
      document.querySelectorAll('.size').forEach(function (s) {
        var on = s === size;
        s.classList.toggle('is-on', on);
        s.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      state.when = size.dataset.when;
      paint();
    });
  });

  paint();

  /* ---------------- the booking dialog ---------------- */

  var dlg = document.getElementById('book');
  var sumType = document.getElementById('sumtype');
  var sumWhen = document.getElementById('sumwhen');
  var sumPrice = document.getElementById('sumprice');

  function openBook() {
    var o = OPTIONS[state.opt];
    sumType.textContent = o.label;
    sumWhen.textContent = state.when === 'std' ? 'Standard, 07:00 – 17:00' : 'After hours, 17:00 – 07:00';
    sumPrice.textContent = rand(o[state.when]);
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  document.querySelectorAll('[data-open-book]').forEach(function (b) {
    b.addEventListener('click', openBook);
  });
  document.querySelectorAll('[data-close-book]').forEach(function (b) {
    b.addEventListener('click', function () { dlg.close(); });
  });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) dlg.close();
  });

  /* ---------------- question list: one open at a time ---------------- */

  document.querySelectorAll('.q').forEach(function (q) {
    q.addEventListener('toggle', function () {
      if (!q.open) return;
      document.querySelectorAll('.q').forEach(function (other) {
        if (other !== q) other.open = false;
      });
    });
  });
})();
