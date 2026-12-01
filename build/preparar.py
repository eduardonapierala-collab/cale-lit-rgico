"""Genera index.html a partir de la muestra, sustituyendo las CDNs por archivos locales.

El original se deja intacto. Este script solo se usa al preparar la aplicación.
"""
import pathlib
import re

RAIZ = pathlib.Path(__file__).resolve().parents[2]
ORIGINAL = RAIZ / "calendario-liturgico" / "calendario_lit_rgico.html"
DESTINO = RAIZ / "calendario-liturgico-app" / "index.html"

html = ORIGINAL.read_text(encoding="utf-8")

# 1. Sustituir Google Fonts + Tailwind CDN + D3 CDN por estilos locales.
fin_title = html.index("</title>") + len("</title>")
fin_head = html.index("</head>")
head_local = """
  <!-- Todo local: sin peticiones a internet -->
  <link rel="icon" href="favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="css/fonts.css" />
  <link rel="stylesheet" href="css/app.css" />
"""
html = html[:fin_title] + head_local + html[fin_head:]

# 2. Mover la lógica a archivos JS locales.
marcador = "  <!-- APPLICATION LOGIC & D3 VISUALIZATIONS -->"
inicio_script = html.index("  <script>", html.index(marcador))
fin_script = html.index("  </script>", inicio_script) + len("  </script>")
scripts_locales = """  <!-- Dependencias y lógica, todas dentro de la carpeta de la app -->
  <script src="js/d3.v7.min.js"></script>
  <script src="js/gsap.min.js"></script>
  <script src="js/calendario.js"></script>
  <script src="js/app.js"></script>"""
html = html[:inicio_script] + scripts_locales + html[fin_script:]

# 3. Pequeñas mejoras de marcado.
html = html.replace(
    'id="detail-panel" class=',
    'id="detail-panel" aria-live="polite" class=',
    1,
)

# Logotipo del usuario (200x325): se muestra directamente, sin cajetín.
# Sustituye logo.svg por tu imagen o ajusta las clases de #logo-cabecera.
ancla_brand = '        <div class="flex items-start sm:items-center gap-3.5">\n'
espacio_logo = '''        <div class="flex items-start sm:items-center gap-3.5">
          <!-- LOGOTIPO LOCAL (200x325): sin cajetín, escalado conservando proporción. -->
          <img id="logo-cabecera" src="logo.svg" alt="Logotipo del Calendario Litúrgico" class="h-14 object-contain shrink-0" />
'''
html = html.replace(ancla_brand, espacio_logo, 1)

# Botón para activar/desactivar los sonidos sintéticos de la rueda.
ancla_rueda = '        <!-- SVG Container -->\n        <div id="wheel-chart-container"'
boton_sonido = '''        <div class="flex justify-end -mt-2 mb-1">
          <button id="btn-sonido" type="button" aria-pressed="true" title="Activar o desactivar los sonidos de la rueda" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold transition">
            <span id="icono-sonido" aria-hidden="true">🔊</span><span id="texto-sonido">Sonido</span>
          </button>
        </div>

'''
html = html.replace(ancla_rueda, boton_sonido + ancla_rueda, 1)

# La leyenda de la rueda usa el mismo azul claro que los arcos y el centro.
html = html.replace(
    '<circle cx="12" cy="12" r="9" fill="#0F172A" stroke="#94A3B8" stroke-width="2"/>',
    '<circle cx="12" cy="12" r="9" fill="#334155" stroke="#CBD5E1" stroke-width="2"/>',
    1,
)

ancla_hoy = "De la Luna Nueva al Domingo de Pascua en"
pos = html.index(ancla_hoy)
cierre_h2 = html.index("</h2>", pos) + len("</h2>")
pill_hoy = '\n          <span id="today-pill" class="mt-2 inline-block text-xs font-mono font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-full px-2.5 py-1">Hoy: —</span>'
html = html[:cierre_h2] + pill_hoy + html[cierre_h2:]

botones = """            <button id="btn-download-json" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-deep-700 hover:bg-deep-900 text-white text-xs font-semibold transition shadow-sm self-start sm:self-auto">
              <span>Descargar JSON</span>
            </button>
            <button id="btn-download-csv" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-deep-900 text-xs font-semibold transition shadow-sm self-start sm:self-auto">
              <span>Descargar CSV</span>
            </button>
"""
html = re.sub(
    r"(<span>Copiar JSON</span>\s*</button>\n)",
    r"\1" + botones.replace("\\", "\\\\"),
    html,
    count=1,
)

DESTINO.write_text(html, encoding="utf-8")
print(f"Generado {DESTINO.relative_to(RAIZ)} ({len(html):,} caracteres)")
