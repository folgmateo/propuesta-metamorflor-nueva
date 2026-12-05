# Cómo subir fotos a la web de MetamorFlor

Hay dos carpetas de fotos. No hace falta programar ni usar ninguna inteligencia artificial.

- **`fotos-galeria`**: la galería. Pones fotos con cualquier nombre y la galería se arma sola.
- **`fotos-pagina`**: las fotos fijas de la página (el fondo del inicio, los carteles y el anillo). Aquí **el nombre de la foto decide dónde aparece**.

---

# A. Galería (`fotos-galeria`)

## 1. La forma más fácil: desde el navegador (también desde el celular)

1. Entra a https://github.com/folgmateo/propuesta-metamorflor-nueva con tu cuenta de GitHub.
2. Abre la carpeta **`fotos-galeria`**.
3. Arriba de la lista de archivos, pulsa **"Add file"** → **"Upload files"**.
4. Arrastra las fotos o pulsa "choose your files" para elegirlas (hasta 100 por vez y máximo 25 MB cada una). Sirven JPG, PNG, HEIC (las del iPhone) y WEBP, con cualquier nombre.
5. Pulsa el botón verde **"Commit changes"**.

En unos 2 minutos la web se actualiza sola. Puedes ver el avance en la pestaña **Actions** del repositorio: un círculo amarillo quiere decir que está trabajando y una palomita verde, que ya está lista. Si el navegador sigue mostrando la versión anterior, recarga la página.

**Tope de 150 fotos.** La galería guarda como máximo 150. Si subes más, las más antiguas se quitan solas (la foto y sus copias para la web) para quedar en 150.

## 2. Con el programa de subida en tu computadora

Sirve para subir muchas fotos de una vez sin abrir el navegador.

**Configuración (una sola vez)**

- **Windows:** instala Git desde https://git-scm.com/install/windows dejando todas las opciones como vienen. Eso incluye "Git Credential Manager", que es lo que abre la ventana para iniciar sesión en GitHub la primera vez que subes algo.
  Luego abre https://github.com/folgmateo/propuesta-metamorflor-nueva/blob/main/subir-fotos.bat, pulsa el botón de descarga ("Download raw file") y guarda `subir-fotos.bat` en el escritorio.
- **Mac:** instala Git desde https://git-scm.com/install/mac. Descarga `subir-fotos.sh` de la misma forma y guárdalo en el escritorio.

**Uso**

- **Windows:** arrastra las fotos (o una carpeta con fotos) encima de `subir-fotos.bat`. También puedes ponerlas en la carpeta `MetamorFlor-fotos-para-subir` (dentro de tu carpeta de usuario) y darle doble clic a `subir-fotos.bat`; las que se suban pasan a `MetamorFlor-fotos-para-subir\ya-subidas`, sin borrarse.
- **Mac:** abre la app Terminal, escribe `bash ` (con un espacio), arrastra `subir-fotos.sh` a la ventana, arrastra también las fotos y pulsa Enter. Sin fotos, usa la carpeta `MetamorFlor-fotos-para-subir` de tu carpeta de inicio.

La primera vez descarga la web en la carpeta `MetamorFlor-web` (dentro de tu carpeta de usuario) y te pide iniciar sesión en GitHub. Después solo sube lo nuevo: si una foto ya estaba, la salta. Funciona sin ninguna IA.

## 3. Textos y orden (opcional)

Dentro de `fotos-galeria` hay dos archivos que puedes editar en GitHub (abre el archivo y pulsa el lápiz ✏️, luego "Commit changes"):

- **`descripciones.txt`**: un texto para cada foto, que se ve en la galería y en el mensaje de WhatsApp. Una línea por foto:
  ```
  ramo-rosas.jpg | Ramo de rosas para aniversario | Anniversary rose bouquet
  ```
  El texto en inglés es opcional. Las mayúsculas del nombre del archivo no importan.
- **`orden.txt`**: los nombres de las fotos que quieres primero, uno por línea. Las demás van después, de la más nueva a la más vieja. (Si se pasa del tope de 150, se quitan las más antiguas aunque estén en esta lista.)

Las líneas que empiezan con `#` son ejemplos y no cuentan.

## 4. Quitar una foto de la galería

En github.com abre la carpeta `fotos-galeria`, pulsa la foto, luego el menú **"..."** arriba a la derecha → **"Delete file"** → **"Commit changes"**. La web se actualiza sola.

Con el programa: `subir-fotos.bat --quitar "nombre.jpg"` (en Mac: `bash subir-fotos.sh --quitar "nombre.jpg"`).

---

# B. Fotos de la página (`fotos-pagina`)

Son las fotos de lugares fijos de la web. **El nombre de la foto la pone en su lugar.** Da igual la extensión (`.jpg`, `.png`, `.heic`, `.webp`) y las mayúsculas: `Vino1.JPG` y `vino1.png` van al mismo lugar.

| Nombre | Dónde aparece |
|---|---|
| `banner` | Fondo del inicio, detrás del texto y del medallón (con un velo vino para que el texto se lea) |
| `flores1` | Cartel de Flores en «Lo que ofrecemos» |
| `vino1` | Cartel de Vinos en «Lo que ofrecemos» |
| `queso1` | Cartel de Quesos en «Lo que ofrecemos» |
| `anillo-flores` | Anillo 360°, tarjeta Flores |
| `anillo-vino` | Anillo 360°, tarjeta Vinos |
| `anillo-queso` | Anillo 360°, tarjeta Quesos |
| `anillo-aniversario` | Anillo 360°, Aniversarios |
| `anillo-cumple` | Anillo 360°, Cumpleaños |
| `anillo-sorpresa` | Anillo 360°, Sorpresas |
| `anillo-madre` | Anillo 360°, Día de la Madre |
| `anillo-medida` | Anillo 360°, A la medida |

- Si un lugar no tiene foto, se ve la ilustración o el fondo de siempre.
- **Un mismo nombre reemplaza la foto anterior**, aunque cambie la extensión: si subes `vino1.jpg` y antes había `vino1.png`, la nueva aparece en el mismo lugar. Los visitantes ven la nueva enseguida (no se queda la vieja guardada en su navegador).
- Una foto con otro nombre no se usa (y no va a la galería por error).
- Para el banner sirve mejor una foto horizontal y grande.

## 1. Desde el navegador o el celular

1. Cambia el nombre de la foto a uno de la tabla (por ejemplo `vino1.jpg`). En el celular puedes hacerlo en la app Archivos antes de subirla.
2. Entra a https://github.com/folgmateo/propuesta-metamorflor-nueva, abre la carpeta **`fotos-pagina`** → **"Add file"** → **"Upload files"**, elige la foto y pulsa **"Commit changes"**.
3. Si ya había una foto con ese nombre pero **otra extensión** (por ejemplo `vino1.png`), bórrala también (pulsa la foto → **"..."** → **"Delete file"** → **"Commit changes"**). Si te olvidas, la web usa la más nueva y avisa en Actions, así que igual se ve bien.

En unos 2 minutos la foto aparece en su lugar.

## 2. Con el programa `subir-fotos-pagina`

Se descarga igual que `subir-fotos` (paso A.2): `subir-fotos-pagina.bat` en Windows, `subir-fotos-pagina.sh` en Mac.

- **Windows:** arrastra las fotos ya nombradas (por ejemplo `vino1.jpg`, `banner.jpg`) encima de `subir-fotos-pagina.bat`. O ponlas en la carpeta `MetamorFlor-fotos-pagina-para-subir` (dentro de tu carpeta de usuario; se crea sola la primera vez) y dale doble clic; las que se suban pasan a `ya-subidas`, sin borrarse.
- **Mac:** en Terminal, `bash ` + arrastra `subir-fotos-pagina.sh` + arrastra las fotos y pulsa Enter. Sin fotos, usa la carpeta `MetamorFlor-fotos-pagina-para-subir` de tu carpeta de inicio.

El programa borra la foto anterior del mismo lugar (con cualquier extensión), pone la nueva y la sube. Si un nombre no es de la tabla, te avisa, te muestra los nombres válidos y no la sube.

**Quitar una foto y volver a la ilustración:** `subir-fotos-pagina.bat --quitar vino1` (en Mac: `bash subir-fotos-pagina.sh --quitar vino1`). Desde github.com: borra el archivo de `fotos-pagina` como en A.4.

---

# C. O mándame las fotos

También puedes mandármelas (diciéndome cuáles son para la galería y cuáles para un lugar de la página) y yo las subo.

# D. Qué pasa por dentro

Cada vez que entra una foto, GitHub la prepara para la web: la convierte a WEBP en varios tamaños (480, 960 y 1600 px de ancho; el banner también 2400), la endereza si salió girada y le quita los datos de ubicación y de la cámara. Los originales no se publican. La galería se acomoda sola a la cantidad: las primeras fotos en la página de inicio (8 en computadora, 6 en celular) y todas en "Ver más". Si no hay ninguna foto, se ven las ilustraciones de ejemplo.

# E. Problemas comunes

- **La foto no aparece:** espera 2 minutos y recarga la página.
- **La foto de la página no cambió:** revisa que el nombre sea exactamente uno de la tabla (por ejemplo `vino1`, no `vino 1` ni `vinos1`).
- **En Actions aparece una cruz roja:** avísame.
- **La foto salió girada:** se corrige sola al publicarse.
- **La foto es muy pesada:** GitHub no acepta archivos de más de 25 MB desde el navegador ni de más de 100 MB en total. Mándala por WhatsApp a ti mismo o exporta una copia más liviana desde el celular y súbela de nuevo.
- **La foto no se ve y el resto sí:** puede estar dañada. Prueba abrirla en tu computadora y vuelve a exportarla.
