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
  <link rel="stylesheet" href="css/dominical.css" />
  <link rel="stylesheet" href="css/cabecera.css" />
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
  <script src="js/datos-diarios.js"></script>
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

# Selector rápido de años: dejar solo 2025, 2026, 2027 y el botón de año actual.
ancla_2024 = '<button data-year="2024" class="quick-year-btn text-xs font-mono px-2.5 py-1.5 rounded-lg bg-slate-700/70 hover:bg-deep-700 text-slate-200 transition">2024</button>\n            '
html = html.replace(ancla_2024, '', 1)

# Sustituir el atajo 2030 por el botón que vuelve al año civil actual.
ancla_2030 = '<button data-year="2030" class="quick-year-btn text-xs font-mono px-2.5 py-1.5 rounded-lg bg-slate-700/70 hover:bg-deep-700 text-slate-200 transition">2030</button>'
boton_anio_actual = '''<button id="btn-anio-actual" type="button" title="Volver al año actual" class="btn-anio-actual">
              <span aria-hidden="true">↺</span><span>Año actual</span>
            </button>'''
html = html.replace(ancla_2030, boton_anio_actual, 1)

# Botón para activar/desactivar los sonidos sintéticos de la rueda.
ancla_rueda = '        <!-- SVG Container -->\n        <div id="wheel-chart-container"'
boton_sonido = '''        <div class="flex justify-end -mt-2 mb-1">
          <button id="btn-sonido" type="button" aria-pressed="true" title="Activar o desactivar los sonidos de la rueda" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 font-semibold text-[10px] transition" style="line-height: 1">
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

# Calendario dominical anual: año litúrgico completo por ciclos A/B/C + Juan.
seccion_dominical = '''    <!-- CALENDARIO DOMINICAL ANUAL -->
    <section id="calendario-dominical" aria-label="Calendario dominical anual" class="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 mt-6">
      <div class="dominical-cabecera">
        <div>
          <h2 class="text-lg sm:text-xl font-bold text-deep-900">Calendario dominical</h2>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            Domingos del año litúrgico con sus referencias de lecturas. Cambia entre los ciclos
            <strong class="text-deep-700">A</strong>, <strong class="text-deep-700">B</strong>,
            <strong class="text-deep-700">C</strong> o consulta los domingos del evangelio de Juan.
          </p>
        </div>
        <div id="dominical-tabs" class="dominical-tabs" role="tablist" aria-label="Ciclo dominical">
          <button type="button" id="tab-ciclo-a" class="dominical-tab is-active" data-ciclo="A" role="tab" aria-selected="true" aria-controls="dominical-panel">
            <span class="dominical-tab-sigla">A</span><span class="dominical-tab-detalle">2026</span>
          </button>
          <button type="button" id="tab-ciclo-b" class="dominical-tab" data-ciclo="B" role="tab" aria-selected="false" aria-controls="dominical-panel" tabindex="-1">
            <span class="dominical-tab-sigla">B</span><span class="dominical-tab-detalle">2027</span>
          </button>
          <button type="button" id="tab-ciclo-c" class="dominical-tab" data-ciclo="C" role="tab" aria-selected="false" aria-controls="dominical-panel" tabindex="-1">
            <span class="dominical-tab-sigla">C</span><span class="dominical-tab-detalle">2025</span>
          </button>
          <button type="button" id="tab-ciclo-juan" class="dominical-tab" data-ciclo="Juan" role="tab" aria-selected="false" aria-controls="dominical-panel" tabindex="-1">
            <span class="dominical-tab-sigla">Juan</span><span class="dominical-tab-detalle">Jn</span>
          </button>
        </div>
      </div>
      <div id="dominical-resumen" class="dominical-resumen" aria-live="polite"></div>
      <div id="dominical-panel" class="dominical-panel" role="tabpanel" aria-labelledby="tab-ciclo-a">
        <div id="dominical-lista" class="dominical-lista"></div>
      </div>
    </section>

'''
html = html.replace("  </main>", seccion_mensual + seccion_dominical + "  </main>", 1)

# 7. Reordenar: la tira del mes sinódico baja justo antes del ciclo metónico.
inicio_sinodica = html.index("    <!-- SYNODIC LUNAR PROGRESSION STRIP")
fin_sinodica = html.index("    </section>\n\n", inicio_sinodica) + len("    </section>\n\n")
bloque_sinodica = html[inicio_sinodica:fin_sinodica]
html = html[:inicio_sinodica] + html[fin_sinodica:]

marcador_metonico = "    <!-- SECONDARY VISUALIZATION: 19-YEAR METONIC CYCLE & LUNISOLAR DRIFT -->"
html = html.replace(marcador_metonico, bloque_sinodica + marcador_metonico, 1)

# 8. Mover la ayuda de la rueda al pie de la tarjeta, muy pequeña y tenue.
ayuda_rueda = '<p class="text-xs sm:text-sm text-slate-600">Haz clic o pasa el cursor sobre cualquier tiempo litúrgico o icono lunar en la órbita interna.</p>'
html = html.replace("            " + ayuda_rueda + "\n", "", 1)

pie_leyenda = (
    '          <span class="font-mono text-xs text-slate-500">'
    'Anillo ext: Solar · Medio: Tiempos · Órbita: Lunas</span>\n'
    '        </div>\n'
    '      </div>'
)
pie_leyenda_nuevo = (
    '          <span class="font-mono text-xs text-slate-500">'
    'Anillo ext: Solar · Medio: Tiempos · Órbita: Lunas</span>\n'
    '        </div>\n'
    '        <p class="mt-2 text-[10px] leading-snug text-slate-400 text-right">'
    'Haz clic o pasa el cursor sobre cualquier tiempo litúrgico o icono lunar en la órbita interna.</p>\n'
    '      </div>'
)
html = html.replace(pie_leyenda, pie_leyenda_nuevo, 1)

# 9. Subir el título, la leyenda y el botón de sonido de la rueda a una fila
#    propia sobre las dos columnas. Así la tarjeta de la rueda y el panel de
#    detalle comienzan exactamente a la misma altura.
inicio_cab = html.index(
    '        <div class="flex flex-col sm:flex-row sm:items-center '
    'justify-between gap-2 pb-4 border-b border-slate-100">'
)
fin_cab = html.index('\n        </div>\n', inicio_cab) + len('\n        </div>\n')
bloque_cab = html[inicio_cab:fin_cab]

h2_rueda = bloque_cab[bloque_cab.index('<h2'):bloque_cab.index('</h2>') + len('</h2>')]
h2_rueda = h2_rueda.replace(
    'class="text-lg sm:text-xl font-bold text-deep-900"',
    'class="text-2xl font-bold tracking-tight text-deep-900" style="font-weight: 900"',
    1,
)
inicio_leyenda = bloque_cab.index(
    '<div class="flex flex-wrap items-center gap-2 text-xs font-medium">'
)
fin_leyenda = bloque_cab.index('</div>', inicio_leyenda) + len('</div>')
leyenda_rueda = bloque_cab[inicio_leyenda:fin_leyenda]

inicio_sonido = html.index('        <div class="flex justify-end -mt-2 mb-1">')
fin_sonido = html.index('\n        </div>\n', inicio_sonido) + len('\n        </div>\n')
bloque_sonido = html[inicio_sonido:fin_sonido]
boton_sonido = bloque_sonido[bloque_sonido.index('<button'):bloque_sonido.index('</button>') + len('</button>')]

# Quitar la cabecera y el botón de dentro de la tarjeta de la rueda.
html = html[:inicio_cab] + html[fin_cab:]
inicio_sonido = html.index('        <div class="flex justify-end -mt-2 mb-1">')
fin_sonido = html.index('\n        </div>\n', inicio_sonido) + len('\n        </div>\n')
html = html[:inicio_sonido] + html[fin_sonido:]

# La rueda ya no necesita margen superior: queda pegada al borde de su tarjeta.
html = html.replace(
    'class="svg-container my-3 max-w-[590px] mx-auto"',
    'class="svg-container mb-3 max-w-[590px] mx-auto"',
    1,
)

cabecera_rueda = (
    '      <!-- Encabezado de la rueda: título, leyenda y sonido -->\n'
    '      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3" '
    'style="grid-column: 1 / -1">\n'
    '        <div>\n'
    '          ' + h2_rueda + '\n'
    '        </div>\n'
    '        <div class="flex flex-wrap items-center gap-2">\n'
    '          ' + leyenda_rueda + '\n'
    '          ' + boton_sonido + '\n'
    '        </div>\n'
    '      </div>\n\n'
)
ancla_seccion_rueda = (
    '    <section class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">\n'
)
html = html.replace(ancla_seccion_rueda, ancla_seccion_rueda + cabecera_rueda, 1)

# 10. Añadir un pequeño símbolo visual al panel de detalle, junto a la
#     información del tiempo litúrgico o hito seleccionado.
fila_detalle = '''          <div class="flex items-center justify-between gap-2 mb-3">
            <span id="detail-badge" class="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/30">
              Solemnidad Central · Blanco / Dorado
            </span>
            <span id="detail-offset" class="font-mono text-xs text-slate-300">Pascua +0 días</span>
          </div>'''
fila_detalle_nueva = '''          <div class="flex items-start justify-between gap-3 mb-3">
            <div class="min-w-0">
              <span id="detail-badge" class="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                Solemnidad Central · Blanco / Dorado
              </span>
              <div id="detail-offset" class="font-mono text-xs text-slate-300" style="margin-top: 6px">Pascua +0 días</div>
            </div>
            <div id="detail-image-slot" class="flex items-center justify-center shrink-0" style="width: 80px; height: 80px">
              <img id="detail-image" src="img/blancos/pascua.svg" alt="Símbolo del Domingo de Pascua" style="display: block; width: 100%; height: 100%; object-fit: contain">
            </div>
          </div>'''
html = html.replace(fila_detalle, fila_detalle_nueva, 1)

# 11. Cabecera compacta y minimalista: una sola fila, sin etiqueta "Año Civil",
#     sin deslizador y con controles reducidos. Se reemplaza el bloque completo
#     para no depender de las clases originales de Tailwind.
inicio_cabecera = html.index("  <!-- HEADER & CONTROL BAR -->")
fin_cabecera = html.index("  </header>", inicio_cabecera) + len("  </header>")
cabecera_compacta = '''  <!-- HEADER & CONTROL BAR -->
  <header class="cabecera-app text-white sticky top-0 z-40">
    <div class="cabecera-barra max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <!-- Marca -->
        <div class="flex items-center gap-2 min-w-0">
          <img id="logo-cabecera" src="logo.svg" alt="Logotipo del Calendario Litúrgico" class="cabecera-logo object-contain shrink-0" />
          <div class="min-w-0">
            <h1 class="text-base sm:text-lg font-bold tracking-tight text-white leading-tight">Calendario Litúrgico Católico</h1>
            <p class="cabecera-subtitulo font-mono uppercase leading-tight">Infografía astronómica &amp; litúrgica</p>
          </div>
        </div>

        <!-- Selector de año compacto -->
        <div class="cabecera-controles flex items-center gap-1" role="group" aria-label="Selector de año">
          <button id="btn-prev-year" type="button" aria-label="Año anterior" title="Año anterior" class="cabecera-nav">−</button>
          <input id="input-year" type="number" min="1900" max="2100" value="2026" inputmode="numeric" aria-label="Año civil" class="cabecera-input" />
          <button id="btn-next-year" type="button" aria-label="Año siguiente" title="Año siguiente" class="cabecera-nav">+</button>
          <span class="cabecera-sep" aria-hidden="true"></span>
          <button data-year="2025" type="button" class="quick-year-btn">2025</button>
          <button data-year="2026" type="button" class="quick-year-btn is-active">2026</button>
          <button data-year="2027" type="button" class="quick-year-btn">2027</button>
          <button id="btn-anio-actual" type="button" title="Volver al año actual" class="btn-anio-actual">
            <span aria-hidden="true">↺</span><span class="cabecera-anio-actual-texto">Año actual</span>
          </button>
        </div>
      </div>
    </div>
  </header>'''
html = html[:inicio_cabecera] + cabecera_compacta + html[fin_cabecera:]

# 12. Fondo ligeramente más oscuro para los cuatro recuadros KPI de la primera
#     fila y para la tarjeta de la rueda litúrgica. El resto de tarjetas blancas
#     (panel de detalle, tabla metónica, calendario mensual) se mantiene igual.
html = html.replace(
    '<div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between">',
    '<div class="bg-slate-100 rounded-2xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between">',
)
html = html.replace(
    '<div class="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6">',
    '<div class="lg:col-span-7 bg-slate-100 rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6">',
    1,
)
# El separador del pie de la rueda necesita un tono algo más marcado sobre el
# nuevo fondo gris; si no, se confunde con él.
html = html.replace(
    '<div class="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">',
    '<div class="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">',
    1,
)

DESTINO.write_text(html, encoding="utf-8")
print(f"Generado {DESTINO.relative_to(RAIZ)} ({len(html):,} caracteres)")
