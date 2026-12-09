/* MetamorFlor · propuesta nueva. Interacciones.
   - Un solo reloj: el ticker de GSAP. Lenis solo con puntero fino (escritorio).
   - Idioma ES | EN: textos en atributos data-en / data-en-<atributo>; el español se lee del HTML.
   - Con prefers-reduced-motion: sin scrub, sin entrada al medallón, sin parallax, sin marquee; cambio de idioma con fundido corto.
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
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  /* ---------- Textos que genera el JS ---------- */
  var UI = {
    es: {
      example: 'Ejemplo', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', count: '{n} / {t}',
      photoAlt: 'Arreglo floral de MetamorFlor en Panajachel, foto {n}', slotAlt: '{t} – MetamorFlor, floristería en Panajachel', dots: 'Ver {t}', photoLabel: '{a}. Ver de cerca', photoTitle: 'Foto {n}',
      more: 'Ver más · {n} fotos', arTitle: 'La galería completa · {n} fotos',
      waPhotoT: 'Hola MetamorFlor, me gustó “{t}” de su galería y quiero algo parecido: {u}',
      waPhoto: 'Hola MetamorFlor, me gustó esta foto de su galería y quiero algo parecido: {u}',
      status: 'Idioma: español', word: 'Español', visitor: 'visitante', visitors: 'visitantes',
      tileLabel: '{t}, {c}. Ilustración de ejemplo. Ver de cerca',
      wa: 'Hola MetamorFlor, me gustó la pieza «{t}» de su galería y quiero algo parecido.'
    },
    en: {
      example: 'Example', menuOpen: 'Open menu', menuClose: 'Close menu', count: '{n} / {t}',
      photoAlt: 'MetamorFlor floral arrangement in Panajachel, photo {n}', slotAlt: '{t} – MetamorFlor, flower shop in Panajachel', dots: 'Show {t}', photoLabel: '{a}. View up close', photoTitle: 'Photo {n}',
      more: 'See more · {n} photos', arTitle: 'The complete gallery · {n} photos',
      waPhotoT: 'Hello MetamorFlor, I liked “{t}” in your gallery and I’d like something similar: {u}',
      waPhoto: 'Hello MetamorFlor, I liked this photo in your gallery and I’d like something similar: {u}',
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

  var pageLang = root.lang === 'en' ? 'en' : 'es';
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
  var moreBox = document.querySelector('.gal-more');

  /* ---------- Fotos reales: fotos-galeria/fotos.json (lo genera scripts/procesar_fotos.py) ----------
     Con total > 0 la galería usa solo esas fotos; si no hay, falla o tarda más de 2,5 s, quedan las ilustraciones. */
  var mode = null;   // null hasta decidir; luego 'art' o 'photo'
  var photos = [];
  var wide = window.matchMedia('(min-width: 900px)');
  var HEX = /^#[0-9a-f]{6}$/i, LQIP = /^data:image\/webp;base64,[A-Za-z0-9+\/=]+$/, SRC = /^fotos-galeria\/web\/[\w.-]+\.webp$/;
  function okPhoto(f, re) {
    return f && f.ancho > 0 && f.alto > 0 && Array.isArray(f.tamanos) && f.tamanos.length > 0 &&
      f.tamanos.every(function (t) { return t && t.w > 0 && re.test(t.src); });
  }
  function rooted(f) { f.tamanos.forEach(function (t) { t.src = '/' + t.src; }); return f; } // tras validar con SRC/PSRC
  function ptext(f) { return (lang === 'en' ? f.texto_en || f.texto_es : f.texto_es) || ''; }
  function palt(i) { return ptext(photos[i]) || fmt(L().photoAlt, { n: i + 1 }); }
  function srcset(f) { return f.tamanos.map(function (t) { return t.src + ' ' + t.w + 'w'; }).join(', '); }
  function pick(f, w) { // el menor tamaño que alcance w; si ninguno, el mayor
    for (var k = 0; k < f.tamanos.length; k++) if (f.tamanos[k].w >= w) return f.tamanos[k];
    return f.tamanos[f.tamanos.length - 1];
  }
  function bg(f) { return 'background-color:' + (HEX.test(f.color) ? f.color : '#3d0c2a') + (LQIP.test(f.lqip) ? ';--lqip:url(' + f.lqip + ')' : ''); }
  function photoHTML(i, sizes) {
    var f = photos[i], t = ptext(f);
    return '<li class="g-item" style="--ar:' + (f.ancho / f.alto).toFixed(4) + '">' +
      '<button class="g-btn" type="button" data-i="' + i + '" aria-haspopup="dialog" aria-label="' + esc(fmt(L().photoLabel, { a: palt(i) })) + '">' +
      '<span class="g-frame g-photo" style="' + bg(f) + '"><img src="' + pick(f, 960).src + '" srcset="' + srcset(f) + '" sizes="' + sizes +
      '" width="' + f.ancho + '" height="' + f.alto + '" alt="' + esc(palt(i)) + '" loading="lazy" decoding="async"></span>' +
      (t ? '<span class="g-cap" aria-hidden="true"><span class="g-title">' + esc(t) + '</span></span>' : '') +
      '</button></li>';
  }
  // Ancho que ocupa cada foto según la composición de data-count (ver styles.css)
  function sizesFor(n, i) {
    var d, m = (n === 2 || n === 4) ? '50vw' : (i === 0 || (n === 6 && i === 5)) ? '100vw' : '50vw';
    if (n === 1) return '(min-width: 900px) 760px, 100vw';
    if (n === 2 || n === 4) d = '50vw';
    else if (n === 3 || n === 6) d = i === 0 ? '67vw' : '33vw';
    else d = i === 0 || (n === 7 && i > 4) || (n === 8 && i === 7) ? '50vw' : '25vw';
    return '(min-width: 900px) ' + d + ', ' + m;
  }
  var AR_SIZES = '(min-width: 1100px) 25vw, (min-width: 700px) 33vw, 50vw';
  var arShown = 0, arSentinel = null, arIO = null;
  function archiveMore(upto) {
    var end = Math.min(upto || arShown + 24, photos.length), h = '';
    for (var i = arShown; i < end; i++) h += photoHTML(i, AR_SIZES);
    allGrid.insertAdjacentHTML('beforeend', h);
    arShown = end;
    if (arShown >= photos.length && arIO) { arIO.disconnect(); arIO = null; }
  }
  function renderPhotos() {
    var n = Math.min(wide.matches ? 8 : 6, photos.length), a = '';
    for (var i = 0; i < n; i++) a += photoHTML(i, sizesFor(n, i));
    mainGrid.setAttribute('data-count', n);
    mainGrid.innerHTML = a;
    moreBox.hidden = photos.length <= n;
    moreBox.querySelector('.gal-more-l').textContent = fmt(L().more, { n: photos.length });
    document.getElementById('ar-title').textContent = fmt(L().arTitle, { n: photos.length });
    var shown = arShown || 24;
    allGrid.innerHTML = '';
    arShown = 0;
    archiveMore(shown);
    if (!arSentinel && 'IntersectionObserver' in window) { // render progresivo de 24 en 24 al bajar
      arSentinel = document.createElement('div');
      arSentinel.className = 'ar-sentinel';
      allGrid.after(arSentinel);
      arIO = new IntersectionObserver(function (es) { if (es[0].isIntersecting) archiveMore(); }, { root: archive, rootMargin: '0px 0px 800px 0px' });
      arIO.observe(arSentinel);
    } else if (!arSentinel) archiveMore(photos.length);
  }
  wide.addEventListener('change', function () { if (mode === 'photo') renderPhotos(); });

  var batchST = []; // revelado con ScrollTrigger.batch de la primera pintura
  function renderGalleries() {
    batchST.forEach(function (t) { t.kill(); }); // al repintar (idioma, tamaño) las piezas nuevas ya se ven
    batchST = [];
    if (mode === 'photo') return renderPhotos();
    if (mode !== 'art') return;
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
  var lbImg = lb.querySelector('.lb-photo');
  var lbIndex = 0, lbGrid = null;
  var openers = new WeakMap();
  function total() { return mode === 'photo' ? photos.length : PIECES.length; }
  function sizedSrcset(img, f) { img.sizes = '100vw'; img.srcset = srcset(f); }

  function fillPhoto() {
    var f = photos[lbIndex], t = ptext(f), n = photos.length;
    lbArt.className = 'lb-art';
    lbArt.setAttribute('style', bg(f));
    if (lbImg.getAttribute('src') !== pick(f, 960).src) {
      lbImg.classList.remove('is-loaded');
      lbImg.width = f.ancho; lbImg.height = f.alto;
      sizedSrcset(lbImg, f);
      lbImg.src = pick(f, 960).src;
    }
    lbImg.alt = palt(lbIndex);
    lbImg.hidden = false;
    lb.querySelector('.lb-cat').textContent = '';
    lb.querySelector('#lb-title').textContent = t || fmt(L().photoTitle, { n: lbIndex + 1 });
    lb.querySelector('.lb-desc').textContent = '';
    lb.querySelector('.lb-count').textContent = fmt(L().count, { n: lbIndex + 1, t: n });
    var url = new URL(pick(f, 960).src, location.href).href;
    lb.querySelector('.lb-wa').href = 'https://wa.me/50243003964?text=' + encodeURIComponent(fmt(t ? L().waPhotoT : L().waPhoto, { t: t, u: url }));
    if (n > 1) sizedSrcset(new Image(), photos[(lbIndex + 1) % n]); // precarga la siguiente
  }
  function fillLightbox() {
    if (mode === 'photo') return fillPhoto();
    var p = piece(lbIndex);
    lbArt.className = 'lb-art tone-' + p.tone;
    lbUse.setAttribute('href', '#a-' + p.art);
    lb.querySelector('.lb-cat').textContent = p.cat;
    lb.querySelector('#lb-title').textContent = p.title;
    lb.querySelector('.lb-desc').textContent = p.desc;
    lb.querySelector('.lb-count').textContent = fmt(L().count, { n: lbIndex + 1, t: PIECES.length });
    lbArt.removeAttribute('style');
    lbImg.hidden = true;
    lb.querySelector('.lb-wa').href = 'https://wa.me/50243003964?text=' + encodeURIComponent(fmt(L().wa, { t: p.title }));
  }
  function openDialog(d) {
    openers.set(d, document.activeElement);
    d.showModal();
    d.scrollTop = 0;
    if (lenis) lenis.stop();
  }
  /* El lightbox crece desde la miniatura pulsada y vuelve hacia ella (FLIP: solo transform y opacity) */
  function thumb() {
    var b = lbGrid && lbGrid.querySelector('.g-btn[data-i="' + lbIndex + '"]');
    if (!b) return null;
    var r = b.getBoundingClientRect();
    return r.width && r.bottom > 0 && r.top < window.innerHeight ? r : null;
  }
  function flip(r) {
    var a = lbArt.getBoundingClientRect(), d = lb.getBoundingClientRect();
    lb.style.transformOrigin = (a.left + a.width / 2 - d.left) + 'px ' + (a.top + a.height / 2 - d.top) + 'px';
    return 'translate(' + (r.left + r.width / 2 - a.left - a.width / 2) + 'px,' + (r.top + r.height / 2 - a.top - a.height / 2) + 'px) scale(' + Math.max(r.width / a.width, r.height / a.height) + ')';
  }
  function openLightbox(btn) {
    lbIndex = +btn.dataset.i;
    lbGrid = btn.closest('.gal-grid');
    fillLightbox();
    openDialog(lb);
    var r = !reduce && lb.animate && thumb();
    if (r) lb.animate([{ transform: flip(r), opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }],
      { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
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
    var r = d === lb && thumb();
    d.animate(r ? [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: flip(r), opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: r ? 280 : 160, easing: r ? 'cubic-bezier(0.55, 0, 0.75, 0.2)' : 'ease-out' }).onfinish = done;
  }
  function stepLightbox(dir) {
    lbIndex = (lbIndex + dir + total()) % total();
    fillLightbox();
    if (!reduce && lbArt.animate) {
      lbArt.animate([{ opacity: 0.2, transform: 'translateX(' + dir * 14 + 'px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('.g-btn, [data-open-archive], [data-close], .lb-step');
    if (!t) return;
    if (t.classList.contains('g-btn')) openLightbox(t);
    else if (t.hasAttribute('data-open-archive')) openDialog(archive);
    else if (t.hasAttribute('data-close')) closeDialog(t.closest('dialog'));
    else stepLightbox(+t.dataset.step);
  });
  [lb, archive].forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(d); });
  });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeDialog(lb); }); // clic en el fondo
  // Deslizar con el dedo en el celular: horizontal y decidido
  var sx = null, sy = 0;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });
  // Fundido de cada foto al terminar de cargar (load no burbujea: se escucha en captura)
  function loaded(e) { if (e.target.tagName === 'IMG') e.target.classList.add('is-loaded'); }
  document.addEventListener('load', loaded, true);
  document.addEventListener('error', loaded, true);
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') stepLightbox(1);
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
  });

  /* ---------- Menú del celular ----------
     En el celular el panel vive fuera del header (hermano de <header>): el backdrop-filter del header
     es bloque contenedor de sus hijos position: fixed y recortaba el panel a la altura de la barra.
     En escritorio (≥1180 px) la misma lista vuelve a la barra. Una sola lista de enlaces. */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  var header = document.querySelector('.site-header');
  var navSpot = nav.nextElementSibling; // .header-actions: su lugar en la barra
  var navVeil = document.querySelector('.nav-veil');
  var desk = window.matchMedia('(min-width: 1180px)');
  function menuIsOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }
  function menuLabel() { toggle.setAttribute('aria-label', menuIsOpen() ? L().menuClose : L().menuOpen); }
  function setMenu(open, refocus) {
    if (open === menuIsOpen()) return;
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    root.classList.toggle('menu-open', open); // bloquea el scroll del fondo (CSS)
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    menuLabel();
    if (open) nav.querySelector('a').focus({ preventScroll: true });
    else if (refocus) toggle.focus();
  }
  function placeNav() {
    if (desk.matches) { setMenu(false); navSpot.parentNode.insertBefore(nav, navSpot); }
    else if (nav.parentNode !== header.parentNode) header.after(nav);
  }
  placeNav();
  desk.addEventListener('change', placeNav);
  toggle.addEventListener('click', function () { setMenu(!menuIsOpen(), true); });
  navVeil.addEventListener('click', function () { setMenu(false, true); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); }); // y el ancla navega
  document.addEventListener('click', function (e) { // clic fuera (barra, logo, idioma)
    if (menuIsOpen() && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (!menuIsOpen()) return;
    if (e.key === 'Escape') { setMenu(false, true); return; }
    if (e.key !== 'Tab') return;
    // Tab queda dentro: botón del menú y enlaces del panel
    var items = [toggle].concat(Array.prototype.slice.call(nav.querySelectorAll('a')));
    var i = items.indexOf(document.activeElement), last = items.length - 1;
    if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === last)) {
      e.preventDefault();
      items[e.shiftKey ? last : 0].focus();
    }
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
    var live = /(\.github\.io|metamorflor\.com\.gt)$/.test(location.hostname);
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
  textEls.forEach(function (el) { el._es = el.hasAttribute('data-es') ? el.getAttribute('data-es') : el.innerHTML; });
  var attrEls = [];
  ['aria-label', 'aria-roledescription', 'alt', 'href', 'content', 'title'].forEach(function (a) {
    document.querySelectorAll('[data-en-' + a + ']').forEach(function (el) {
      attrEls.push([el, a, el.hasAttribute('data-es-' + a) ? el.getAttribute('data-es-' + a) : el.getAttribute(a), el.getAttribute('data-en-' + a)]);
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
    renderDots();
    // La dirección sigue al idioma (/ o /en/), así recargar o compartir da la página correcta
    if (/^\/(en\/)?(index\.html)?$/.test(location.pathname)) history.replaceState(history.state, '', (en ? '/en/' : '/') + location.hash);
  }

  var busy = false;
  var status = document.getElementById('lang-status');
  function setLang(to) {
    if (to === lang || busy) return;
    busy = true;
    store('mf-lang', to);
    var finish = function () { busy = false; status.textContent = UI[to].status; };
    if (reduce || !gsap) {
      root.classList.add('lang-fade');
      setTimeout(function () { applyLang(to); root.classList.remove('lang-fade'); finish(); }, 170);
      return;
    }
    epic(to, finish);
  }
  langBtns.forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); setLang(b.dataset.lang); }); });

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
        return r.bottom > 0 && r.top < H && r.width > 0 && !el.closest('.site-header, .site-nav, .band, title');
      }).slice(0, 24);
      if (vis.length) gsap.from(vis, { autoAlpha: 0, y: 10, duration: 0.5, ease: 'power2.out', stagger: { amount: 0.25 }, clearProps: 'all' });
    }, 1.22);
  }

  /* ---------- Carrusel del celular: puntos que siguen al deslizar (scroll-snap en CSS) ---------- */
  var ring = document.querySelector('.orbit-ring');
  var dotsBox = document.querySelector('.orbit-dots');
  var slides = Array.prototype.slice.call(ring.children);
  var dotOn = 0;
  function renderDots() {
    dotsBox.innerHTML = slides.map(function (li, i) {
      return '<button type="button" data-dot="' + i + '" aria-current="' + (i === dotOn) + '" aria-label="' + esc(fmt(L().dots, { t: li.querySelector('p').textContent })) + '"></button>';
    }).join('');
  }
  function setDot(i) {
    dotOn = i;
    dotsBox.querySelectorAll('[data-dot]').forEach(function (b, k) { b.setAttribute('aria-current', String(k === i)); });
  }
  var goTo = null; // con el anillo 3D: gira hasta la tarjeta i
  dotsBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dot]');
    if (!b) return;
    if (goTo) return goTo(+b.dataset.dot);
    var li = slides[+b.dataset.dot];
    ring.scrollTo({ left: li.offsetLeft - (ring.clientWidth - li.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  });
  var dotRaf = 0;
  ring.addEventListener('scroll', function () {
    if (dotRaf) return;
    dotRaf = requestAnimationFrame(function () {
      dotRaf = 0;
      var mid = ring.scrollLeft + ring.clientWidth / 2, best = 0, bd = Infinity;
      slides.forEach(function (li, i) { var d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (best !== dotOn) setDot(best);
    });
  }, { passive: true });
  renderDots();

  // Primer pintado: /en/ en inglés; en / el idioma que eligió la visita. Sin animación.
  if (pageLang === 'en' || store('mf-lang') === 'en') applyLang('en');
  root.classList.remove('i18n-wait');

  // Decide una sola vez: fotos reales o ilustraciones
  function startGallery(data) {
    if (mode) return;
    photos = data && data.total > 0 && Array.isArray(data.fotos) ? data.fotos.filter(function (f) { return okPhoto(f, SRC); }).map(rooted) : [];
    mode = photos.length ? 'photo' : 'art';
    if (mode === 'photo') { root.classList.add('has-photos'); allGrid.classList.add('is-photos'); }
    renderGalleries();
    if (!root.classList.contains('depth-ok')) return;
    // Revelado escalonado de las piezas al llegar con el scroll (solo la primera vez)
    var items = mainGrid.querySelectorAll('.g-item');
    gsap.set(items, { autoAlpha: 0, y: 24 });
    batchST = window.ScrollTrigger.batch(items, {
      start: 'top 92%', once: true,
      onEnter: function (els) { gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, overwrite: true, clearProps: 'transform,opacity,visibility' }); }
    });
  }
  var galTimer = setTimeout(startGallery, 2500);
  if (window.fetch) {
    fetch('/fotos-galeria/fotos.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { clearTimeout(galTimer); startGallery(d); })
      .catch(function () { clearTimeout(galTimer); startGallery(null); });
  } else startGallery(null);

  /* ---------- Fotos fijas de la página: fotos-pagina/pagina.json (lo genera scripts/procesar_fotos.py) ----------
     Cada hueco [data-slot] con foto la muestra encima de su ilustración; sin foto, queda el respaldo tal cual. */
  var PSRC = /^fotos-pagina\/web\/[\w.-]+\.webp$/;
  function applySlots(d) {
    var h = d && d.huecos;
    if (!h || typeof h !== 'object') return;
    document.querySelectorAll('[data-slot]').forEach(function (el) {
      var f = h[el.getAttribute('data-slot')], banner = el.classList.contains('hero');
      if (!okPhoto(f, PSRC) || el.classList.contains('has-photo')) return;
      rooted(f);
      var img = document.createElement('img');
      var name = !banner && el.parentNode.querySelector('p, h3');
      img.className = 'slot-img';
      img.alt = name ? fmt(L().slotAlt, { t: name.textContent.trim() }) : '';
      img.width = f.ancho; img.height = f.alto;
      img.decoding = 'async';
      if (banner) img.setAttribute('fetchpriority', 'high'); else img.loading = 'lazy';
      img.sizes = banner ? '100vw' : el.closest('.orbit') ? '(min-width: 900px) 230px, 160px' : '(min-width: 900px) 380px, 92vw';
      img.srcset = srcset(f);
      img.src = pick(f, 960).src;
      el.insertBefore(img, el.firstChild);
      el.classList.add('has-photo');
      // La foto reemplaza a la ilustración: su alt la describe (ya no es «Ilustración de ejemplo»)
      if (!banner) { el.removeAttribute('role'); el.removeAttribute('aria-label'); el.removeAttribute('data-en-aria-label'); }
    });
  }
  if (window.fetch) {
    fetch('/fotos-pagina/pagina.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(applySlots)
      .catch(function () { /* sin manifiesto: quedan las ilustraciones */ });
  }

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
  ScrollTrigger.config({ ignoreMobileResize: true });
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

  /* 2 y 3. Escenas 3D (anillo 360° y medallón) en todas las pantallas; con movimiento reducido no llegan aquí.
     En celular: sostenidas con position: sticky (sin pin de JS), solo transform/opacity, sin sombras ni blur caros. */
  var medal = document.querySelector('.medal');
  var mLogo = medal.querySelector('.medal-logo'), mText = medal.querySelector('.medal-text');
  var mR = 0; // radio del logo en px, se mide al refrescar
  ScrollTrigger.addEventListener('refreshInit', function () { mR = 0; });
  root.classList.add('fx3d');
  ring.scrollLeft = 0;
  // 2. Anillo 360°: gira solo de lado (dedo, ratón, flechas, teclado, rueda horizontal). El scroll vertical
  //    nunca lo toca: la sección mide una pantalla y se puede saltar.
  var stage = document.querySelector('.orbit-stage');
  var STEP = 360 / slides.length, DPX = Math.min(0.35, 140 / stage.clientWidth); // grados por tarjeta; grados por px (se ajusta al ancho)
  var rot = { d: 0 }, setRot = gsap.quickSetter(ring, 'rotationY', 'deg');
  function spin() {
    var n = slides.length, i = ((Math.round(-rot.d / STEP) % n) + n) % n;
    setRot(rot.d);
    if (i !== dotOn) setDot(i);
  }
  function settle(r) { // gira hasta la tarjeta más cercana a r, con inercia
    gsap.to(rot, { d: Math.round(r / STEP) * STEP, duration: 0.8, ease: 'power3.out', overwrite: 'auto', onUpdate: spin });
  }
  goTo = function (i) {
    var t = -i * STEP;
    settle(t + 360 * Math.round((rot.d - t) / 360));
  };
  document.querySelectorAll('[data-turn]').forEach(function (b) {
    b.addEventListener('click', function () { settle(Math.round(rot.d / STEP) * STEP - b.dataset.turn * STEP); });
  });
  // Deslizar de lado gira el anillo; el vertical sigue nativo (touch-action: pan-y en CSS → pointercancel)
  var drag = null, dragRaf = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('button')) return;
    gsap.killTweensOf(rot, 'd');
    DPX = Math.min(0.35, 140 / stage.clientWidth); // celular igual que antes; en escritorio ancho, un arrastre ≈ 1–2 tarjetas
    drag = { x0: e.clientX, x: e.clientX, d0: rot.d, t: e.timeStamp, v: 0 };
    if (e.pointerType === 'mouse') { e.preventDefault(); stage.setPointerCapture(e.pointerId); } // sin seleccionar texto
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dt = e.timeStamp - drag.t;
    if (dt > 0) drag.v = 0.8 * ((e.clientX - drag.x) / dt) + 0.2 * drag.v; // px/ms, suavizada
    drag.x = e.clientX; drag.t = e.timeStamp;
    if (!dragRaf) dragRaf = requestAnimationFrame(function () {
      dragRaf = 0;
      if (drag) { rot.d = drag.d0 + (drag.x - drag.x0) * DPX; spin(); }
    });
  });
  function release() {
    if (!drag) return;
    var moved = Math.abs(drag.x - drag.x0) > 4, v = drag.v;
    drag = null;
    settle(rot.d + (moved ? gsap.utils.clamp(-90, 90, v * 250 * DPX) : 0)); // lanzamiento: ~250 ms de inercia
  }
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); }); // arrastrar fotos con el ratón gira, no las saca
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  // Trackpad de lado (deltaX) gira; la rueda vertical se deja pasar a la página
  var wheelT = 0, w0 = null;
  stage.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    gsap.killTweensOf(rot, 'd');
    if (w0 === null) w0 = rot.d;
    rot.d -= e.deltaX * DPX; spin();
    clearTimeout(wheelT);
    wheelT = setTimeout(function () { // un gesto corto ya pasa a la tarjeta siguiente en su dirección
      var dd = rot.d - w0; w0 = null;
      settle(rot.d + (Math.abs(dd) > 4 ? Math.sign(dd) * STEP * 0.49 : 0));
    }, 120);
  }, { passive: false });
  ring.addEventListener('keydown', function (e) {
    var k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!k) return;
    e.preventDefault();
    goTo((dotOn + k + slides.length) % slides.length);
  });

  // 3. Medallón: la cámara entra en el logo. Cada capa avanza en z real (perspectiva de .medal-scene),
  //    así los anillos y pétalos pasan a distinta velocidad; el centro del logo se abre como un portal
  //    (clip-path del texto, del tamaño del campo vino del logo) y revela «Detrás de cada arreglo».
  //    El sticky de CSS sostiene la escena; solo transform, opacity y clip-path.
  var P = 1200; // = perspective de .medal-scene en styles.css
  var zEnd = function () { return window.innerWidth < 700 ? 1050 : 1110; }; // escala final P/(P-z): ~8 celular, ~13 escritorio
  var mTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: medal, start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true,
      onToggle: function (self) { medal.classList.toggle('is-live', self.isActive); }
    },
    onUpdate: function () {
      mR = mR || mLogo.offsetWidth / 2;
      var k = gsap.utils.clamp(0, 1, (mTl.progress() - 0.14) / 0.62);
      var s = P / (P - gsap.getProperty(mLogo, 'z'));
      // el hueco ocupa hasta el 60% del radio del logo (el campo vino), con arranque y llegada suaves
      mText.style.clipPath = 'circle(' + (mR * s * 0.6 * k * k * (3 - 2 * k)).toFixed(1) + 'px at 50% 50%)';
    }
  });
  mTl.fromTo(mLogo, { z: 0 }, { z: zEnd, ease: 'power2.in', duration: 0.8, force3D: true }, 0)
    .fromTo('.m-ring-back', { z: -320 }, { z: function () { return zEnd() * 0.78; }, ease: 'power2.in', duration: 0.8 }, 0)
    .fromTo('.m-ring-dots', { z: -90, rotation: 0 }, { z: function () { return zEnd() * 0.95; }, rotation: 40, ease: 'power2.in', duration: 0.8 }, 0)
    .fromTo('.m-ring-front', { z: 170, autoAlpha: 1 }, { z: 1170, ease: 'power2.in', duration: 0.62 }, 0)
    .to('.m-ring-front', { autoAlpha: 0, duration: 0.1 }, 0.52);
  [[-260, 30, 0], [-120, -50, 0.04], [40, 140, 0.02], [-380, -110, 0.08]].forEach(function (d, i) {
    mTl.fromTo(medal.querySelectorAll('.m-petal')[i], { z: d[0], rotation: d[1], autoAlpha: 1 },
      { z: 1160, rotation: d[1] + 120, ease: 'power2.in', duration: 0.62 - d[2] }, d[2])
      .to(medal.querySelectorAll('.m-petal')[i], { autoAlpha: 0, duration: 0.08 }, 0.56);
  });
  mTl.fromTo(mText.children, { autoAlpha: 0, scale: 0.88, y: 26 },
    { autoAlpha: 1, scale: 1, y: 0, ease: 'power2.out', duration: 0.24, stagger: 0.06 }, 0.56)
    .to(mLogo, { autoAlpha: 0, duration: 0.04 }, 0.8) // ya tapado por el portal: se apaga para no pintarlo
    .to({}, { duration: 0.2 }, 0.8); // pausa con el texto ya dentro, antes de soltar la escena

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
