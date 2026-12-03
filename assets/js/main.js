/* MetamorFlor · propuesta nueva. Interacciones.
   - Un solo reloj: el ticker de GSAP. Lenis solo con puntero fino (escritorio).
   - Idioma ES | EN: textos en atributos data-en / data-en-<atributo>; el español se lee del HTML.
   - Con prefers-reduced-motion: sin giro, sin scrub, sin parallax, sin marquee; cambio de idioma con fundido corto.
   - Sin JS o sin GSAP: el contenido sigue visible en su estado final. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var gsap = window.gsap;
  var lenis = null;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }

  /* ---------- Textos que genera el JS ---------- */
  var UI = {
    es: {
      example: 'Ejemplo', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', count: '{n} de {t}',
      status: 'Idioma: español', word: 'Español', visitor: 'visitante', visitors: 'visitantes',
      tileLabel: '{t}, {c}. Ilustración de ejemplo. Ver de cerca',
      wa: 'Hola MetamorFlor, me gustó la pieza «{t}» de su galería y quiero algo parecido.'
    },
    en: {
      example: 'Example', menuOpen: 'Open menu', menuClose: 'Close menu', count: '{n} of {t}',
      status: 'Language: English', word: 'English', visitor: 'visitor', visitors: 'visitors',
      tileLabel: '{t}, {c}. Example illustration. View up close',
      wa: 'Hello MetamorFlor, I liked the “{t}” piece in your gallery and I’d like something similar.'
    }
  };

  /* ---------- Piezas de la galería (ilustraciones de ejemplo, no fotos) ---------- */
  var CAT = {
    flores: ['Flores', 'Flowers'], vinos: ['Vinos', 'Wines'], quesos: ['Quesos', 'Cheeses'],
    sorpresas: ['Sorpresas', 'Surprises'], madre: ['Día de la Madre', 'Mother’s Day'],
    aniv: ['Aniversarios', 'Anniversaries'], cumple: ['Cumpleaños', 'Birthdays'],
    medida: ['A la medida', 'Made to order'], completo: ['Detalle completo', 'The full gift'],
    mesa: ['Mesa', 'Table'], porque: ['Simplemente porque sí', 'Just because']
  };
  var PIECES = [
    ['ramo', 'wine', 'flores', 'Ramo de rosas', 'Bouquet of roses', 'Rosas envueltas en papel crema y atadas con un lazo.', 'Roses wrapped in cream paper and tied with a bow.'],
    ['vino', 'gold', 'vinos', 'Vino y una rosa', 'Wine and a rose', 'Una botella, una copa y una rosa para acompañarlas.', 'A bottle, a glass and a rose to go with them.'],
    ['caja', 'cream', 'sorpresas', 'Caja de rosas', 'Box of roses', 'Rosas reunidas en una caja redonda con cinta dorada.', 'Roses gathered in a round box with a golden band.'],
    ['tabla', 'plum', 'quesos', 'Tabla de quesos', 'Cheese board', 'Quesos, uvas y una rosa, con una copa al lado.', 'Cheeses, grapes and a rose, with a glass alongside.'],
    ['peonia', 'peony', 'madre', 'Peonía abierta', 'Open peony', 'Una flor grande y generosa, con pétalos sueltos alrededor.', 'One large, generous bloom with loose petals around it.'],
    ['brindis', 'wine', 'aniv', 'Brindis', 'A toast', 'Dos copas que se encuentran, para celebrar lo construido juntos.', 'Two glasses meeting, to celebrate what you have built together.'],
    ['tulipanes', 'cream', 'cumple', 'Tulipanes en jarrón', 'Tulips in a vase', 'Tulipanes en un jarrón de vidrio, ligeros y alegres.', 'Tulips in a glass vase, light and cheerful.'],
    ['mariposa', 'gold', 'medida', 'La mariposa', 'The butterfly', 'Una rosa de tallo largo y la mariposa de la casa.', 'A long-stemmed rose and the house butterfly.'],
    ['canasta', 'plum', 'completo', 'Canasta de regalo', 'Gift basket', 'Flores, vino y queso juntos en una canasta.', 'Flowers, wine and cheese together in one basket.'],
    ['centro', 'wine', 'mesa', 'Centro de mesa', 'Centerpiece', 'Un arreglo bajo entre dos velas, para una cena especial.', 'A low arrangement between two candles, for a special dinner.'],
    ['ramo', 'cream', 'flores', 'Ramo color vino', 'Wine-red bouquet', 'Rosas en tonos profundos sobre papel claro.', 'Deep-toned roses on light paper.'],
    ['peonia', 'plum', 'flores', 'Peonía dorada', 'Golden peony', 'Una peonía en tonos crema y oro.', 'A peony in cream and gold tones.'],
    ['vino', 'wine', 'vinos', 'Botella para regalar', 'A bottle to give', 'Un vino seleccionado, listo para regalar con una flor.', 'A selected wine, ready to give with a flower.'],
    ['caja', 'peony', 'sorpresas', 'Caja de rosas claras', 'Box of pale roses', 'Rosas claras en una caja oscura con cinta dorada.', 'Pale roses in a dark box with a golden band.'],
    ['tulipanes', 'plum', 'porque', 'Tulipanes dorados', 'Golden tulips', 'Porque no hace falta una fecha especial.', 'Because you don’t need a special date.'],
    ['tabla', 'gold', 'quesos', 'Tabla para compartir', 'Board to share', 'Quesos y uvas para compartir junto a flores y vino.', 'Cheeses and grapes to share alongside flowers and wine.'],
    ['brindis', 'plum', 'aniv', 'Copas de celebración', 'Celebration glasses', 'Un brindis con pétalos alrededor.', 'A toast with petals all around.'],
    ['mariposa', 'peony', 'flores', 'Rosa de tallo largo', 'Long-stemmed rose', 'Una sola rosa, para decirlo sin palabras.', 'A single rose, to say it without words.'],
    ['centro', 'cream', 'mesa', 'Mesa de celebración', 'Celebration table', 'Rosas y tulipanes en línea, entre velas.', 'Roses and tulips in a row, between candles.'],
    ['canasta', 'gold', 'completo', 'Canasta con vino', 'Basket with wine', 'Una canasta con flores, una botella y queso.', 'A basket with flowers, a bottle and cheese.']
  ];
  var SLOTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']; // composición editorial de la portada de la galería

  var lang = 'es';
  function L() { return UI[lang]; }
  function piece(i) {
    var p = PIECES[i], en = lang === 'en';
    return { art: p[0], tone: p[1], cat: CAT[p[2]][en ? 1 : 0], title: en ? p[4] : p[3], desc: en ? p[6] : p[5] };
  }

  function tileHTML(i, slot) {
    var p = piece(i);
    return '<li class="g-item' + (slot ? ' g-' + slot : '') + '">' +
      '<button class="g-btn" type="button" data-i="' + i + '" aria-haspopup="dialog" aria-label="' + fmt(L().tileLabel, { t: p.title, c: p.cat }) + '">' +
      '<span class="g-frame ph art-ph tone-' + p.tone + '"><svg class="art" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#a-' + p.art + '"/></svg></span>' +
      '<span class="g-tag" aria-hidden="true">' + L().example + '</span>' +
      '<span class="g-cap" aria-hidden="true"><span class="g-cat">' + p.cat + '</span><span class="g-title">' + p.title + '</span></span>' +
      '</button></li>';
  }
  var mainGrid = document.querySelector('[data-gallery="main"]');
  var allGrid = document.querySelector('[data-gallery="all"]');
  function renderGalleries() {
    var a = '', b = '';
    for (var i = 0; i < SLOTS.length; i++) a += tileHTML(i, SLOTS[i]);
    for (var j = 0; j < PIECES.length; j++) b += tileHTML(j);
    mainGrid.innerHTML = a;
    allGrid.innerHTML = b;
  }

  /* ---------- Diálogos: lightbox y vista completa ---------- */
  var lb = document.getElementById('lightbox');
  var archive = document.getElementById('archive');
  var lbArt = lb.querySelector('.lb-art');
  var lbUse = lb.querySelector('.lb-art use');
  var lbIndex = 0;
  var openers = new WeakMap();

  function fillLightbox() {
    var p = piece(lbIndex);
    lbArt.className = 'lb-art tone-' + p.tone;
    lbUse.setAttribute('href', '#a-' + p.art);
    lb.querySelector('.lb-cat').textContent = p.cat;
    lb.querySelector('#lb-title').textContent = p.title;
    lb.querySelector('.lb-desc').textContent = p.desc;
    lb.querySelector('.lb-count').textContent = fmt(L().count, { n: lbIndex + 1, t: PIECES.length });
    lb.querySelector('.lb-wa').href = 'https://wa.me/50243003964?text=' + encodeURIComponent(fmt(L().wa, { t: p.title }));
  }
  function openDialog(d) {
    openers.set(d, document.activeElement);
    d.showModal();
    d.scrollTop = 0;
    if (lenis) lenis.stop();
  }
  function closeDialog(d) {
    if (!d.open || d.classList.contains('is-closing')) return;
    var done = function () {
      d.classList.remove('is-closing');
      d.close();
      if (lenis && !document.querySelector('dialog[open]')) lenis.start();
      var o = openers.get(d);
      if (o && o.isConnected) o.focus();
    };
    if (reduce || !d.animate) return done();
    d.classList.add('is-closing');
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }).onfinish = done;
  }
  function stepLightbox(dir) {
    lbIndex = (lbIndex + dir + PIECES.length) % PIECES.length;
    fillLightbox();
    if (!reduce && lbArt.animate) {
      lbArt.animate([{ opacity: 0.2, transform: 'translateX(' + dir * 14 + 'px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('.g-btn, [data-open-archive], [data-close], .lb-step');
    if (!t) return;
    if (t.classList.contains('g-btn')) { lbIndex = +t.dataset.i; fillLightbox(); openDialog(lb); }
    else if (t.hasAttribute('data-open-archive')) openDialog(archive);
    else if (t.hasAttribute('data-close')) closeDialog(t.closest('dialog'));
    else stepLightbox(+t.dataset.step);
  });
  [lb, archive].forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(d); });
  });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeDialog(lb); }); // clic en el fondo
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') stepLightbox(1);
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
  });

  /* ---------- Menú móvil ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  function menuLabel() {
    toggle.setAttribute('aria-label', toggle.getAttribute('aria-expanded') === 'true' ? L().menuClose : L().menuOpen);
  }
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    menuLabel();
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A' && toggle.getAttribute('aria-expanded') === 'true') toggle.click();
  });

  /* ---------- Conteo de visitantes (Abacus, gratis y sin cuenta de pago) ----------
     Cada navegador suma una sola vez (marca en localStorage); las siguientes visitas solo leen.
     Solo suma en el sitio publicado, para que las pruebas locales no inflen el número. */
  var visits = null;
  var visitBox = document.querySelector('.visits');
  function renderVisits() {
    if (visits === null) return;
    document.getElementById('visit-count').textContent = visits.toLocaleString(lang === 'en' ? 'en-US' : 'es-GT');
    visitBox.querySelector('.visits-l').textContent = visits === 1 ? L().visitor : L().visitors;
    visitBox.hidden = false;
  }
  (function () {
    if (!window.fetch) return;
    var live = /\.github\.io$/.test(location.hostname);
    var op = live && !store('mf-counted') ? 'hit' : 'get';
    fetch('https://abacus.jasoncameron.dev/' + op + '/metamorflor-nueva/visitantes')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (typeof d.value !== 'number') return;
        if (op === 'hit') store('mf-counted', '1');
        visits = d.value;
        renderVisits();
      })
      .catch(function () { /* sin red o servicio caído: el contador queda oculto */ });
  })();

  /* ---------- Idioma ---------- */
  var textEls = Array.prototype.slice.call(document.querySelectorAll('[data-en]'));
  textEls.forEach(function (el) { el._es = el.innerHTML; });
  var attrEls = [];
  ['aria-label', 'alt', 'href', 'content', 'title'].forEach(function (a) {
    document.querySelectorAll('[data-en-' + a + ']').forEach(function (el) {
      attrEls.push([el, a, el.getAttribute(a), el.getAttribute('data-en-' + a)]);
    });
  });
  var langBtns = document.querySelectorAll('.lang-btn');
  var ogLocale = document.querySelector('meta[property="og:locale"]');
  var ogAlt = document.querySelector('meta[property="og:locale:alternate"]');

  function applyLang(l) {
    lang = l;
    var en = l === 'en';
    textEls.forEach(function (el) { el.innerHTML = en ? el.getAttribute('data-en') : el._es; });
    attrEls.forEach(function (x) { x[0].setAttribute(x[1], en ? x[3] : x[2]); });
    root.lang = en ? 'en' : 'es-GT';
    ogLocale.content = en ? 'en_US' : 'es_GT';
    ogAlt.content = en ? 'es_GT' : 'en_US';
    langBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    renderGalleries();
    renderVisits();
    menuLabel();
    if (lb.open) fillLightbox();
    store('mf-lang', l);
  }

  var busy = false;
  var status = document.getElementById('lang-status');
  function setLang(to) {
    if (to === lang || busy) return;
    busy = true;
    var finish = function () { busy = false; status.textContent = UI[to].status; };
    if (reduce || !gsap) {
      root.classList.add('lang-fade');
      setTimeout(function () { applyLang(to); root.classList.remove('lang-fade'); finish(); }, 170);
      return;
    }
    epic(to, finish);
  }
  langBtns.forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });

  /* Transición de marca: luz dorada, pétalos, mariposa y un velo vino que barre la página.
     Al pasar a inglés barre de izquierda a derecha; al volver a español, al revés. ~1.8 s. */
  var lx = document.querySelector('.lx');
  var petals = [];
  function epic(to, finish) {
    var veil = lx.querySelector('.lx-veil'), edge = lx.querySelector('.lx-edge'), beam = lx.querySelector('.lx-beam');
    var fly = lx.querySelector('.lx-fly'), wings = lx.querySelector('.lx-wings');
    var medal = lx.querySelector('.lx-center img'), word = lx.querySelector('.lx-word');
    var R = gsap.utils.random;
    if (!petals.length) {
      var colors = ['#d9789c', '#b23a6b', '#e8cb86', '#f5ebdd', '#8e1b4a', '#f1dca0'];
      var box = lx.querySelector('.lx-petals');
      for (var i = 0; i < 28; i++) {
        var s = document.createElement('span');
        s.innerHTML = '<svg viewBox="0 0 60 100"><use href="#i-petal"/></svg>';
        s.style.color = colors[i % colors.length];
        box.appendChild(s);
        petals.push(s);
      }
    }
    var d = to === 'en' ? 1 : -1, W = window.innerWidth, H = window.innerHeight;
    var startX = d > 0 ? 0 : W, endX = d > 0 ? W : 0;
    var hidden = d > 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)';
    var gone = d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
    word.textContent = UI[to].word;
    lx.classList.add('on');

    var tl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: function () {
        lx.classList.remove('on');
        gsap.set([veil, edge, beam, fly, medal, word].concat(petals), { clearProps: 'all' });
        finish();
      }
    });
    gsap.set(veil, { clipPath: hidden });

    // Luz dorada: un haz diagonal cruza un instante antes que el velo
    tl.fromTo(beam, { x: d > 0 ? -0.5 * W : W * 1.05, autoAlpha: 0 },
      { x: d > 0 ? W * 1.05 : -0.5 * W, autoAlpha: 1, duration: 1.3, ease: 'power2.inOut' }, 0)
      .to(beam, { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, 1.05);

    // Pétalos: cruzan en la dirección del cambio, cada uno a su ritmo
    petals.forEach(function (p) {
      var y0 = R(-0.05, 1) * H;
      tl.fromTo(p,
        { x: d > 0 ? -50 : W + 50, y: y0, rotation: R(-180, 180), scale: R(0.55, 1.35), autoAlpha: 1 },
        { x: d > 0 ? W + 50 : -50, y: y0 + R(-0.25, 0.3) * H, rotation: '+=' + R(200, 560) * d, duration: R(1.05, 1.5), ease: 'power1.inOut' },
        R(0, 0.45));
    });

    // Velo vino con borde de luz: entra, el idioma cambia debajo, sale
    tl.fromTo(edge, { x: startX, autoAlpha: 1 }, { x: endX, duration: 0.6 }, 0.12)
      .to(veil, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6 }, 0.12)
      .set(edge, { autoAlpha: 0 }, 0.72)
      .fromTo(medal, { rotationY: -160 * d, autoAlpha: 0, scale: 0.85 }, { rotationY: 0, autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power3.out' }, 0.4)
      .fromTo(word, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 0.52)
      .call(function () { applyLang(to); if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }, null, 0.76)
      .to([medal, word], { autoAlpha: 0, y: -8, duration: 0.28, ease: 'power2.in' }, 1.02)
      .fromTo(edge, { x: startX, autoAlpha: 1 }, { x: endX, duration: 0.6, immediateRender: false }, 1.1)
      .to(veil, { clipPath: gone, duration: 0.6 }, 1.1)
      .set(edge, { autoAlpha: 0 }, 1.7);

    // La mariposa vuela en arco por encima de todo, aleteando
    gsap.set(fly, { x: d > 0 ? -0.12 * W : 1.02 * W, y: 0.74 * H, autoAlpha: 1, scaleX: d });
    tl.to(fly, { keyframes: { x: [d > 0 ? 0.3 * W : 0.6 * W, d > 0 ? 0.62 * W : 0.28 * W, d > 0 ? 1.05 * W : -0.15 * W], y: [0.42 * H, 0.3 * H, 0.08 * H], easeEach: 'sine.inOut' }, duration: 1.6, ease: 'none' }, 0.05)
      .fromTo(wings, { scaleY: 1 }, { scaleY: 0.3, duration: 0.11, repeat: 13, yoyo: true, ease: 'sine.inOut', transformOrigin: '50% 50%' }, 0.05);

    // Al retirarse el velo, el texto visible asoma en ola
    tl.add(function () {
      var vis = textEls.filter(function (el) {
        var r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < H && r.width > 0 && !el.closest('.site-header, .band, title');
      }).slice(0, 24);
      gsap.from(vis, { autoAlpha: 0, y: 10, duration: 0.5, ease: 'power2.out', stagger: { amount: 0.25 }, clearProps: 'all' });
    }, 1.22);
  }

  // Primer pintado en el idioma guardado, sin animación
  if (store('mf-lang') === 'en') applyLang('en'); else renderGalleries();
  root.classList.remove('i18n-wait');

  /* ---------- Revelado escalonado, una sola vez ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  if (reduce) return;
  root.classList.add('motion-ok');

  if (!(gsap && window.ScrollTrigger)) return;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('depth-ok');

  // Lenis solo con puntero fino. Avanza desde el ticker de GSAP: un solo reloj.
  if (fine && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: false, lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // 1. Hero: profundidad por capas
  var hero = document.getElementById('inicio');
  var layers = Array.prototype.slice.call(document.querySelectorAll('.stage [data-depth]'));
  if (fine) {
    var qx = layers.map(function (el) { return gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }); });
    var qy = layers.map(function (el) { return gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }); });
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach(function (el, i) {
        var dd = parseFloat(el.dataset.depth);
        qx[i](nx * dd * 60);
        qy[i](ny * dd * 60);
      });
    });
  } else {
    layers.forEach(function (el) {
      var dd = parseFloat(el.dataset.depth);
      gsap.to(el, {
        y: -dd * 90, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    });
  }

  // 2. Anillo 360° pineado: rotateY ligado al scroll
  gsap.to('.orbit-ring', {
    rotationY: -360, ease: 'none',
    scrollTrigger: {
      trigger: '.orbit', pin: '.orbit-pin', start: 'top top', end: '+=260%',
      scrub: 0.8, anticipatePin: 1
    }
  });

  // 3. Medallón: el logo gira 360° con el scroll en su sección
  gsap.to('.medal-spin img', {
    rotationY: 360, ease: 'none',
    scrollTrigger: { trigger: '.medal', start: 'top top', end: 'bottom bottom', scrub: 0.6 }
  });

  // 4. Inclinación 3D de tarjetas (solo puntero fino)
  if (fine) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      var ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
