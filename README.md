# Calendario Litúrgico — versión local (sin internet)

Aplicación web que funciona **sin conexión**: abre `index.html` con doble clic y
todo (estilos, fuentes, librería de gráficos y lógica) se carga desde esta carpeta.
No hay peticiones a servidores externos.

Es una mejora de la infografía original (`../calendario-liturgico/calendario_lit_rgico.html`),
que se ha dejado intacta como referencia.

## Cómo usarla

1. Doble clic en `index.html` (Chrome, Edge o Firefox).
2. Elige el año con los botones `−`/`+`, el deslizador o el campo de año (1900–2100).
3. Haz clic en un tiempo litúrgico, en un hito de la rueda o en una fila de la tabla
   para ver su detalle. También puedes usar `Tab` + `Intro`/`Espacio`.
4. En la pestaña **3. Datos Estructurados JSON** puedes copiar el JSON o descargarlo
   junto con un CSV de los hitos.

El año y el elemento seleccionado se recuerdan en `localStorage` cuando el navegador lo permite.

## Logotipo

La cabecera muestra `logo.svg` (200×325) **directamente a la izquierda**, antes
del icono lunar y del título, **sin cajetín ni borde**. Se escala con `h-14`
(≈61 px de alto y ≈38 px de ancho con la raíz de 17.5 px), conservando la
proporción para no deformar la imagen.

Para cambiarlo, sustituye `logo.svg` por tu imagen. Si quieres otro tamaño, edita
las clases de `#logo-cabecera` en `build/preparar.py`, ejecuta
`python build\preparar.py` y vuelve a compilar `css/app.css` si añadiste clases
nuevas. Los cambios directos en `index.html` se sobrescribirían.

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
  rueda los activa o desactiva; la preferencia se guarda localmente.
- **Rueda más legible**: el azul oscuro original (`#0F172A`) se sustituye por
  `#334155`/`#475569` en arcos, centro, glifos lunares y leyenda, manteniendo
  suficiente contraste con el texto blanco.
- **Marcador "HOY"** en la rueda cuando se visualiza el año actual.
- **Exportación** a JSON y CSV, y preferencias guardadas localmente.
- **Estilo de impresión** para imprimir la infografía sin controles.

## Estructura

```
calendario-liturgico-app/
├─ index.html            Página principal (abrir con doble clic)
├─ test.html             Pruebas del motor de cálculo
├─ favicon.svg           Icono local (evita peticiones externas)
├─ logo.svg              Logotipo de la cabecera (200×325, reemplazable)
├─ css/
│  ├─ app.css            Tailwind compilado + estilos propios
│  ├─ fonts.css          @font-face con rutas locales
│  └─ fonts/             Archivos .woff2 de Roboto y Roboto Mono
├─ js/
│  ├─ d3.v7.min.js       D3 v7 local
│  ├─ gsap.min.js        GSAP 3 local
│  ├─ calendario.js      Motor de cómputo (funciones puras)
│  └─ app.js             Interfaz, gráficas y eventos
└─ build/                Archivos de configuración usados al preparar la app
   ├─ input.css          Entrada de Tailwind (estilos propios incluidos)
   ├─ tailwind.config.js Colores/tipografías de la muestra
   ├─ preparar.py        Genera index.html desde la muestra original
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

## Notas sobre los datos

- La luna llena pascual es **eclesiástica** (21 de marzo + desplazamiento), no la
  luna llena astronómica real.
- Pésaj se muestra como aproximación: el calendario hebreo usa sus propias reglas
  y puede diferir varios días (o un mes) de la Pascua católica.
- El rango válido del cómputo es 1900–2100.
