#!/usr/bin/env python3
"""Prepara las fotos de la web. Un solo comando para las dos carpetas:

- fotos-galeria/: la galería. Webp en fotos-galeria/web/ y manifiesto fotos-galeria/fotos.json.
  Tope de MAX_GALERIA fotos: si hay más, se borran las más antiguas (original y webp).
- fotos-pagina/: fotos fijas por nombre (banner, vino1, anillo-flores...). Webp con hash en el
  nombre en fotos-pagina/web/ y fotos-pagina/pagina.json.

Uso: python3 scripts/procesar_fotos.py   (requiere Pillow y pillow-heif, ver scripts/requirements.txt)
Sin IA: solo redimensiona, endereza la rotación, quita metadatos y arma los manifiestos.
"""
import base64
import hashlib
import io
import json
import re
import subprocess
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:  # sin pillow-heif solo fallan las HEIC, con aviso
    pillow_heif = None

ROOT = Path(__file__).resolve().parent.parent
FOTOS = ROOT / "fotos-galeria"
WEB = FOTOS / "web"
MANIFEST = FOTOS / "fotos.json"
PAGINA = ROOT / "fotos-pagina"
WEB_P = PAGINA / "web"
MANIFEST_P = PAGINA / "pagina.json"
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".webp"}
WIDTHS = (480, 960, 1600)
MAX_GALERIA = 150
# Huecos fijos de la página: el nombre del archivo (sin extensión) decide el lugar
HUECOS = ("banner", "flores1", "vino1", "queso1",
          "anillo-flores", "anillo-vino", "anillo-queso", "anillo-aniversario",
          "anillo-cumple", "anillo-sorpresa", "anillo-madre", "anillo-medida")
CREAM = (0xF6, 0xEF, 0xE6)
SRGB = ImageCms.createProfile("sRGB")


def slug(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:40].strip("-")
    return s or "foto"


def read_pairs(path):
    """Líneas no vacías y sin '#', partidas por '|'. Clave: nombre de archivo en minúsculas."""
    out = []
    if path.exists():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if line and not line.startswith("#"):
                parts = [p.strip() for p in line.split("|")]
                out.append((parts[0].lower(), parts[1:]))
    return out


def added_date(path):
    rel = path.relative_to(ROOT).as_posix()
    try:
        r = subprocess.run(["git", "log", "--diff-filter=A", "--follow", "--format=%cI", "--", rel],
                           cwd=ROOT, capture_output=True, text=True, check=True)
        lines = r.stdout.strip().splitlines()
        if lines:
            return lines[-1]
    except (OSError, subprocess.CalledProcessError):
        pass
    return datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat(timespec="seconds")


def to_rgb(im):
    im = ImageOps.exif_transpose(im)
    icc = im.info.get("icc_profile")
    if im.mode in ("RGBA", "LA", "PA") or (im.mode == "P" and "transparency" in im.info):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, CREAM)
        bg.paste(im, mask=im.getchannel("A"))
        im = bg
    elif im.mode != "RGB":
        im = im.convert("RGB")
    if icc:  # p. ej. Display P3 del iPhone: pasar a sRGB antes de tirar el perfil
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB, outputMode="RGB")
        except Exception:
            pass
    clean = Image.new("RGB", im.size)  # imagen nueva: sin exif, icc ni xmp
    clean.paste(im)
    return clean


def process(src, pid, web=WEB, all_widths=WIDTHS):
    if src.suffix.lower() in (".heic", ".heif") and not pillow_heif:
        raise RuntimeError("falta instalar pillow-heif para leer fotos HEIC")
    web.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as raw:
        im = to_rgb(raw)
    w, h = im.size
    widths = sorted({min(x, w) for x in all_widths})  # una foto de 900 px da 480 y 900
    sizes = []
    for tw in widths:
        th = max(1, round(h * tw / w))
        out = im if tw == w else im.resize((tw, th), Image.Resampling.LANCZOS)
        dest = web / f"{pid}-{tw}.webp"
        out.save(dest, "WEBP", quality=78, method=6)
        sizes.append({"w": tw, "src": f"{web.relative_to(ROOT).as_posix()}/{dest.name}", "h": th})
    tiny = im.resize((24, max(1, round(h * 24 / w))), Image.Resampling.BOX)
    buf = io.BytesIO()
    tiny.save(buf, "WEBP", quality=40)
    r, g, b = im.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    return {
        "ancho": sizes[-1]["w"], "alto": sizes[-1]["h"],
        "tamanos": [{"w": s["w"], "src": s["src"]} for s in sizes],
        "lqip": "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode(),
        "color": f"#{r:02x}{g:02x}{b:02x}",
    }


def load_json(path, key):
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8")).get(key) or {}
        except (ValueError, AttributeError):
            print(f"Aviso: {path.name} estaba dañado; se vuelve a generar.")
    return {}


def write_json(path, data):
    text = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    if not path.exists() or path.read_text(encoding="utf-8") != text:
        path.write_text(text, encoding="utf-8", newline="\n")


def clean_web(web, keep):
    """Borra los webp que ya no usa nadie. Devuelve cuántas fotos distintas se quitaron."""
    stale = set()
    if web.exists():
        for p in web.glob("*.webp"):
            if p.name not in keep:
                stale.add(p.name.rsplit("-", 1)[0])
                p.unlink()
    return len(stale)


def reuse(prev, keys):
    if prev and all((ROOT / t["src"]).exists() for t in prev.get("tamanos", [])) and all(k in prev for k in keys):
        return {k: prev[k] for k in keys}
    return None


def galeria():
    FOTOS.mkdir(exist_ok=True)
    try:
        old = {f["id"]: f for f in load_json(MANIFEST, "fotos")}
    except (KeyError, TypeError):
        old = {}
    desc = dict(read_pairs(FOTOS / "descripciones.txt"))
    order = [name for name, _ in read_pairs(FOTOS / "orden.txt")]

    fotos, seen, dups, nuevas = [], set(), {}, 0
    for src in sorted(p for p in FOTOS.iterdir() if p.is_file() and p.suffix.lower() in EXTS):
        try:
            pid = slug(src.stem) + "-" + hashlib.sha1(src.read_bytes()).hexdigest()[:8]
            if pid in seen:
                print(f"Aviso: «{src.name}» es la misma foto que otra ya incluida; se usa una sola vez.")
                dups.setdefault(pid, []).append(src)
                continue
            data = reuse(old.get(pid), ("ancho", "alto", "tamanos", "lqip", "color"))
            if not data:
                data = process(src, pid)
                nuevas += 1
            seen.add(pid)
            textos = desc.get(src.name.lower(), [])
            es = textos[0] if textos else ""
            en = textos[1] if len(textos) > 1 and textos[1] else es
            fotos.append({"id": pid, "archivo": src.name, **data, "agregada": added_date(src),
                          "texto_es": es, "texto_en": en})
        except Exception as e:  # una foto dañada no detiene a las demás
            print(f"Aviso: no se pudo procesar «{src.name}» ({e}). Se omite; revisa que sea una foto válida.")

    # Tope: si hay más de MAX_GALERIA, se borran las más antiguas (orden.txt no las protege)
    if len(fotos) > MAX_GALERIA:
        fotos.sort(key=lambda f: (f["agregada"], f["archivo"].lower()))
        sobran, fotos = fotos[:len(fotos) - MAX_GALERIA], fotos[len(fotos) - MAX_GALERIA:]
        for f in sobran:
            for p in [FOTOS / f["archivo"], *dups.get(f["id"], [])]:
                p.unlink(missing_ok=True)
        print(f"Se quitaron {len(sobran)} fotos antiguas para no pasar de {MAX_GALERIA}.")

    # Primero las de orden.txt (en ese orden); luego de la más nueva a la más vieja, desempate por nombre
    rank = {name: i for i, name in enumerate(order)}
    fotos.sort(key=lambda f: f["archivo"].lower())
    fotos.sort(key=lambda f: f["agregada"], reverse=True)
    fotos.sort(key=lambda f: rank.get(f["archivo"].lower(), len(rank)))

    quitadas = clean_web(WEB, {Path(t["src"]).name for f in fotos for t in f["tamanos"]})
    write_json(MANIFEST, {"version": 1, "total": len(fotos), "fotos": fotos})
    print(f"Galería: {len(fotos)} fotos en total, {nuevas} nuevas procesadas, {quitadas} quitadas")


def pagina():
    """Una foto por hueco. Si hay dos para el mismo hueco (p. ej. vino1.png y vino1.jpg), gana la más nueva."""
    PAGINA.mkdir(exist_ok=True)
    old = load_json(MANIFEST_P, "huecos")
    por_hueco = {}
    for src in sorted(p for p in PAGINA.iterdir() if p.is_file() and p.suffix.lower() in EXTS):
        hueco = src.stem.lower()
        if hueco not in HUECOS:
            print(f"Aviso: «{src.name}» no tiene un nombre de la lista ({', '.join(HUECOS)}); no se usa.")
            continue
        por_hueco.setdefault(hueco, []).append(src)

    huecos, nuevas = {}, 0
    for hueco in HUECOS:
        cands = sorted(por_hueco.get(hueco, []), key=lambda p: (added_date(p), p.stat().st_mtime), reverse=True)
        if len(cands) > 1:
            print(f"Aviso: hay {len(cands)} fotos para «{hueco}»; se usa la más nueva, «{cands[0].name}». "
                  f"Puedes borrar: {', '.join(p.name for p in cands[1:])}.")
        for src in cands:
            try:
                v = hashlib.sha1(src.read_bytes()).hexdigest()[:8]
                prev = old.get(hueco)
                data = reuse(prev, ("ancho", "alto", "tamanos", "color")) if prev and prev.get("v") == v else None
                if not data:
                    widths = WIDTHS + (2400,) if hueco == "banner" else WIDTHS
                    data = {k: v2 for k, v2 in process(src, f"{hueco}-{v}", WEB_P, widths).items() if k != "lqip"}
                    nuevas += 1
                huecos[hueco] = {"v": v, "archivo": src.name, **data}
                break
            except Exception as e:  # si la más nueva está dañada, se prueba la anterior
                print(f"Aviso: no se pudo procesar «{src.name}» ({e}). Revisa que sea una foto válida.")

    quitadas = clean_web(WEB_P, {Path(t["src"]).name for f in huecos.values() for t in f["tamanos"]})
    write_json(MANIFEST_P, {"version": 1, "huecos": huecos})
    print(f"Página: {len(huecos)} de {len(HUECOS)} huecos con foto, {nuevas} nuevas procesadas, {quitadas} quitadas")


def main():
    galeria()
    pagina()
    return 0


if __name__ == "__main__":
    sys.exit(main())
