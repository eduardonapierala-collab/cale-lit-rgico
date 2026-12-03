# Calendario Litúrgico — versión local (sin internet)

Aplicación web que funciona **sin conexión**: abre `index.html` con doble clic y
todo (estilos, fuentes, librería de gráficos y lógica) se carga desde esta carpeta.
No hay peticiones a servidores externos.

Es una mejora de la infografía original (`../calendario-liturgico/calendario_lit_rgico.html`),
que se ha dejado intacta como referencia.

## Cómo usarla

1. Doble clic en `index.html` (Chrome, Edge o Firefox).
2. Elige el año con los botones `−`/`+`, el campo de año (1900–2100) o las
   píldoras 2025/2026/2027. El botón **↺ Año actual** vuelve al año civil de hoy
   desde cualquier año.
3. Haz clic en un tiempo litúrgico, en un hito de la rueda o en una fila de la tabla
   para ver su detalle. También puedes usar `Tab` + `Intro`/`Espacio`.
4. El **Calendario mensual** muestra cada día con su color litúrgico y sus hitos.
   Navega con `←`/`→`, vuelve al mes de hoy con **Hoy** y haz clic en un día
   para ver su detalle: celebración principal, santoral, ciclo litúrgico y
   **referencias** de las lecturas (sin texto bíblico).
5. Justo debajo, el **Calendario dominical** reúne los domingos del año
   litúrgico con las referencias de sus lecturas. Las pestañas **A**, **B** y
   **C** muestran un año litúrgico completo del ciclo correspondiente; **Juan**
   filtra los domingos en los que el evangelio es de Juan.
6. En la pestaña **3. Datos Estructurados JSON** puedes copiar el JSON o descargarlo
   junto con un CSV de los hitos.

El año, el mes del calendario y el elemento seleccionado se recuerdan en
`localStorage` cuando el navegador lo permite.

## Logotipo

La cabecera muestra `logo.svg` (200×325) **directamente a la izquierda del
título**, **sin cajetín ni borde**. Se muestra a 84 px de alto (≈52 px de ancho),
conservando la proporción para no deformar la imagen, con 20 px adicionales de
separación respecto al bloque de título.

Para cambiarlo, sustituye `logo.svg` por tu imagen. Si quieres otro tamaño, edita
el `style` de `#logo-cabecera` en `build/preparar.py` y ejecuta
`python build\preparar.py`. Los cambios directos en `index.html` se
sobrescribirían.

## Qué cambió respecto a la muestra

- **Cero CDNs**: Tailwind se compiló a `css/app.css`, D3 y GSAP se copiaron a
  `js/d3.v7.min.js` y `js/gsap.min.js`, y las fuentes Roboto/Roboto Mono están
  en `css/fonts/`.
- **Motor separado** (`js/calendario.js`): cálculo puro, sin DOM, con pruebas en `test.html`.
- **Corrección del día del año**: se calcula en UTC para que el cambio de horario de
  verano no desplace un día los ángulos de la rueda en marzo.
- **Accesibilidad**: la rueda y el gráfico metónico se pueden recorrer con teclado,
  pero no muestran recuadros de foco al hacer clic con el ratón.
- **Animaciones sutiles** con GSAP (entrada de la rueda, giro al cambiar de año,
  pulso de la luna pascual y del punto "hoy", hover de los hitos). Se desactivan
  automáticamente si el sistema tiene activado "reducir movimiento".
  Para forzarlas, abre `index.html?animar=1`.
- **Sonidos de la rueda** generados con Web Audio API (sin archivos de audio ni
  red): un tono breve al seleccionar tiempos/hitos, un tick muy suave al pasar
  el cursor y un acorde al cambiar de año. El botón **🔊 Sonido** junto a la
  rueda los activa o desactiva; la preferencia se guarda localmente. El volumen
  general se ajusta con `GANANCIA_SONIDO` en `js/app.js`.
- **Rueda más legible**: el azul oscuro original (`#0F172A`) se sustituye por
  `#334155`/`#475569` en arcos, centro, glifos lunares y leyenda, manteniendo
  suficiente contraste con el texto blanco. Además, la rueda usa una paleta
  propia más luminosa (`COLORES_RUEDA` en `js/app.js`): verde claro para el
  Tiempo Ordinario, dorado para Navidad/Pascua, violeta y rojo vivos para
  Adviento/Cuaresma y Triduo. El calendario mensual conserva los tonos
  litúrgicos originales sobre fondo claro.
- **Marcador "HOY"** en la rueda cuando se visualiza el año actual.
- **Símbolo del tiempo seleccionado**: el panel de detalle muestra un pequeño
  SVG blanco de `img/blancos/` que cambia según el tiempo litúrgico o el hito en
  el que se hace clic en la rueda. Se ve directamente sobre el fondo azul, sin
  marcos ni filtros. La correspondencia está en `IMAGENES_RUEDA` (`js/app.js`).
- **Botón "Año actual"** en la cabecera para regresar al año civil de hoy y al
  mes actual desde cualquier año del rango 1900–2100.
- **Calendario mensual** en la zona inferior de la página: cuadrícula de lunes a domingo,
  colores de los tiempos litúrgicos, hitos señalados y panel de detalle al hacer
  clic en un día. Incluye navegación por meses y botón **Hoy**.
- **Calendario dominical anual** debajo del mensual: tabla de los domingos
  agrupados por tiempo litúrgico, con referencias de primera lectura, salmo,
  segunda lectura y evangelio. Las pestañas **A**, **B** y **C** muestran el año
  litúrgico completo (Adviento → Cristo Rey) del ciclo elegido, usando el año más
  cercano al seleccionado que pertenece a ese ciclo. Al cambiar de año, la pestaña
  activa vuelve al ciclo real del año. **Juan** no es un ciclo trienal: filtra los
  domingos con evangelio de Juan del último ciclo concreto consultado y lo explica
  en el resumen. Solo se muestran citas, no texto bíblico. La tabla se convierte en
  tarjetas compactas en pantallas estrechas.
- **Santoral y lecturas del día**: el panel mensual muestra la celebración
  principal, el santoral secundario y las referencias de primera lectura, salmo,
  segunda lectura y evangelio. Cubre el Calendario Romano General y las
  celebraciones móviles (Pascua, Pentecostés, Corpus, Sagrado Corazón, etc.),
  con traslados de San José, la Anunciación y la Inmaculada. Los datos se
  generan sin conexión en `js/datos-diarios.js`; solo se muestran citas, no el
  texto de la Biblia.
- **Cabecera minimalista**: una sola fila con el logotipo pequeño, el título y un
  selector de año compacto, sin deslizador. Las píldoras 2025/2026/2027 y el botón
  **Año actual** conviven con los botones `−`/`+` y el campo de año para el rango
  1900–2100.
- **Exportación** a JSON y CSV, y preferencias guardadas localmente.
- **Estilo de impresión** para imprimir la infografía sin controles.

## Estructura

```
calendario-liturgico-app/
├─ index.html            Página principal (abrir con doble clic)
├─ test.html             Pruebas del motor de cálculo
├─ favicon.svg           Icono local (evita peticiones externas)
├─ logo.svg              Logotipo de la cabecera (200×325, reemplazable)
├─ img/                  Símbolos SVG originales (negros)
│  └─ blancos/           Copias en blanco usadas por el panel de detalle
├─ css/
│  ├─ app.css            Tailwind compilado + estilos propios
│  ├─ mensual.css        Estilos del calendario mensual
│  ├─ dominical.css      Estilos del calendario dominical anual
│  ├─ cabecera.css       Cabecera compacta y selector de año
│  ├─ fonts.css          @font-face con rutas locales
│  └─ fonts/             Archivos .woff2 de Roboto y Roboto Mono
├─ js/
│  ├─ d3.v7.min.js       D3 v7 local
│  ├─ gsap.min.js        GSAP 3 local
│  ├─ calendario.js      Motor de cómputo y resolución diaria (funciones puras)
│  ├─ datos-diarios.js   Santoral y referencias de lecturas (generado, sin editar)
│  └─ app.js             Interfaz, gráficas y eventos
└─ build/                Archivos de configuración usados al preparar la app
   ├─ input.css          Entrada de Tailwind (estilos propios incluidos)
   ├─ tailwind.config.js Colores/tipografías de la muestra
   ├─ preparar.py        Genera index.html desde la muestra original
   ├─ generar_blancos.py Crea las copias blancas de img/ en img/blancos/
   ├─ generar_datos_diarios.py Genera js/datos-diarios.js a partir de las fuentes locales
   ├─ verificar_datos.js Comprueba que no falten lecturas dominicales o feriales
   └─ fetch_fonts.py     Descarga las fuentes una sola vez
```

## Verificación offline

Para comprobar que no queda ninguna dependencia remota:

```
Select-String -Path index.html,css\*.css,js\*.js -Pattern 'https?://'
```

Solo deben aparecer comentarios o cadenas informativas, nunca `<script src>` ni
`<link href>` apuntando a internet.

## Recompilar los estilos (opcional)

`css/app.css` ya está generado. Si cambias clases en `index.html` o `js/app.js`:

```
node C:\Users\vibra1\node_modules\tailwindcss\lib\cli.js ^
  -i build\input.css -o css\app.css -c build\tailwind.config.js --minify
```

Requiere Tailwind CSS v3 instalado; **no** hace falta para usar la aplicación.

## Regenerar los símbolos blancos (opcional)

Si reemplazas o añades SVG en `img/`, crea de nuevo las copias blancas del panel:

```
python build\generar_blancos.py
```

El script conserva los originales y escribe en `img/blancos/` los mismos archivos
con los rellenos y trazos negros cambiados a blanco (`#FFFFFF`).

## Regenerar el santoral y las lecturas (opcional)

`js/datos-diarios.js` ya está generado. Si actualizas las fuentes locales en
`%TEMP%\opencode` (`ambo-2026.json`, `ambo-2027.json`, `pt_BR.json`,
`baseKeys.json`, `readings.json`), vuelve a generarlo y comprueba la cobertura:

```
python build\generar_datos_diarios.py
node build\verificar_datos.js
```

El generador normaliza las citas a abreviaturas españolas y no descarga nada:
trabaja solo con los archivos locales indicados.

## Notas sobre los datos

- La luna llena pascual es **eclesiástica** (21 de marzo + desplazamiento), no la
  luna llena astronómica real.
- Pésaj se muestra como aproximación: el calendario hebreo usa sus propias reglas
  y puede diferir varios días (o un mes) de la Pascua católica.
- El rango válido del cómputo es 1900–2100.
