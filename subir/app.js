/* Subir fotos de MetamorFlor desde el iPad. Habla solo con api.github.com; el token vive en localStorage. */
(function () {
  'use strict';

  var REPO = 'folgmateo/propuesta-metamorflor-nueva';
  var API = 'https://api.github.com/repos/' + REPO;
  var BRANCH = 'main';
  var WEB = 'https://folgmateo.github.io/propuesta-metamorflor-nueva/';
  var ACTIONS = 'https://github.com/' + REPO + '/actions';
  var KEY = 'mf-upload-token';
  var HUECOS = [
    ['banner', 'Fondo del inicio'], ['flores1', 'Cartel de Flores'], ['vino1', 'Cartel de Vinos'], ['queso1', 'Cartel de Quesos'],
    ['anillo-flores', 'Anillo 360° · Flores'], ['anillo-vino', 'Anillo 360° · Vinos'], ['anillo-queso', 'Anillo 360° · Quesos'],
    ['anillo-aniversario', 'Anillo 360° · Aniversarios'], ['anillo-cumple', 'Anillo 360° · Cumpleaños'],
    ['anillo-sorpresa', 'Anillo 360° · Sorpresas'], ['anillo-madre', 'Anillo 360° · Día de la Madre'], ['anillo-medida', 'Anillo 360° · A la medida']
  ];
  var FOTO = /\.(jpe?g|png|heic|heif|webp)$/i;
  var MAX_BYTES = 8e6;
  var MSG = {
    token: 'Ese token no sirve o ya venció. Crea uno nuevo y pégalo otra vez.',
    red: 'No hay conexión con GitHub. Revisa el internet del iPad y vuelve a intentarlo.',
    leer: 'No se pudo leer esta foto. En Fotos, expórtala como JPEG e inténtalo otra vez.',
    grande: 'Esta foto sigue siendo demasiado grande, incluso reducida. Exporta una copia más liviana e inténtalo otra vez.',
    conflicto: 'Alguien más estaba subiendo; vuelve a intentarlo.'
  };

  var $ = function (id) { return document.getElementById(id); };
  var busy = false, watchId = 0, tanda = [], pagina = {}, galeria = [];

  function aviso(msg) { var e = new Error(msg); e.aviso = true; return e; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }

  /* ---------- GitHub ---------- */
  function gh(path, method, body, tk) {
    var opts = {
      method: method || 'GET', cache: 'no-store',
      headers: { Authorization: 'Bearer ' + (tk || token()), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
    };
    if (body) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
    return fetch(API + path, opts).then(function (res) {
      if (res.ok) return res.status === 204 ? null : res.json();
      var e = new Error('HTTP ' + res.status); e.status = res.status; throw e;
    }, function () { throw aviso(MSG.red); });
  }

  // Mensaje para la persona; nunca incluye el token
  function explicar(e) {
    if (e.aviso) return e.message;
    if (e.status === 401 || e.status === 403 || e.status === 404) return MSG.token;
    if (e.status) return 'GitHub respondió con un error (código ' + e.status + '). Vuelve a intentarlo en un momento.';
    return 'Algo salió mal. Vuelve a intentarlo.';
  }

  function listar(dir, ref) {
    return gh('/contents/' + dir + '?ref=' + ref).then(function (items) {
      return items.filter(function (i) { return i.type === 'file'; }).map(function (i) { return i.name; });
    });
  }

  function blobBase64(blob) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = function () { fail(aviso(MSG.leer)); };
      r.readAsDataURL(blob);
    });
  }

  function subirBlob(blob) {
    return blobBase64(blob).then(function (b64) {
      return gh('/git/blobs', 'POST', { content: b64, encoding: 'base64' });
    }).then(function (r) { return r.sha; });
  }

  // Un commit atómico. armar(headSha) devuelve las entradas del árbol (sha: null = borrar).
  async function guardar(mensaje, armar) {
    for (var intento = 0; intento < 3; intento++) {
      var head = (await gh('/git/ref/heads/' + BRANCH)).object.sha;
      var base = (await gh('/git/commits/' + head)).tree.sha;
      var entradas = await armar(head);
      if (!entradas.length) return null;
      var tree = await gh('/git/trees', 'POST', { base_tree: base, tree: entradas });
      var commit = await gh('/git/commits', 'POST', { message: mensaje, tree: tree.sha, parents: [head] });
      try {
        await gh('/git/refs/heads/' + BRANCH, 'PATCH', { sha: commit.sha });
        return commit.sha;
      } catch (e) {
        if (e.status !== 409 && e.status !== 422) throw e;  // otro commit entró en el medio: se rehace encima
        await sleep(1000 * (intento + 1));
      }
    }
    throw aviso(MSG.conflicto);
  }

  function entrada(path, sha) { return { path: path, mode: '100644', type: 'blob', sha: sha }; }

  /* ---------- Fotos: siempre JPEG, lado mayor 2400 px ---------- */
  async function abrir(file) {
    if (window.createImageBitmap) {
      try { var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); return { img: bmp, w: bmp.width, h: bmp.height, fin: function () { bmp.close(); } }; }
      catch (e) { /* se prueba con <img> */ }
    }
    var url = URL.createObjectURL(file), img = new Image();
    img.src = url;
    try { await img.decode(); } catch (e) { URL.revokeObjectURL(url); throw aviso(MSG.leer); }
    return { img: img, w: img.naturalWidth, h: img.naturalHeight, fin: function () { URL.revokeObjectURL(url); } };
  }

  async function aJpeg(file) {
    var src = await abrir(file), canvas = document.createElement('canvas');
    if (!src.w || !src.h) { src.fin(); throw aviso(MSG.leer); }
    // Primero 2400 px a 0.85; si pasa de 8 MB se baja calidad y luego tamaño
    var pasos = [[2400, 0.85], [2400, 0.75], [2000, 0.75], [1600, 0.7]];
    try {
      for (var i = 0; i < pasos.length; i++) {
        var s = Math.min(1, pasos[i][0] / Math.max(src.w, src.h));
        canvas.width = Math.round(src.w * s); canvas.height = Math.round(src.h * s);
        canvas.getContext('2d').drawImage(src.img, 0, 0, canvas.width, canvas.height);
        var blob = await new Promise(function (r) { canvas.toBlob(r, 'image/jpeg', pasos[i][1]); });
        if (!blob) throw aviso(MSG.leer);
        if (blob.size <= MAX_BYTES) return { blob: blob, reducida: i > 0 };
      }
      throw aviso(MSG.grande);
    } finally { src.fin(); canvas.width = canvas.height = 0; }
  }

  /* ---------- Estado ---------- */
  function estado(texto, opts) {
    opts = opts || {};
    var el = $('estado');
    el.textContent = texto;
    el.className = 'estado' + (opts.error ? ' error' : '');
    if (opts.progreso != null) {
      var b = document.createElement('span'), f = document.createElement('span');
      b.className = 'barra'; f.style.width = Math.round(opts.progreso * 100) + '%';
      b.appendChild(f); el.appendChild(b);
    }
    (opts.enlaces || []).forEach(function (l) {
      el.appendChild(document.createElement('br'));
      var a = document.createElement('a'); a.href = l[0]; a.textContent = l[1]; a.target = '_blank'; a.rel = 'noopener';
      el.appendChild(a);
    });
    el.hidden = !texto;
  }

  function ocupado(v) {
    busy = v;
    document.querySelectorAll('#app button').forEach(function (b) { if (!b.classList.contains('tab')) b.disabled = v; });
  }

  async function tarea(fn) {
    if (busy) return;
    ocupado(true);
    try { await fn(); } catch (e) { estado(explicar(e), { error: true }); }
    finally { ocupado(false); if (!$('modo-galeria').hidden) pintarTanda(); }
  }

  async function vigilar(sha, ancla) {
    var mio = ++watchId, inicio = Date.now(), web = WEB + (ancla || '');
    estado('La web se está actualizando…');
    while (Date.now() - inicio < 15 * 60e3) {
      await sleep(5000);
      if (mio !== watchId) return;
      var data;
      try { data = await gh('/actions/runs?per_page=10&head_sha=' + sha); }
      catch (e) {
        if (mio !== watchId) return;
        if (e.status === 403 || e.status === 404) {
          estado('Las fotos ya se enviaron. En unos 2 minutos aparecen en la web. (Para ver el avance aquí, el token necesita el permiso Actions: Read.)', { enlaces: [[web, 'Abrir la web']] });
          return;
        }
        continue;  // sin internet un momento: se reintenta
      }
      if (mio !== watchId) return;
      var run = (data.workflow_runs || []).filter(function (r) { return r.head_sha === sha && r.head_branch === BRANCH && r.name === 'Fotos y publicar'; })[0];
      if (!run || run.status !== 'completed') continue;
      if (run.conclusion === 'success') {
        estado('Listo. Ya puedes ver los cambios en la web.', { enlaces: [[web, 'Abrir la web']] });
        cargar();
      } else {
        estado('No se pudo publicar. Avísame y lo reviso.', { error: true, enlaces: [[ACTIONS, 'Ver en GitHub (Actions)']] });
      }
      return;
    }
    estado('La web sigue actualizándose. Revisa en un rato.', { enlaces: [[ACTIONS, 'Ver en GitHub (Actions)']] });
  }

  /* ---------- Datos actuales (sin token, desde la web) ---------- */
  function json(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  }
  function miniatura(f) { return f && f.tamanos && f.tamanos.length ? '../' + f.tamanos[0].src : ''; }

  function cargar() {
    json('../fotos-pagina/pagina.json').then(function (d) { pagina = d.huecos || {}; pintarHuecos(); });
    json('../fotos-galeria/fotos.json').then(function (d) { galeria = d.fotos || []; pintarGaleria(); });
  }

  /* ---------- A) Fotos de la página ---------- */
  var pendientes = {};  // hueco -> url local de la foto recién subida, o false si se quitó

  function pintarHuecos() {
    var ul = $('huecos');
    ul.textContent = '';
    HUECOS.forEach(function (h) {
      var nombre = h[0], li = document.createElement('li'), cuerpo = document.createElement('div');
      var local = pendientes[nombre], src = local === undefined ? miniatura(pagina[nombre]) : local;
      li.className = 'hueco';
      if (src) {
        var img = document.createElement('img');
        img.className = 'miniatura'; img.src = src; img.alt = 'Foto actual: ' + h[1]; img.loading = 'lazy';
        li.appendChild(img);
      } else {
        var il = document.createElement('div');
        il.className = 'ilustracion'; il.textContent = 'Ilustración';
        li.appendChild(il);
      }
      cuerpo.className = 'cuerpo';
      var t = document.createElement('h3'); t.textContent = h[1]; cuerpo.appendChild(t);
      if (local !== undefined) {
        var p = document.createElement('p'); p.className = 'pendiente';
        p.textContent = local ? 'Foto nueva enviada; se publica en unos minutos.' : 'Se quitó la foto; vuelve la ilustración en unos minutos.';
        cuerpo.appendChild(p);
      }
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*,.heic,.heif,.jpeg,.jpg,.png,.webp'; input.hidden = true;
      input.addEventListener('change', function () { var f = input.files[0]; input.value = ''; if (f) tarea(function () { return ponerHueco(nombre, h[1], f); }); });
      var elegir = document.createElement('button');
      elegir.type = 'button'; elegir.className = 'btn'; elegir.textContent = 'Elegir foto';
      elegir.setAttribute('aria-label', 'Elegir foto para ' + h[1]);
      elegir.addEventListener('click', function () { input.click(); });
      cuerpo.appendChild(elegir); cuerpo.appendChild(input);
      if (src) {
        var quitar = document.createElement('button');
        quitar.type = 'button'; quitar.className = 'btn btn-sec'; quitar.textContent = 'Volver a la ilustración';
        quitar.setAttribute('aria-label', 'Volver a la ilustración en ' + h[1]);
        quitar.addEventListener('click', function () {
          if (confirm('¿Quitar la foto de «' + h[1] + '» y volver a la ilustración?')) tarea(function () { return quitarHueco(nombre, h[1]); });
        });
        cuerpo.appendChild(quitar);
      }
      li.appendChild(cuerpo);
      ul.appendChild(li);
    });
    if (busy) ocupado(true);
  }

  function delHueco(nombre) {
    return function (archivo) { return archivo.replace(/\.[^.]*$/, '').toLowerCase() === nombre; };
  }

  async function ponerHueco(nombre, etiqueta, file) {
    estado('Preparando la foto…', { progreso: 0.1 });
    var foto = await aJpeg(file);
    estado('Subiendo la foto…', { progreso: 0.4 });
    var sha = await subirBlob(foto.blob), destino = nombre + '.jpg';
    estado('Guardando el cambio…', { progreso: 0.8 });
    var commit = await guardar('Fotos de la página: ' + nombre, async function (head) {
      var viejas = (await listar('fotos-pagina', head)).filter(delHueco(nombre)).filter(function (a) { return a !== destino; });
      return viejas.map(function (a) { return entrada('fotos-pagina/' + a, null); }).concat(entrada('fotos-pagina/' + destino, sha));
    });
    pendientes[nombre] = URL.createObjectURL(foto.blob);
    pintarHuecos();
    vigilar(commit);
    if (foto.reducida) estado('La web se está actualizando… (La foto era muy pesada; se guardó un poco más liviana.)');
  }

  async function quitarHueco(nombre) {
    estado('Guardando el cambio…', { progreso: 0.5 });
    var commit = await guardar('Fotos de la página: quitar ' + nombre, async function (head) {
      return (await listar('fotos-pagina', head)).filter(delHueco(nombre)).map(function (a) { return entrada('fotos-pagina/' + a, null); });
    });
    pendientes[nombre] = false;
    pintarHuecos();
    if (commit) vigilar(commit); else estado('Ese lugar ya usa la ilustración.');
  }

  /* ---------- B) Galería ---------- */
  function pintarTanda() {
    var ul = $('tanda');
    ul.textContent = '';
    $('tanda-box').hidden = !tanda.length;
    tanda.forEach(function (t, i) {
      var li = document.createElement('li'), img = document.createElement('img'), b = document.createElement('button');
      li.className = 'foto';
      img.src = t.url; img.alt = 'Foto ' + (i + 1) + ' para subir';
      b.type = 'button'; b.className = 'btn'; b.textContent = 'Quitar'; b.disabled = busy;
      b.setAttribute('aria-label', 'Quitar la foto ' + (i + 1) + ' de la tanda');
      b.addEventListener('click', function () { URL.revokeObjectURL(t.url); tanda.splice(i, 1); pintarTanda(); });
      li.appendChild(img); li.appendChild(b); ul.appendChild(li);
    });
    var n = tanda.length;
    $('tanda-titulo').textContent = n === 1 ? '1 foto para subir' : n + ' fotos para subir';
    $('subir-tanda').textContent = n === 1 ? 'Subir 1 foto' : 'Subir ' + n + ' fotos';
    var aviso30 = n > 30 ? 'Son muchas fotos: puede tardar varios minutos. ' : '';
    var aviso150 = n + galeria.length > 150 ? 'La galería guarda como máximo 150; si se pasa, se quitan solas las más antiguas.' : '';
    $('tanda-aviso').textContent = aviso30 + aviso150;
    $('tanda-aviso').hidden = !(aviso30 || aviso150);
  }

  function pintarGaleria() {
    var ul = $('galeria');
    ul.textContent = '';
    galeria.forEach(function (f) {
      var li = document.createElement('li'), img = document.createElement('img'), label = document.createElement('label'), cb = document.createElement('input');
      li.className = 'foto';
      img.src = miniatura(f); img.alt = f.texto_es || f.archivo; img.loading = 'lazy';
      cb.type = 'checkbox'; cb.value = f.archivo; cb.setAttribute('aria-label', 'Marcar para borrar: ' + f.archivo);
      cb.addEventListener('change', marcadas);
      label.appendChild(cb); li.appendChild(img); li.appendChild(label); ul.appendChild(li);
    });
    $('galeria-vacia').hidden = galeria.length > 0;
    marcadas();
  }

  function marcadas() {
    var n = document.querySelectorAll('#galeria input:checked').length;
    $('borrar-galeria').hidden = !n;
    $('borrar-galeria').textContent = n === 1 ? 'Borrar 1 foto' : 'Borrar ' + n + ' fotos';
  }

  async function elegirGaleria(files) {
    var errores = 0, reducidas = 0;
    for (var i = 0; i < files.length; i++) {
      estado('Preparando ' + (i + 1) + ' de ' + files.length + '…', { progreso: i / files.length });
      try {
        var foto = await aJpeg(files[i]);
        if (foto.reducida) reducidas++;
        tanda.push({ blob: foto.blob, url: URL.createObjectURL(foto.blob) });
      } catch (e) { errores++; }
      pintarTanda();
    }
    var txt = '';
    if (errores) txt += (errores === 1 ? 'Una foto no se pudo leer. ' : errores + ' fotos no se pudieron leer. ') + 'En Fotos, expórtalas como JPEG e inténtalo otra vez. ';
    if (reducidas) txt += (reducidas === 1 ? 'Una foto era muy pesada y se guardará un poco más liviana.' : reducidas + ' fotos eran muy pesadas y se guardarán un poco más livianas.');
    estado(txt.trim(), { error: errores > 0 });
  }

  function nombreBase() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  async function subirTanda() {
    var lote = tanda.slice(), shas = [];
    for (var i = 0; i < lote.length; i++) {
      estado('Subiendo ' + (i + 1) + ' de ' + lote.length + '…', { progreso: i / (lote.length + 1) });
      shas.push(await subirBlob(lote[i].blob));
    }
    estado('Guardando el cambio…', { progreso: lote.length / (lote.length + 1) });
    var base = nombreBase();
    var commit = await guardar(lote.length === 1 ? 'Fotos: 1 nueva' : 'Fotos: ' + lote.length + ' nuevas', async function (head) {
      var usados = {}, k = 0;
      (await listar('fotos-galeria', head)).forEach(function (a) { usados[a.toLowerCase()] = true; });
      return shas.map(function (sha) {
        var n;
        do { n = base + '-' + String(++k).padStart(2, '0') + '.jpg'; } while (usados[n]);  // nunca pisa una que ya está
        return entrada('fotos-galeria/' + n, sha);
      });
    });
    lote.forEach(function (t) { URL.revokeObjectURL(t.url); });
    tanda = [];
    vigilar(commit, '#galeria');
  }

  async function borrarGaleria() {
    var elegidas = Array.prototype.map.call(document.querySelectorAll('#galeria input:checked'), function (c) { return c.value; })
      .filter(function (a) { return FOTO.test(a) && a.indexOf('/') < 0; });
    if (!elegidas.length) return;
    var resumen = elegidas.length > 3 ? elegidas.length + ' fotos' : elegidas.join(', ');
    if (!confirm('¿Borrar ' + (elegidas.length === 1 ? 'esta foto' : 'estas ' + elegidas.length + ' fotos') + ' de la galería?')) return;
    estado('Guardando el cambio…', { progreso: 0.5 });
    var commit = await guardar('Fotos: quitar ' + resumen, async function (head) {
      var hay = await listar('fotos-galeria', head);
      return elegidas.filter(function (a) { return hay.indexOf(a) >= 0; }).map(function (a) { return entrada('fotos-galeria/' + a, null); });
    });
    galeria = galeria.filter(function (f) { return elegidas.indexOf(f.archivo) < 0; });
    pintarGaleria();
    if (commit) vigilar(commit, '#galeria'); else estado('Esas fotos ya no estaban en la galería.');
  }

  /* ---------- Token y arranque ---------- */
  function mostrar() {
    var hay = !!token();
    $('config').hidden = hay;
    $('app').hidden = !hay;
    $('pie').hidden = !hay;
    $('guia').open = !hay;
    if (hay) cargar();
  }

  $('form-token').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = $('token'), tk = input.value.trim(), err = $('token-error'), btn = ev.target.querySelector('button');
    err.hidden = true;
    if (!tk) return;
    btn.disabled = true;
    gh('', 'GET', null, tk).then(function () {
      localStorage.setItem(KEY, tk);
      input.value = '';
      estado('Listo. Este iPad ya puede subir fotos.');
      mostrar();
    }, function (e) {
      err.textContent = e.aviso ? e.message : MSG.token;
      err.hidden = false;
    }).finally(function () { btn.disabled = false; });
  });

  $('borrar-token').addEventListener('click', function () {
    if (!confirm('¿Borrar el token de este iPad? Para volver a subir fotos tendrás que pegar uno otra vez.')) return;
    localStorage.removeItem(KEY);
    watchId++;
    estado('');
    mostrar();
  });

  ['pagina', 'galeria'].forEach(function (modo) {
    $('tab-' + modo).addEventListener('click', function () {
      ['pagina', 'galeria'].forEach(function (m) {
        var on = m === modo;
        $('tab-' + m).setAttribute('aria-selected', on);
        $('tab-' + m).tabIndex = on ? 0 : -1;
        $('modo-' + m).hidden = !on;
      });
    });
  });

  $('elegir-galeria').addEventListener('click', function () { $('input-galeria').click(); });
  $('input-galeria').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files);
    this.value = '';
    if (files.length) tarea(function () { return elegirGaleria(files); });
  });
  $('subir-tanda').addEventListener('click', function () { if (tanda.length) tarea(subirTanda); });
  $('borrar-galeria').addEventListener('click', function () { tarea(borrarGaleria); });

  mostrar();
})();
