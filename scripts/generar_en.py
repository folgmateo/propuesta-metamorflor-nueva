"""Genera en/index.html (página en inglés) a partir de index.html.

Uso: python scripts/generar_en.py
Se edita SOLO index.html: los textos en inglés ya viven ahí en data-en / data-en-<atributo>.
Este script los pone como contenido real (para Google) y guarda el español en data-es / data-es-<atributo>
para que el botón ES siga cambiando de idioma sin recargar. El workflow lo corre en cada publicación.
Solo biblioteca estándar.
"""
import html
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ATRIBUTOS = ('aria-label', 'aria-roledescription', 'alt', 'href', 'content', 'title')  # los mismos que traduce assets/js/main.js


def esc_attr(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;').replace('>', '&gt;')


def traducir_texto(m):
    tag, antes, en, despues, interior = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)
    if re.search(r'<' + tag + r'\b', interior):
        sys.exit(f'generar_en: <{tag} data-en> anidado, no se puede traducir con seguridad: {interior[:80]}')
    # main.js hace el.innerHTML = getAttribute('data-en'): el valor decodificado es HTML
    return f'<{tag}{antes} data-en="{en}"{despues} data-es="{esc_attr(interior)}">{html.unescape(en)}</{tag}>'


def traducir_atributos(m):
    etiqueta = m.group(0)
    for a in ATRIBUTOS:
        en = re.search(r'\sdata-en-' + a + r'="([^"]*)"', etiqueta)
        if not en:
            continue
        orig = re.search(r'(\s)' + a + r'="([^"]*)"', etiqueta)
        if not orig:
            sys.exit(f'generar_en: data-en-{a} sin {a}: {etiqueta[:80]}')
        etiqueta = (etiqueta[:orig.start()] + f'{orig.group(1)}{a}="{en.group(1)}" data-es-{a}="{orig.group(2)}"'
                    + etiqueta[orig.end():])
    return etiqueta


def generar(es):
    total = len(re.findall(r'\sdata-en="', es))
    s, n = re.subn(r'<(\w+)([^>]*?)\sdata-en="([^"]*)"([^>]*)>(.*?)</\1>', traducir_texto, es, flags=re.S)
    assert n == total, f'se tradujeron {n} de {total} textos data-en'
    s = re.sub(r'<\w+\s[^>]*\sdata-en-[a-z-]+="[^"]*"[^>]*>', traducir_atributos, s)
    for viejo, nuevo in [
        ('<html lang="es-GT">', '<html lang="en">'),
        ('<link rel="canonical" href="https://metamorflor.com.gt/">', '<link rel="canonical" href="https://metamorflor.com.gt/en/">'),
        ('<meta property="og:url" content="https://metamorflor.com.gt/">', '<meta property="og:url" content="https://metamorflor.com.gt/en/">'),
        ('<meta property="og:locale" content="es_GT">', '<meta property="og:locale" content="en_US">'),
        ('<meta property="og:locale:alternate" content="en_US">', '<meta property="og:locale:alternate" content="es_GT">'),
        ('data-lang="es" aria-pressed="true"', 'data-lang="es" aria-pressed="false"'),
        ('data-lang="en" aria-pressed="false"', 'data-lang="en" aria-pressed="true"'),
    ]:
        assert s.count(viejo) == 1, f'no se encontró exactamente una vez: {viejo}'
        s = s.replace(viejo, nuevo)
    # Autochequeo: rutas relativas romperían /en/; todo debe ir desde la raíz
    rel = re.findall(r'(?:src|href)="(?:assets|fotos-galeria|fotos-pagina)/', s)
    assert not rel, f'rutas relativas en index.html: {rel[:3]}'
    assert len(re.findall(r'\sdata-es="', s)) == total
    return s


if __name__ == '__main__':
    salida = RAIZ / 'en' / 'index.html'
    salida.parent.mkdir(exist_ok=True)
    salida.write_text(generar((RAIZ / 'index.html').read_text(encoding='utf-8')), encoding='utf-8')
    print(f'Listo: {salida.relative_to(RAIZ)}')
