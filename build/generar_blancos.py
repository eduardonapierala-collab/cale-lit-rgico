"""Genera copias en blanco de los simbolos SVG de img/ dentro de img/blancos/.

Los originales se conservan intactos. Solo se cambia el color de relleno y de
trazo negro por blanco, de modo que las copias se vean directamente sobre el
panel azul oscuro sin filtros CSS.

Uso:  python build/generar_blancos.py
"""

from pathlib import Path
import re

RAIZ = Path(__file__).resolve().parents[1]
ORIGEN = RAIZ / "img"
DESTINO = ORIGEN / "blancos"

BLANCO = "#FFFFFF"
# Colores que se consideran "negro" en los SVG de origen.
NEGROS = {"black", "#000", "#000000", "#1d1d1b", "rgb(0,0,0)", "rgb(0, 0, 0)"}


def a_blanco(texto: str) -> str:
    def sustituir(match: re.Match) -> str:
        atributo, comilla, valor = match.group(1), match.group(2), match.group(3)
        if valor.strip().lower() in NEGROS:
            return f'{atributo}={comilla}{BLANCO}{comilla}'
        return match.group(0)

    patron = re.compile(
        r'(fill|stroke)\s*=\s*(["\'])(black|#000|#000000|#1d1d1b|rgb\(0,\s*0,\s*0\))\2',
        re.IGNORECASE,
    )
    return patron.sub(sustituir, texto)


def main() -> None:
    DESTINO.mkdir(exist_ok=True)
    generados = []
    for archivo in sorted(ORIGEN.glob("*.svg")):
        original = archivo.read_text(encoding="utf-8")
        copia = a_blanco(original)
        salida = DESTINO / archivo.name
        salida.write_text(copia, encoding="utf-8")
        generados.append(archivo.name)
    print(f"Generados {len(generados)} SVG blancos en {DESTINO}:")
    for nombre in generados:
        print(" -", nombre)


if __name__ == "__main__":
    main()
