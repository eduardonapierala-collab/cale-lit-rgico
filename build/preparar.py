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
  <link rel="stylesheet" href="css/mensual.css" />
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
          <img id="logo-cabecera" src="logo.svg" alt="Logotipo del Calendario Litúrgico" class="object-contain shrink-0" style="height: 84px; width: auto; margin-right: 20px;" />
'''
html = html.replace(ancla_brand, espacio_logo, 1)

# Quitar el icono lunar/solar de la cabecera: el logotipo ya ocupa su lugar.
icono_cabecera = '''          <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-deep-700 to-slate-800 border border-slate-600 flex items-center justify-center shrink-0 shadow-inner">
            <!-- Detailed Moon Phase Header Icon -->
            <svg class="w-7 h-7 text-liturgical-gold moon-badge-glow" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="12" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.8" />
              <circle cx="12" cy="13" r="2.1" fill="#FDE68A" />
              <circle cx="19" cy="18" r="2.8" fill="#FDE68A" />
              <circle cx="14" cy="21" r="1.4" fill="#FDE68A" />
              <path d="M16 1v2M16 29v2M1 16h2M29 16h2" stroke="#F59E0B" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </div>
'''
html = html.replace(icono_cabecera, "", 1)

# Ajustes de cabecera: texto corto de "Cómputo Lunisolar" y título en una línea.
html = html.replace(
    '<span class="hidden sm:inline-block text-xs text-slate-300">Cómputo Lunisolar D3.js</span>',
    '<span class="hidden sm:inline-block text-xs text-slate-300">Cómputo Lunisolar</span>',
    1,
)
html = html.replace(
    '<h1 class="text-xl sm:text-2xl font-bold tracking-tight text-white">Calendario Litúrgico Católico y Pascua Judía (Pésaj)</h1>',
    '<h1 class="text-xl sm:text-2xl font-bold tracking-tight text-white">Calendario Litúrgico Católico</h1>',
    1,
)

# Botón para volver al año civil actual desde cualquier año del rango.
ancla_2030 = '<button data-year="2030" class="quick-year-btn text-xs font-mono px-2.5 py-1.5 rounded-lg bg-slate-700/70 hover:bg-deep-700 text-slate-200 transition">2030</button>'
boton_anio_actual = ancla_2030 + '''
            <button id="btn-anio-actual" type="button" title="Volver al año actual" class="btn-anio-actual">
              <span aria-hidden="true">↺</span><span>Año actual</span>
            </button>'''
html = html.replace(ancla_2030, boton_anio_actual, 1)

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

# Calendario mensual al final del contenido principal.
seccion_mensual = '''    <!-- CALENDARIO MENSUAL -->
    <section id="calendario-mensual" aria-label="Calendario mensual litúrgico" class="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6">
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 class="text-lg sm:text-xl font-bold text-deep-900">Calendario mensual</h2>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            Vista diaria de los tiempos litúrgicos y los hitos de
            <span id="mensual-anio" class="font-mono font-semibold text-deep-700">2026</span>.
            Haz clic en un día para ver su detalle.
          </p>
        </div>
        <div class="mensual-controles">
          <button id="btn-mes-anterior" type="button" aria-label="Mes anterior" title="Mes anterior" class="mensual-nav">←</button>
          <div class="mensual-mes-actual">
            <div id="mensual-mes" class="mensual-mes-nombre">Diciembre</div>
            <div id="mensual-anio-control" class="mensual-mes-anio">2026</div>
          </div>
          <button id="btn-mes-siguiente" type="button" aria-label="Mes siguiente" title="Mes siguiente" class="mensual-nav">→</button>
          <button id="btn-mes-hoy" type="button" class="mensual-hoy" title="Ir al mes actual">Hoy</button>
        </div>
      </div>

      <div id="mensual-leyenda" class="mensual-leyenda" aria-label="Colores litúrgicos del año"></div>

      <div class="mensual-tabla">
        <div class="mensual-semana" aria-hidden="true">
          <span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span>
        </div>
        <div id="mensual-grid" class="mensual-grid" aria-label="Días del mes"></div>
      </div>

      <div id="mensual-detalle" class="mensual-detalle" aria-live="polite">
        <p class="mensual-detalle-vacio">Selecciona un día del calendario para ver su tiempo litúrgico y sus hitos.</p>
      </div>
    </section>

'''
html = html.replace("  </main>", seccion_mensual + "  </main>", 1)

DESTINO.write_text(html, encoding="utf-8")
print(f"Generado {DESTINO.relative_to(RAIZ)} ({len(html):,} caracteres)")
