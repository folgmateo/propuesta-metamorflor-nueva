# Notas para conectar metamorflor.com.gt

1. **GitHub Pages:** Settings → Pages → Source: "GitHub Actions" (la publicación la hace `.github/workflows/fotos-y-publicar.yml`). En "Custom domain" escribe `metamorflor.com.gt` y guarda; cuando el certificado esté listo, marca "Enforce HTTPS". Con despliegue por Actions no hace falta un archivo `CNAME` en el repositorio.
2. **DNS (en el proveedor del dominio):**
   - Dominio raíz `metamorflor.com.gt`: registros A a `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (y AAAA a `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`).
   - `www`: registro CNAME a `folgmateo.github.io`.
   - Opcional: verificar el dominio en Settings de la cuenta → Pages, para que nadie más pueda usarlo.
3. **`index.html`:** cambiar `https://folgmateo.github.io/propuesta-metamorflor-nueva/` por `https://metamorflor.com.gt/` en `<link rel="canonical">`, `og:url`, `og:image` y la `url` (y la imagen) del JSON-LD.
4. **Contador de visitas (Abacus):** en `assets/js/main.js` solo suma si el dominio termina en `.github.io`. Cambia esa condición por el dominio nuevo (`/metamorflor\.com\.gt$/`). Si quieres empezar de cero, cambia también la clave `metamorflor-nueva/visitantes`.
5. **Textos de muestra:** quitar cualquier texto que diga "demo", "propuesta" o "muestra" (revisa `index.html`, el título y las descripciones) y actualizar `SOURCES.md` si deja de ser una muestra.
6. **Buscadores:** si se agrega `robots.txt` o `sitemap.xml` en la raíz, el workflow ya los publica. El sitemap debe usar `https://metamorflor.com.gt/`. Después, darlo de alta en Google Search Console.
7. **Scripts de subida:** `subir-fotos.bat`, `subir-fotos.sh`, `subir-fotos-pagina.bat` y `subir-fotos-pagina.sh` muestran la dirección del sitio en el mensaje final; cambia `SITE` por la nueva en los cuatro. Las fotos viven en `fotos-galeria/` y `fotos-pagina/`; no dependen del dominio.
8. **Página en inglés (`/en/`):** se edita solo `index.html` (los textos en inglés van en `data-en` / `data-en-<atributo>`). `python scripts/generar_en.py` crea `en/index.html`; el workflow lo vuelve a generar en cada publicación, así que nunca hace falta editar `en/index.html` a mano. Las rutas a `assets/` y a las fotos van desde la raíz (`/assets/...`) para que sirvan desde `/en/`.
