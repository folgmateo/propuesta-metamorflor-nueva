# Cómo subir fotos a la web de MetamorFlor

La galería de la web se arma sola con las fotos que pongas en la carpeta `fotos`. No hace falta programar ni usar ninguna inteligencia artificial.

## 1. La forma más fácil: desde el navegador (también desde el celular)

1. Entra a https://github.com/folgmateo/propuesta-metamorflor-nueva con tu cuenta de GitHub.
2. Abre la carpeta **`fotos`**.
3. Arriba de la lista de archivos, pulsa **"Add file"** → **"Upload files"**.
4. Arrastra las fotos o pulsa "choose your files" para elegirlas (hasta 100 por vez y máximo 25 MB cada una). Sirven JPG, PNG, HEIC (las del iPhone) y WEBP, con cualquier nombre.
5. Pulsa el botón verde **"Commit changes"**.

En unos 2 minutos la web se actualiza sola. Puedes ver el avance en la pestaña **Actions** del repositorio: un círculo amarillo quiere decir que está trabajando y una palomita verde, que ya está lista. Si el navegador sigue mostrando la versión anterior, recarga la página.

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

## 3. O mándame las fotos

También puedes mandármelas y yo las subo.

## 4. Textos y orden (opcional)

Dentro de `fotos` hay dos archivos que puedes editar en GitHub (abre el archivo y pulsa el lápiz ✏️, luego "Commit changes"):

- **`descripciones.txt`**: un texto para cada foto, que se ve en la galería y en el mensaje de WhatsApp. Una línea por foto:
  ```
  ramo-rosas.jpg | Ramo de rosas para aniversario | Anniversary rose bouquet
  ```
  El texto en inglés es opcional. Las mayúsculas del nombre del archivo no importan.
- **`orden.txt`**: los nombres de las fotos que quieres primero, uno por línea. Las demás van después, de la más nueva a la más vieja.

Las líneas que empiezan con `#` son ejemplos y no cuentan.

## 5. Quitar una foto

En github.com abre la carpeta `fotos`, pulsa la foto, luego el menú **"..."** arriba a la derecha → **"Delete file"** → **"Commit changes"**. La web se actualiza sola.

Con el programa: `subir-fotos.bat --quitar "nombre.jpg"` (en Mac: `bash subir-fotos.sh --quitar "nombre.jpg"`).

## 6. Qué pasa por dentro

Cada vez que entra una foto, GitHub la prepara para la web: la convierte a WEBP en 3 tamaños (480, 960 y 1600 px de ancho), la endereza si salió girada y le quita los datos de ubicación y de la cámara. La galería se acomoda sola a la cantidad: las primeras fotos en la página de inicio (8 en computadora, 6 en celular) y todas en "Ver más". Si no hay ninguna foto, se ven las ilustraciones de ejemplo.

## 7. Problemas comunes

- **La foto no aparece:** espera 2 minutos y recarga la página.
- **En Actions aparece una cruz roja:** avísame.
- **La foto salió girada:** se corrige sola al publicarse.
- **La foto es muy pesada:** GitHub no acepta archivos de más de 25 MB desde el navegador ni de más de 100 MB en total. Mándala por WhatsApp a ti mismo o exporta una copia más liviana desde el celular y súbela de nuevo.
- **La foto no se ve y el resto sí:** puede estar dañada. Prueba abrirla en tu computadora y vuelve a exportarla.
