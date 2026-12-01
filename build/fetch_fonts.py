"""Descarga las fuentes de Google Fonts y genera css/fonts.css con rutas locales.

Se ejecuta una sola vez durante la preparación; la aplicación resultante no
necesita internet para nada.
"""
import pathlib
import re
import urllib.request

BASE = pathlib.Path(__file__).resolve().parent.parent
CSS_URL = (
    "https://fonts.googleapis.com/css2?"
    "family=Roboto+Mono:wght@400;500;600&"
    "family=Roboto:wght@300;400;500;700;900&"
    "display=swap"
)
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}

css = urllib.request.urlopen(
    urllib.request.Request(CSS_URL, headers=HEADERS), timeout=30
).read().decode("utf-8")

font_dir = BASE / "css" / "fonts"
font_dir.mkdir(parents=True, exist_ok=True)

urls = sorted(set(re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", css)))
for url in urls:
    name = re.sub(r"[^A-Za-z0-9._-]", "_", url.split("/")[-1])
    data = urllib.request.urlopen(url, timeout=30).read()
    (font_dir / name).write_bytes(data)
    css = css.replace(url, "fonts/" + name)

(BASE / "css" / "fonts.css").write_text(css, encoding="utf-8")
print(f"{len(urls)} archivos de fuente descargados en css/fonts/")
