#!/usr/bin/env python3
"""Convierte las fotos de fotos/ en webp para la web y escribe fotos/fotos.json.

Uso: python3 scripts/procesar_fotos.py   (requiere Pillow y pillow-heif, ver scripts/requirements.txt)
Sin IA: solo redimensiona, endereza la rotación, quita metadatos y arma el manifiesto.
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
FOTOS = ROOT / "fotos"
WEB = FOTOS / "web"
MANIFEST = FOTOS / "fotos.json"
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".webp"}
WIDTHS = (480, 960, 1600)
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


def process(src, pid):
    with Image.open(src) as raw:
        im = to_rgb(raw)
    w, h = im.size
    widths = [x for x in WIDTHS if x <= w] or [w]
    sizes = []
    for tw in widths:
        th = max(1, round(h * tw / w))
        out = im if tw == w else im.resize((tw, th), Image.Resampling.LANCZOS)
        dest = WEB / f"{pid}-{tw}.webp"
        out.save(dest, "WEBP", quality=78, method=6)
        sizes.append({"w": tw, "src": f"fotos/web/{dest.name}", "h": th})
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


def main():
    FOTOS.mkdir(exist_ok=True)
    old = {}
    if MANIFEST.exists():
        try:
            old = {f["id"]: f for f in json.loads(MANIFEST.read_text(encoding="utf-8")).get("fotos", [])}
        except (ValueError, KeyError, TypeError):
            print("Aviso: fotos.json estaba dañado; se vuelve a generar.")
    desc = dict(read_pairs(FOTOS / "descripciones.txt"))
    order = [name for name, _ in read_pairs(FOTOS / "orden.txt")]

    fotos, seen, nuevas = [], set(), 0
    for src in sorted(p for p in FOTOS.iterdir() if p.is_file() and p.suffix.lower() in EXTS):
        try:
            pid = slug(src.stem) + "-" + hashlib.sha1(src.read_bytes()).hexdigest()[:8]
            if pid in seen:
                print(f"Aviso: «{src.name}» es la misma foto que otra ya incluida; se usa una sola vez.")
                continue
            prev = old.get(pid)
            if prev and prev.get("lqip") and all((ROOT / t["src"]).exists() for t in prev.get("tamanos", [])):
                data = {k: prev[k] for k in ("ancho", "alto", "tamanos", "lqip", "color")}
            else:
                if src.suffix.lower() in (".heic", ".heif") and not pillow_heif:
                    raise RuntimeError("falta instalar pillow-heif para leer fotos HEIC")
                WEB.mkdir(exist_ok=True)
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

    # Primero las de orden.txt (en ese orden); luego de la más nueva a la más vieja, desempate por nombre
    rank = {name: i for i, name in enumerate(order)}
    fotos.sort(key=lambda f: f["archivo"].lower())
    fotos.sort(key=lambda f: f["agregada"], reverse=True)
    fotos.sort(key=lambda f: rank.get(f["archivo"].lower(), len(rank)))

    keep = {Path(t["src"]).name for f in fotos for t in f["tamanos"]}
    quitadas = 0
    if WEB.exists():
        stale_ids = set()
        for p in WEB.glob("*.webp"):
            if p.name not in keep:
                stale_ids.add(p.name.rsplit("-", 1)[0])
                p.unlink()
        quitadas = len(stale_ids)

    text = json.dumps({"version": 1, "total": len(fotos), "fotos": fotos}, ensure_ascii=False, indent=1) + "\n"
    if not MANIFEST.exists() or MANIFEST.read_text(encoding="utf-8") != text:
        MANIFEST.write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(fotos)} fotos en total, {nuevas} nuevas procesadas, {quitadas} quitadas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
