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

# C. Desde el iPad

Hay una página solo para subir fotos, pensada para Safari en el iPad:

**https://folgmateo.github.io/propuesta-metamorflor-nueva/subir/**

No aparece en la web ni en Google (no hay enlaces hacia ella). Tiene dos partes:

- **Fotos de la página:** los 12 lugares de la tabla de la parte B, con la foto actual. Pulsa **Elegir foto** en un lugar y la foto se sube sola (reemplaza la anterior, aunque tuviera otra extensión). **Volver a la ilustración** quita la foto de ese lugar.
- **Galería:** pulsa **Elegir fotos**, marca varias del carrete, quita las que no quieras y pulsa **Subir**. Abajo se ven las fotos actuales de la galería; marca las que quieras borrar y pulsa **Borrar**.

La página achica cada foto antes de subirla (JPEG, 2400 px como máximo) y después te avisa cuando la web ya se actualizó.

## Configuración (una sola vez): el token

La página necesita un permiso de GitHub llamado *token*. Se guarda solo en ese iPad.

1. Entra a la página de subir fotos y pulsa el enlace **«Crear el token en GitHub»** ([este enlace](https://github.com/settings/personal-access-tokens/new?name=MetamorFlor%20iPad&description=Subir%20fotos%20de%20MetamorFlor%20desde%20el%20iPad&target_name=folgmateo&expires_in=366&contents=write&actions=read)). Inicia sesión si te lo pide.
2. Revisa el nombre («MetamorFlor iPad») y la caducidad (un año, 366 días; puedes elegir otra).
3. En **Repository access** (Acceso a repositorios) elige **Only select repositories** (Solo repositorios seleccionados) y marca **propuesta-metamorflor-nueva**. Esto no viene relleno en el enlace (GitHub no lo permite): hay que elegirlo a mano. No dejes «All repositories».
4. En **Permissions → Repository permissions** debe quedar: **Contents** en **Read and write** (Contenido: lectura y escritura) y **Actions** en **Read** (Acciones: lectura). El enlace ya lo deja así; no actives nada más.
5. Pulsa **Generate token**, copia el token (empieza por `github_pat_`) y pégalo en la página de subir fotos. GitHub solo lo muestra una vez.
6. Pulsa **Guardar en este iPad**. El token se queda en este dispositivo, no en la web.

## Ponerla en la pantalla de inicio

Hazlo en **Safari** (no en Chrome): abre la página → pulsa el botón **Compartir** (el cuadrado con la flecha hacia arriba) → **Añadir a pantalla de inicio** → ponle el nombre «Subir fotos» → **Añadir**. Queda como una app más.

## Si el token vence o se pierde

En la página, pulsa **Borrar el token de este iPad**, crea uno nuevo con el enlace del paso 1 y pégalo. El viejo se puede borrar en GitHub: **Settings → Developer settings → Fine-grained tokens**.

---

# D. Copias de seguridad y volver a una versión anterior

**Respaldo automático.** Cada vez que `subir-fotos` o `subir-fotos-pagina` van a subir o quitar fotos, antes guardan un respaldo de cómo estaba la web (en GitHub, con un nombre como `respaldo-2026-12-05-1540`). Solo verás una línea: «Respaldo guardado: …». Si subes varias veces seguidas sin otros cambios, no se repite.

**Programas** (se descargan igual que `subir-fotos`, paso A.2): `respaldo.bat` y `restaurar-version.bat` en Windows, `respaldo.sh` y `restaurar-version.sh` en Mac. Ponlos en el Escritorio; si quieres, crea accesos directos con los nombres **«MetamorFlor - Hacer respaldo»** y **«MetamorFlor - Restaurar version»** (clic derecho en el archivo → *Enviar a* → *Escritorio (crear acceso directo)* y cámbiale el nombre).

## 1. Hacer un respaldo a mano

Doble clic en **MetamorFlor - Hacer respaldo** (`respaldo.bat`; en Mac: `bash respaldo.sh`). Puedes ponerle una nota: `respaldo.bat "antes de cambiar el banner"`.

Además del respaldo en GitHub, deja una copia ZIP de toda la web en la carpeta **`MetamorFlor-respaldos`**, al lado de la carpeta de la web (en la PC de Mateo: `Documentos\MetamorFlor-respaldos`; si usas la copia por defecto, junto a `MetamorFlor-web` en tu carpeta de usuario). Al terminar te muestra la ruta exacta.

## 2. Volver a una versión anterior

1. Doble clic en **MetamorFlor - Restaurar version** (`restaurar-version.bat`; en Mac: `bash restaurar-version.sh`).
2. Verás una lista numerada: primero los **Respaldos** (los más nuevos arriba) y luego los **Cambios recientes**, con su fecha. «(robot de fotos)» son los cambios que hace GitHub solo al preparar las fotos; «(versión actual)» es como está la web ahora.
3. Escribe el número de la versión y pulsa Enter (Enter solo, o 0, cancela sin tocar nada).
4. Escribe **SI** para confirmar (cualquier otra cosa cancela).

En unos 2 minutos la web muestra esa versión. **Solo se cambian las fotos** (galería y fotos de la página); el diseño de la web no se toca. No se borra nada de forma definitiva: antes de restaurar se guarda un respaldo «Antes de restaurar …».

## 3. Deshacer

`restaurar-version.bat --deshacer` (en Mac: `bash restaurar-version.sh --deshacer`) vuelve a como estaba antes de la última restauración. También puedes abrir el programa normal y elegir el primer respaldo que dice «Antes de restaurar …». Un deshacer también se puede deshacer.

## 4. Restaurar todo (solo Mateo)

`restaurar-version.bat --todo` restaura también el diseño y el código, no solo las fotos. Pide una confirmación extra. El programa se copia solo a una carpeta temporal para correr, así que se puede abrir desde cualquier lugar.

---

# E. O mándame las fotos

También puedes mandármelas (diciéndome cuáles son para la galería y cuáles para un lugar de la página) y yo las subo.

# F. Qué pasa por dentro

Cada vez que entra una foto, GitHub la prepara para la web: la convierte a WEBP en varios tamaños (480, 960 y 1600 px de ancho; el banner también 2400), la endereza si salió girada y le quita los datos de ubicación y de la cámara. Los originales no se publican. La galería se acomoda sola a la cantidad: las primeras fotos en la página de inicio (8 en computadora, 6 en celular) y todas en "Ver más". Si no hay ninguna foto, se ven las ilustraciones de ejemplo.

# G. Problemas comunes

- **La foto no aparece:** espera 2 minutos y recarga la página.
- **La foto de la página no cambió:** revisa que el nombre sea exactamente uno de la tabla (por ejemplo `vino1`, no `vino 1` ni `vinos1`).
- **En Actions aparece una cruz roja:** avísame.
- **La foto salió girada:** se corrige sola al publicarse.
- **La foto es muy pesada:** GitHub no acepta archivos de más de 25 MB desde el navegador ni de más de 100 MB en total. Mándala por WhatsApp a ti mismo o exporta una copia más liviana desde el celular y súbela de nuevo.
- **La foto no se ve y el resto sí:** puede estar dañada. Prueba abrirla en tu computadora y vuelve a exportarla.
