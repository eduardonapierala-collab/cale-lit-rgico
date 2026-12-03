/**
 * Interfaz y visualizaciones del Calendario Litúrgico.
 * Todo funciona sin red: D3 está en js/d3.v7.min.js y los datos se calculan
 * en js/calendario.js.
 */
(function () {
  'use strict';

  const {
    MESES_ES, MESES_SHORT, formatearFechaES, formatearFechaCompletaES,
    aISO, diaDelAnio, sumarDias, calcularPascua, generar,
    diasDelMes, offsetLunesMes, temporadaEnFecha, hitosEnFecha, resolverDia,
    primerDomingoAdviento
  } = Calendario;

  // Azul grisáceo de la rueda: más claro que el #0F172A original, con suficiente
  // contraste para el texto blanco del centro y de las etiquetas de los meses.
  const AZUL_RUEDA = '#334155';
  const AZUL_RUEDA_CLARO = '#475569';

  // Etiquetas del santoral y de las referencias de lecturas del panel mensual.
  const RANGOS_UI = {
    S: 'Solemnidad', F: 'Fiesta', M: 'Memoria', m: 'Memoria opcional',
    c: 'Conmemoración', D: 'Domingo', f: 'Feria', A: 'Día penitencial'
  };
  const ETIQUETAS_LECTURA = {
    p: 'Primera lectura', s: 'Salmo responsorial',
    sg: 'Segunda lectura', e: 'Evangelio'
  };

  // Calendario dominical: ciclos trienales y etiquetas de la tabla.
  const CICLOS_DOMINICALES = {
    A: { evangelista: 'Mateo', abrev: 'Mt' },
    B: { evangelista: 'Marcos', abrev: 'Mc' },
    C: { evangelista: 'Lucas', abrev: 'Lc' }
  };
  const ETIQUETAS_DOMINICAL = {
    p: '1.ª lectura', s: 'Salmo', sg: '2.ª lectura', e: 'Evangelio'
  };
  const NOMBRES_GRUPOS_DOMINICALES = {
    navidad: 'Tiempo de Navidad',
    'ordinario-1': 'Tiempo Ordinario · Primera parte',
    'ordinario-2': 'Tiempo Ordinario · Segunda parte',
    'semana-santa': 'Semana Santa y Triduo Pascual',
    otro: 'Celebraciones'
  };

  // Paleta de la rueda: versiones más luminosas de los colores litúrgicos para
  // que se distingan con claridad sobre el azul oscuro del gráfico. El resto de
  // la interfaz (calendario mensual, panel de detalle) conserva los originales.
  const COLORES_RUEDA = {
    'navidad-inicio': '#FBBF24',
    'navidad-fin': '#FBBF24',
    'tiempo-pascual': '#FBBF24',
    'ordinario-1': '#4ADE80',
    'ordinario-2': '#4ADE80',
    'cuaresma': '#A855F7',
    'adviento': '#A855F7',
    'semana-santa': '#F87171'
  };

  function colorRueda(d) {
    return COLORES_RUEDA[d.id] || d.color;
  }

  // Símbolos (SVG locales) que acompañan la información del panel de detalle.
  // Se elige la imagen según el tiempo litúrgico o el hito seleccionado.
  // Las copias de `img/blancos/` ya están en blanco para verse directamente
  // sobre el fondo azul del panel, sin filtros CSS.
  const CARPETA_IMAGENES = 'img/blancos/';
  const IMAGENES_RUEDA = {
    'navidad-inicio': 'navidad.svg',
    'navidad-fin': 'navidad-ii.svg',
    'ordinario-1': 'tiempo-ordinario.svg',
    'ordinario-2': 'tiempo-ordinario-ii.svg',
    'cuaresma': 'cuaresma.svg',
    'semana-santa': 'semana-santa.svg',
    'tiempo-pascual': 'pascua.svg',
    'adviento': 'adviento.svg',
    'epifania': 'navidad.svg',
    'ceniza': 'cuaresma.svg',
    'luna-nueva-pascual': 'cuaresma.svg',
    'ramos': 'semana-santa.svg',
    'luna-pascual': 'pascua.svg',
    'pascua': 'pascua.svg',
    'ascension': 'pascua.svg',
    'pentecostes': 'pentecostes.svg',
    'trinidad': 'tiempo-ordinario.svg',
    'corpus': 'tiempo-ordinario.svg',
    'adviento-hito': 'adviento.svg',
    'navidad-hito': 'navidad.svg'
  };

  function actualizarImagenDetalle(id, nombre) {
    const slot = document.getElementById('detail-image-slot');
    const img = document.getElementById('detail-image');
    if (!slot || !img) return;
    const archivo = IMAGENES_RUEDA[id];
    if (!archivo) {
      slot.style.display = 'none';
      img.removeAttribute('src');
      return;
    }
    slot.style.display = 'flex';
    img.src = `${CARPETA_IMAGENES}${archivo}`;
    img.alt = `Símbolo de ${nombre}`;
  }

  /* Animaciones con GSAP (local). Se desactivan con "menos movimiento". */
  const forzarAnimacion = new URLSearchParams(location.search).has('animar');
  const sinMovimiento = !forzarAnimacion && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hayGSAP = typeof window.gsap !== 'undefined';

  function animar(objetivo, vars) {
    if (hayGSAP && !sinMovimiento) gsap.to(objetivo, vars);
  }
  function animarDesde(objetivo, vars) {
    if (hayGSAP && !sinMovimiento) gsap.from(objetivo, vars);
  }
  function animarPanel() {
    animarDesde('#detail-panel', {
      y: 10, opacity: 0.55, duration: 0.35, ease: 'power2.out', overwrite: true
    });
  }

  /* ---------------------------------------------------------------------- */
  /* 0. Iconos vectoriales de fases lunares                                 */
  /* ---------------------------------------------------------------------- */
  function getMoonPhaseSVG(phase, size = 26) {
    switch (phase) {
      case 'new':
        return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill="#334155" stroke="#94A3B8" stroke-width="1.8" />
          <circle cx="14" cy="14" r="7.5" stroke="#CBD5E1" stroke-width="0.9" stroke-dasharray="2 2" />
        </svg>`;
      case 'waxing':
        return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill="#334155" stroke="#38BDF8" stroke-width="1.6" />
          <path d="M14 3.5a10.5 10.5 0 0 1 0 21V3.5z" fill="#E0F2FE" />
        </svg>`;
      case 'full':
        return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" class="moon-badge-glow" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.8" />
          <circle cx="10.5" cy="11" r="1.8" fill="#FDE68A" />
          <circle cx="17.2" cy="15.5" r="2.4" fill="#FDE68A" />
          <circle cx="12.2" cy="18.6" r="1.3" fill="#FDE68A" />
        </svg>`;
      case 'waning':
        return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill="#334155" stroke="#A855F7" stroke-width="1.6" />
          <path d="M14 3.5a10.5 10.5 0 0 0 0 21V3.5z" fill="#E9D5FF" />
        </svg>`;
      case 'sun':
      default:
        return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="6.5" fill="#FDE68A" stroke="#F59E0B" stroke-width="1.8" />
          <path d="M14 3v3M14 22v3M3 14h3M22 14h3M6.2 6.2l2.1 2.1M19.7 19.7l2.1 2.1M21.8 6.2l-2.1 2.1M8.3 19.7l-2.1 2.1" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round" />
        </svg>`;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* 1. Estado y preferencias                                               */
  /* ---------------------------------------------------------------------- */
  const ANIO_POR_DEFECTO = 2026;

  function leerPreferencia(clave, valorPorDefecto) {
    try {
      const valor = localStorage.getItem(clave);
      return valor === null ? valorPorDefecto : valor;
    } catch (e) {
      return valorPorDefecto; //Algunos navegadores limitan localStorage con file://
    }
  }

  function guardarPreferencia(clave, valor) {
    try {
      localStorage.setItem(clave, String(valor));
    } catch (e) {
      // No es crítico: la app sigue funcionando sin guardar.
    }
  }

  /* ---------------------------------------------------------------------- */
  /* 1b. Sonidos de la rueda (Web Audio API, sin archivos ni red)           */
  /* ---------------------------------------------------------------------- */
  const GANANCIA_SONIDO = 1.4; // Sube o baja todos los tonos de la rueda.
  let ctxAudio = null;
  let sonidoActivo = leerPreferencia('calendarioLiturgico.sonido', '1') !== '0';
  let ultimoTickHover = 0;
  let ultimoSonidoAnio = -Infinity;

  function obtenerAudio() {
    if (!sonidoActivo) return null;
    try {
      if (!ctxAudio) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        ctxAudio = new Ctx();
      }
      if (ctxAudio.state === 'suspended') ctxAudio.resume();
      return ctxAudio;
    } catch (e) {
      return null; // Audio no disponible: la app sigue funcionando.
    }
  }

  function tono(frecuencia, duracion, volumen, tipo, retardo) {
    const ac = obtenerAudio();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + (retardo || 0);
      const osc = ac.createOscillator();
      const gan = ac.createGain();
      const nivel = Math.min(0.16, volumen * GANANCIA_SONIDO);
      osc.type = tipo || 'sine';
      osc.frequency.setValueAtTime(frecuencia, t0);
      gan.gain.setValueAtTime(0.0001, t0);
      gan.gain.exponentialRampToValueAtTime(nivel, t0 + 0.015);
      gan.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
      osc.connect(gan);
      gan.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + duracion + 0.03);
    } catch (e) {
      // Algunos navegadores bloquean el audio hasta una interacción del usuario.
    }
  }

  function sonarSeleccion(elemento) {
    if (!sonidoActivo) return;
    const base = {
      new: 311.13, waxing: 392.00, full: 523.25, waning: 349.23, sun: 440.00
    }[elemento.moonPhase || 'waxing'] || 392;
    tono(base, 0.26, 0.055, 'sine', 0);
    tono(base * 1.5, 0.22, 0.028, 'triangle', 0.055);
  }

  function sonarHover() {
    if (!sonidoActivo) return;
    const ahora = performance.now();
    if (ahora - ultimoTickHover < 140) return;
    ultimoTickHover = ahora;
    tono(880, 0.05, 0.012, 'sine', 0);
  }

  function sonarAnio() {
    if (!sonidoActivo) return;
    const ahora = performance.now();
    if (ahora - ultimoSonidoAnio < 400) return;
    ultimoSonidoAnio = ahora;
    tono(392.00, 0.18, 0.03, 'sine', 0);
    tono(587.33, 0.22, 0.028, 'sine', 0.09);
  }

  function actualizarBotonSonido() {
    const btn = document.getElementById('btn-sonido');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(sonidoActivo));
    const icono = document.getElementById('icono-sonido');
    const texto = document.getElementById('texto-sonido');
    if (icono) icono.textContent = sonidoActivo ? '🔊' : '🔇';
    if (texto) texto.textContent = sonidoActivo ? 'Sonido' : 'Sin sonido';
  }

  function limitarAnio(valor) {
    const n = parseInt(valor, 10);
    if (Number.isNaN(n)) return ANIO_POR_DEFECTO;
    return Math.max(1900, Math.min(2100, n));
  }

  let currentYear = limitarAnio(leerPreferencia('calendarioLiturgico.anio', ANIO_POR_DEFECTO));
  let currentData = null;
  let selectedItemId = leerPreferencia('calendarioLiturgico.item', 'pascua');
  let ultimaAnimacionAnio = -Infinity;
  let currentMonth = parseInt(leerPreferencia('calendarioLiturgico.mes', String(new Date().getMonth())), 10);
  if (!Number.isInteger(currentMonth) || currentMonth < 0 || currentMonth > 11) {
    currentMonth = new Date().getMonth();
  }
  let diaSeleccionadoMensual = null;

  // Estado del calendario dominical. 'Juan' no es un ciclo trienal: es una
  // vista filtrada de los domingos con evangelio de Juan.
  let cicloDominicalVista = null;
  let ultimoCicloConcreto = null;
  const cacheDomingosLiturgicos = new Map();

  function seleccionarTiempo(tiempo) {
    selectedItemId = tiempo.id;
    guardarPreferencia('calendarioLiturgico.item', tiempo.id);
    sonarSeleccion(tiempo);
    updateDetailPanelFromSeason(tiempo);
    highlightSelectedInWheel();
    animarPanel();
  }

  function seleccionarHito(hito) {
    selectedItemId = hito.id;
    guardarPreferencia('calendarioLiturgico.item', hito.id);
    sonarSeleccion(hito);
    updateDetailPanelFromMilestone(hito);
    highlightSelectedInWheel();
    animarPanel();
  }

  function activarConTeclado(handler) {
    return function (event, d) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handler(d);
      }
    };
  }

  /* ---------------------------------------------------------------------- */
  /* 2. Rueda litúrgica concéntrica                                         */
  /* ---------------------------------------------------------------------- */
  const wheelSize = 580;
  const wheelCenter = wheelSize / 2;
  const outerMonthR = 262;
  const innerMonthR = 222;
  const outerSeasonR = 214;
  const innerSeasonR = 148;
  const milestoneTrackR = 114;
  const innerCoreR = 76;

  const wheelSvg = d3.select('#wheel-chart-container')
    .append('svg')
    .attr('viewBox', `0 0 ${wheelSize} ${wheelSize}`)
    .attr('role', 'img')
    .attr('aria-label', 'Rueda Litúrgica Concéntrica interactiva con iconos de fases lunares');

  // Envoltorio independiente: permite animar la rueda sin tocar el translate de D3.
  const wheelSpin = wheelSvg.append('g').attr('class', 'wheel-spin');
  const wheelRoot = wheelSpin.append('g')
    .attr('transform', `translate(${wheelCenter}, ${wheelCenter})`);

  const layerMonths = wheelRoot.append('g').attr('class', 'layer-months');
  const layerEasterWindow = wheelRoot.append('g').attr('class', 'layer-easter-window');
  const layerSeasons = wheelRoot.append('g').attr('class', 'layer-seasons');
  const layerInnerTrack = wheelRoot.append('g').attr('class', 'layer-inner-track');
  const layerMilestones = wheelRoot.append('g').attr('class', 'layer-milestones');
  const layerCenter = wheelRoot.append('g').attr('class', 'layer-center');

  layerInnerTrack.append('circle')
    .attr('r', milestoneTrackR)
    .attr('fill', 'none')
    .attr('stroke', '#94A3B8')
    .attr('stroke-width', 1.6)
    .attr('stroke-dasharray', '4 3');

  layerCenter.append('circle')
    .attr('r', innerCoreR)
    .attr('fill', AZUL_RUEDA)
    .attr('stroke', '#1E3A8A')
    .attr('stroke-width', 3);

  const centerYearText = layerCenter.append('text')
    .attr('y', -13).attr('text-anchor', 'middle')
    .attr('fill', '#F59E0B')
    .attr('font-family', 'Roboto Mono, monospace')
    .attr('font-weight', '700').attr('font-size', '22px')
    .text(ANIO_POR_DEFECTO);

  layerCenter.append('text')
    .attr('y', 8).attr('text-anchor', 'middle')
    .attr('fill', '#CBD5E1')
    .attr('font-family', 'Roboto, sans-serif')
    .attr('font-weight', '600').attr('font-size', '9.5px')
    .attr('letter-spacing', '0.07em')
    .text('DOMINGO DE PASCUA');

  const centerEasterDateText = layerCenter.append('text')
    .attr('y', 26).attr('text-anchor', 'middle')
    .attr('fill', '#FFFFFF')
    .attr('font-family', 'Roboto, sans-serif')
    .attr('font-weight', '700').attr('font-size', '14px')
    .text('5 de abril');

  function appendD3MoonGlyph(groupSelection) {
    groupSelection.each(function (d) {
      const g = d3.select(this);
      g.selectAll('*').remove();

      if (d.id === 'luna-nueva-pascual') {
        g.append('circle').attr('r', 10).attr('fill', AZUL_RUEDA)
          .attr('stroke', '#CBD5E1').attr('stroke-width', 2);
        g.append('circle').attr('r', 6.5).attr('fill', 'none')
          .attr('stroke', '#E2E8F0').attr('stroke-width', 1)
          .attr('stroke-dasharray', '2 2');
      } else if (d.id === 'luna-pascual') {
        g.append('circle').attr('r', 13.5).attr('fill', '#F59E0B').attr('fill-opacity', 0.28);
        g.append('circle').attr('r', 10.5).attr('fill', '#FEF3C7')
          .attr('stroke', '#F59E0B').attr('stroke-width', 2);
        g.append('circle').attr('cx', -3).attr('cy', -2.5).attr('r', 1.8).attr('fill', '#FDE68A');
        g.append('circle').attr('cx', 3.2).attr('cy', 1.5).attr('r', 2.3).attr('fill', '#FDE68A');
        g.append('circle').attr('cx', -1.5).attr('cy', 4).attr('r', 1.3).attr('fill', '#FDE68A');
      } else if (d.id === 'pascua') {
        g.append('circle').attr('r', 11).attr('fill', '#F59E0B')
          .attr('stroke', '#FFFFFF').attr('stroke-width', 2.2);
        g.append('circle').attr('r', 4.5).attr('fill', '#FEF3C7');
      } else {
        g.append('circle').attr('class', 'milestone-dot').attr('r', 6.8)
          .attr('fill', d.color).attr('stroke', '#FFFFFF').attr('stroke-width', 2);
      }
    });
  }

  function renderWheel(data) {
    const totalDays = data.dias_totales;
    const daysInMonths = [31, data.bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let accDays = 0;
    const monthsData = daysInMonths.map((days, idx) => {
      const startAngle = (accDays / totalDays) * 2 * Math.PI;
      accDays += days;
      const endAngle = (accDays / totalDays) * 2 * Math.PI;
      return {
        index: idx,
        name: MESES_SHORT[idx],
        startAngle,
        endAngle,
        midAngle: (startAngle + endAngle) / 2
      };
    });

    const monthArc = d3.arc()
      .innerRadius(innerMonthR).outerRadius(outerMonthR)
      .padAngle(0.006).cornerRadius(4);

    layerMonths.selectAll('path.month-arc')
      .data(monthsData, d => d.index)
      .join('path')
      .attr('class', 'month-arc')
      .attr('d', monthArc)
      .attr('fill', (d, i) => i % 2 === 0 ? AZUL_RUEDA : AZUL_RUEDA_CLARO)
      .attr('stroke', '#64748B').attr('stroke-width', 0.8);

    layerMonths.selectAll('text.month-label')
      .data(monthsData, d => d.index)
      .join('text')
      .attr('class', 'month-label')
      .attr('transform', d => {
        const r = (innerMonthR + outerMonthR) / 2;
        const angle = d.midAngle - Math.PI / 2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        let rot = (d.midAngle * 180) / Math.PI;
        if (rot > 90 && rot < 270) rot += 180;
        return `translate(${x}, ${y}) rotate(${rot})`;
      })
      .attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
      .attr('fill', '#F1F5F9')
      .attr('font-family', 'Roboto, sans-serif')
      .attr('font-size', '12px').attr('font-weight', '700')
      .text(d => d.name);

    // Ventana de Pascua y equinoccio convencional.
    const eqDoy = diaDelAnio(new Date(data.anio, 2, 21));
    const winStartDoy = diaDelAnio(new Date(data.anio, 2, 22));
    const winEndDoy = diaDelAnio(new Date(data.anio, 3, 25));

    const winArc = d3.arc()
      .innerRadius(outerMonthR + 4).outerRadius(outerMonthR + 11).cornerRadius(3);

    layerEasterWindow.selectAll('path.easter-win')
      .data([{
        startAngle: ((winStartDoy - 1) / totalDays) * 2 * Math.PI,
        endAngle: (winEndDoy / totalDays) * 2 * Math.PI
      }])
      .join('path')
      .attr('class', 'easter-win')
      .attr('d', winArc)
      .attr('fill', '#0EA5E9');

    const eqAngle = ((eqDoy - 0.5) / totalDays) * 2 * Math.PI - Math.PI / 2;
    layerEasterWindow.selectAll('line.equinox-line')
      .data([1]).join('line')
      .attr('class', 'equinox-line')
      .attr('x1', Math.cos(eqAngle) * (innerSeasonR - 6))
      .attr('y1', Math.sin(eqAngle) * (innerSeasonR - 6))
      .attr('x2', Math.cos(eqAngle) * (outerMonthR + 14))
      .attr('y2', Math.sin(eqAngle) * (outerMonthR + 14))
      .attr('stroke', '#0284C7').attr('stroke-width', 2)
      .attr('stroke-dasharray', '3 2');

    layerEasterWindow.selectAll('text.equinox-text')
      .data([1]).join('text')
      .attr('class', 'equinox-text')
      .attr('x', Math.cos(eqAngle) * (outerMonthR + 22))
      .attr('y', Math.sin(eqAngle) * (outerMonthR + 22))
      .attr('text-anchor', 'start').attr('dominant-baseline', 'central')
      .attr('fill', '#0369A1')
      .attr('font-family', 'Roboto, sans-serif')
      .attr('font-size', '11px').attr('font-weight', '700')
      .text('21 MAR · Equinoccio');

    // Marcador de "hoy" (solo cuando se está viendo el año actual).
    const hoy = new Date();
    if (hoy.getFullYear() === data.anio) {
      const ang = ((diaDelAnio(hoy) - 0.5) / totalDays) * 2 * Math.PI - Math.PI / 2;
      const cx = Math.cos(ang);
      const cy = Math.sin(ang);

      layerEasterWindow.selectAll('line.today-line').data([1]).join('line')
        .attr('class', 'today-line')
        .attr('x1', cx * (innerCoreR + 8)).attr('y1', cy * (innerCoreR + 8))
        .attr('x2', cx * (outerMonthR + 2)).attr('y2', cy * (outerMonthR + 2))
        .attr('stroke', '#0D9488').attr('stroke-width', 2.2)
        .attr('stroke-dasharray', '6 4');

      layerEasterWindow.selectAll('circle.today-dot').data([1]).join('circle')
        .attr('class', 'today-dot')
        .attr('cx', cx * milestoneTrackR).attr('cy', cy * milestoneTrackR)
        .attr('r', 4.5).attr('fill', '#0D9488')
        .attr('stroke', '#FFFFFF').attr('stroke-width', 1.5);

      layerEasterWindow.selectAll('text.today-text').data([1]).join('text')
        .attr('class', 'today-text')
        .attr('x', cx * (milestoneTrackR + 20)).attr('y', cy * (milestoneTrackR + 20))
        .attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
        .attr('fill', '#0F766E')
        .attr('font-family', 'Roboto, sans-serif')
        .attr('font-size', '9px').attr('font-weight', '900')
        .attr('letter-spacing', '0.08em')
        .text('HOY');
    } else {
      layerEasterWindow.selectAll('line.today-line, circle.today-dot, text.today-text').remove();
    }

    // Tiempos litúrgicos.
    const seasonsRaw = data.tiempos_liturgicos.map(t => t._raw);
    const seasonArc = d3.arc()
      .innerRadius(innerSeasonR).outerRadius(outerSeasonR)
      .padAngle(0.008).cornerRadius(5);

    const seasonJoin = layerSeasons.selectAll('path.season-arc')
      .data(seasonsRaw, d => d.id)
      .join(
        enter => enter.append('path')
          .attr('class', 'season-arc sector-arc')
          .attr('fill', d => colorRueda(d))
          .attr('stroke', '#FFFFFF').attr('stroke-width', 1.6)
          .each(function (d) {
            this._current = {
              startAngle: d.startRatio * 2 * Math.PI,
              endAngle: d.endRatio * 2 * Math.PI
            };
          })
          .attr('d', function (d) { return seasonArc(this._current); }),
        update => update,
        exit => exit.remove()
      );

    seasonJoin
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', d => `Tiempo litúrgico: ${d.nombre}`)
      .on('click', (event, d) => seleccionarTiempo(d))
      .on('keydown', activarConTeclado(seleccionarTiempo))
      .on('mouseenter', (event, d) => {
        sonarHover();
        updateDetailPanelFromSeason(d);
      })
      .transition()
      .duration(650)
      .ease(d3.easeCubicOut)
      .attr('fill', d => colorRueda(d))
      .attrTween('d', function (d) {
        const target = {
          startAngle: d.startRatio * 2 * Math.PI,
          endAngle: d.endRatio * 2 * Math.PI
        };
        const prev = this._current || target;
        const interpolate = d3.interpolate(prev, target);
        this._current = target;
        return t => seasonArc(interpolate(t));
      });

    layerSeasons.selectAll('text.season-days-label')
      .data(seasonsRaw, d => d.id)
      .join('text')
      .attr('class', 'season-days-label pointer-events-none')
      .transition()
      .duration(650)
      .attr('transform', d => {
        const midAngle = ((d.startRatio + d.endRatio) / 2) * 2 * Math.PI - Math.PI / 2;
        const r = (innerSeasonR + outerSeasonR) / 2;
        return `translate(${Math.cos(midAngle) * r}, ${Math.sin(midAngle) * r})`;
      })
      .attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
      .attr('fill', '#FFFFFF')
      .attr('font-family', 'Roboto, sans-serif')
      .attr('font-size', '12px').attr('font-weight', '700')
      .text(d => d.dias >= 20 ? `${d.dias}d` : '');

    // Hitos e iconos lunares.
    const milestonesRaw = data.hitos.map(h => h._raw);
    const milestoneEnter = layerMilestones.selectAll('g.milestone-node')
      .data(milestonesRaw, d => d.id)
      .join(
        enter => {
          const g = enter.append('g').attr('class', 'milestone-node');
          g.append('line').attr('class', 'milestone-stem')
            .attr('stroke-width', 1.4).attr('stroke-dasharray', '2 2');
          g.append('g').attr('class', 'milestone-glyph');
          return g;
        },
        update => update,
        exit => exit.remove()
      );

    milestoneEnter.select('g.milestone-glyph').call(appendD3MoonGlyph);

    milestoneEnter
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', d => `Hito litúrgico: ${d.nombre}`)
      .on('click', (event, d) => seleccionarHito(d))
      .on('keydown', activarConTeclado(seleccionarHito))
      .on('mouseenter', (event, d) => {
        sonarHover();
        updateDetailPanelFromMilestone(d);
        if (d.id === 'luna-pascual') return; // conserva su pulso continuo
        const glifo = d3.select(event.currentTarget).select('g.milestone-glyph').node();
        animar(glifo, {
          scale: 1.25, duration: 0.28, ease: 'back.out(2)',
          transformOrigin: '50% 50%', overwrite: true
        });
      })
      .on('mouseleave', (event, d) => {
        if (d.id === 'luna-pascual') return;
        const glifo = d3.select(event.currentTarget).select('g.milestone-glyph').node();
        animar(glifo, {
          scale: 1, duration: 0.25, ease: 'power2.out',
          transformOrigin: '50% 50%', overwrite: true
        });
      });

    milestoneEnter.transition()
      .duration(650).ease(d3.easeCubicOut)
      .attr('transform', d => {
        const angle = d.ratio * 2 * Math.PI - Math.PI / 2;
        return `translate(${Math.cos(angle) * milestoneTrackR}, ${Math.sin(angle) * milestoneTrackR})`;
      });

    milestoneEnter.select('line.milestone-stem')
      .attr('x1', 0).attr('y1', 0)
      .attr('x2', d => {
        const angle = d.ratio * 2 * Math.PI - Math.PI / 2;
        return Math.cos(angle) * (innerSeasonR - milestoneTrackR);
      })
      .attr('y2', d => {
        const angle = d.ratio * 2 * Math.PI - Math.PI / 2;
        return Math.sin(angle) * (innerSeasonR - milestoneTrackR);
      })
      .attr('stroke', d => d.color);

    const easterObj = data.hitos.find(h => h.id === 'pascua')._raw;
    centerYearText.text(data.anio);
    centerEasterDateText.text(formatearFechaES(easterObj.fecha));

    // Pulso discreto de la luna pascual y del punto "hoy".
    if (hayGSAP && !sinMovimiento) {
      const luna = milestoneEnter.select('g.milestone-glyph')
        .filter(d => d.id === 'luna-pascual').node();
      if (luna) {
        gsap.killTweensOf(luna);
        gsap.to(luna, {
          scale: 1.13, duration: 1.8, repeat: -1, yoyo: true,
          ease: 'sine.inOut', transformOrigin: '50% 50%'
        });
      }
      const puntoHoy = layerEasterWindow.select('circle.today-dot').node();
      if (puntoHoy) {
        gsap.killTweensOf(puntoHoy);
        gsap.to(puntoHoy, {
          scale: 1.35, opacity: 0.6, duration: 1.15, repeat: -1, yoyo: true,
          ease: 'sine.inOut', transformOrigin: '50% 50%'
        });
      }
    }

    highlightSelectedInWheel();
  }

  function highlightSelectedInWheel() {
    if (!currentData) return;
    layerSeasons.selectAll('path.season-arc')
      .attr('opacity', d => {
        const isSeasonSelected = currentData.tiempos_liturgicos.some(t => t.id === selectedItemId);
        if (!isSeasonSelected) return 1;
        return d.id === selectedItemId ? 1 : 0.68;
      });
    layerMilestones.selectAll('g.milestone-node')
      .attr('opacity', d => d.id === selectedItemId ? 1 : 0.9);
  }

  /* ---------------------------------------------------------------------- */
  /* 3. Ciclo metónico de 19 años                                           */
  /* ---------------------------------------------------------------------- */
  function renderMetonicChart(centerYear) {
    const container = d3.select('#metonic-chart-container');
    container.selectAll('*').remove();

    const width = 980;
    const height = 275;
    const margin = { top: 32, right: 24, bottom: 42, left: 68 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    let startY = Math.max(1900, centerYear - 9);
    if (startY + 18 > 2100) startY = 2100 - 18;

    const yearsWindow = d3.range(startY, startY + 19).map(y => {
      const info = calcularPascua(y);
      const march21 = new Date(y, 2, 21);
      const daysAfterEquinox = Math.round((info.easterDate - march21) / 86400000);
      return {
        year: y,
        daysAfterEquinox,
        goldenNumber: info.goldenNumber,
        isEmbolismic: info.isEmbolismic,
        dateLabel: `${info.easterDate.getDate()} ${MESES_SHORT[info.easterDate.getMonth()]}`
      };
    });

    const svg = container.append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('role', 'img')
      .attr('aria-label', 'Gráfico de oscilación de fechas de Pascua en un ciclo de 19 años');

    const g = svg.append('g').attr('transform', `translate(${margin.left}, ${margin.top})`);

    const xScale = d3.scaleBand()
      .domain(yearsWindow.map(d => d.year)).range([0, innerW]).padding(0.28);
    const yScale = d3.scaleLinear().domain([0, 36]).range([innerH, 0]);

    const yTicks = [1, 11, 25, 35];
    const yTickLabels = { 1: '22 Mar', 11: '1 Abr', 25: '15 Abr', 35: '25 Abr' };

    g.append('g').attr('class', 'grid-lines').selectAll('line')
      .data(yTicks).join('line')
      .attr('x1', 0).attr('x2', innerW)
      .attr('y1', d => yScale(d)).attr('y2', d => yScale(d))
      .attr('stroke', '#E2E8F0').attr('stroke-dasharray', '3 3');

    const yAxis = d3.axisLeft(yScale).tickValues(yTicks).tickFormat(d => yTickLabels[d]);
    g.append('g').call(yAxis)
      .call(ax => ax.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#475569').attr('font-family', 'Roboto, sans-serif')
      .attr('font-weight', '600').attr('font-size', '12px');

    const xAxis = d3.axisBottom(xScale);
    g.append('g').attr('transform', `translate(0, ${innerH})`).call(xAxis)
      .call(ax => ax.select('.domain').attr('stroke', '#CBD5E1'))
      .selectAll('text')
      .attr('fill', d => d === centerYear ? '#0F172A' : '#475569')
      .attr('font-family', 'Roboto, sans-serif')
      .attr('font-weight', d => d === centerYear ? '900' : '500')
      .attr('font-size', '12px');

    const lineGen = d3.line()
      .x(d => xScale(d.year) + xScale.bandwidth() / 2)
      .y(d => yScale(d.daysAfterEquinox));

    g.append('path').datum(yearsWindow)
      .attr('fill', 'none').attr('stroke', '#94A3B8')
      .attr('stroke-width', 1.6).attr('stroke-opacity', 0.55)
      .attr('d', lineGen);

    const bars = g.selectAll('g.metonic-bar')
      .data(yearsWindow).join('g')
      .attr('class', 'metonic-bar cursor-pointer')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', d => `Ir al año ${d.year}`)
      .on('click', (event, d) => setYear(d.year))
      .on('keydown', activarConTeclado(d => setYear(d.year)));

    bars.append('rect')
      .attr('x', d => xScale(d.year))
      .attr('y', d => yScale(d.daysAfterEquinox))
      .attr('width', xScale.bandwidth())
      .attr('height', d => innerH - yScale(d.daysAfterEquinox))
      .attr('rx', 6)
      .attr('fill', d => {
        if (d.year === centerYear) return '#F59E0B';
        return d.isEmbolismic ? '#7E22CE' : '#1E3A8A';
      })
      .attr('opacity', d => d.year === centerYear ? 1 : 0.88);

    bars.append('text')
      .attr('x', d => xScale(d.year) + xScale.bandwidth() / 2)
      .attr('y', d => yScale(d.daysAfterEquinox) - 18)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.year === centerYear ? '#B45309' : '#334155')
      .attr('font-family', 'Roboto, sans-serif')
      .attr('font-size', '11px')
      .attr('font-weight', d => d.year === centerYear ? '900' : '600')
      .text(d => d.dateLabel);

    bars.each(function (d) {
      const bg = d3.select(this);
      const cx = xScale(d.year) + xScale.bandwidth() / 2;
      const cy = yScale(d.daysAfterEquinox) - 8;
      if (d.isEmbolismic) {
        bg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 5)
          .attr('fill', '#FEF3C7').attr('stroke', '#7E22CE').attr('stroke-width', 1.4);
      } else {
        bg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 4.5)
          .attr('fill', '#0F172A').attr('stroke', '#64748B').attr('stroke-width', 1.1);
      }
    });
  }

  /* ---------------------------------------------------------------------- */
  /* 4. Paneles, tablas y pestañas                                          */
  /* ---------------------------------------------------------------------- */
  function renderSynodicStrip(data) {
    const info = data._easterInfo;
    const strip = document.getElementById('synodic-phases-strip');
    const equinoxDate = new Date(data.anio, 2, 21);

    const stages = [
      { phase: 'new', tag: 'Día 1 Lunación', title: 'Luna Nueva Pascual', date: formatearFechaES(info.paschalNewMoon), sub: '1 de Nisán (Novilunio)', highlight: false },
      { phase: 'waxing', tag: 'Día 7 Lunación', title: 'Cuarto Creciente', date: formatearFechaES(info.paschalFirstQuarter), sub: '50% disco iluminado', highlight: false },
      { phase: 'sun', tag: 'Ancla Solar', title: 'Equinoccio Vernal', date: formatearFechaES(equinoxDate), sub: 'Límite eclesiástico fijo', highlight: false },
      { phase: 'full', tag: 'Día 14 Lunación', title: 'Luna Llena Pascual', date: formatearFechaES(info.paschalFullMoon), sub: '14 de Nisán · Pésaj', highlight: true },
      { phase: 'sun', tag: 'Regla Nicea', title: 'Domingo de Pascua', date: formatearFechaES(info.easterDate), sub: 'Resurrección del Señor', highlight: true },
      { phase: 'waning', tag: 'Día 21 Lunación', title: 'Cuarto Menguante', date: formatearFechaES(info.paschalLastQuarter), sub: 'Octava de Pascua', highlight: false }
    ];

    strip.innerHTML = stages.map(st => `
      <div class="rounded-xl p-3.5 border transition ${st.highlight ? 'bg-amber-50/70 border-amber-300 shadow-sm' : 'bg-slate-50/80 border-slate-200/80'} flex flex-col justify-between">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-[11px] font-mono font-semibold ${st.highlight ? 'text-amber-800' : 'text-slate-500'}">${st.tag}</span>
          <div class="w-8 h-8 rounded-lg ${st.highlight ? 'bg-slate-900' : 'bg-white border border-slate-200'} flex items-center justify-center shrink-0">
            ${getMoonPhaseSVG(st.phase, 22)}
          </div>
        </div>
        <div>
          <div class="text-xs font-bold text-deep-900 leading-tight">${st.title}</div>
          <div class="text-sm font-mono font-bold ${st.highlight ? 'text-amber-700' : 'text-deep-700'} mt-0.5">${st.date}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">${st.sub}</div>
        </div>
      </div>
    `).join('');
  }

  function aplicarBadge(color, texto) {
    const badge = document.getElementById('detail-badge');
    badge.textContent = texto;
    badge.style.backgroundColor = `${color}33`;
    badge.style.color = '#FFFFFF';
    badge.style.borderColor = `${color}88`;
  }

  function updateDetailPanelFromSeason(season) {
    aplicarBadge(season.color, `Tiempo Litúrgico · ${season.colorNombre}`);
    actualizarImagenDetalle(season.id, season.nombre);
    document.getElementById('detail-moon-slot').innerHTML = getMoonPhaseSVG(season.moonPhase || 'waxing', 28);
    document.getElementById('detail-offset').textContent = `Duración: ${season.dias} días`;
    document.getElementById('detail-title').textContent = season.nombre;
    document.getElementById('detail-dates').textContent = `Del ${formatearFechaES(season.startDate)} al ${formatearFechaES(season.endDate, true)}`;
    document.getElementById('detail-description').textContent = season.descripcion;
    document.getElementById('detail-astro').textContent = season.astro;
    document.getElementById('detail-pesach').textContent = season.pesach;
  }

  function updateDetailPanelFromMilestone(milestone) {
    aplicarBadge(milestone.color, `Hito Litúrgico · ${milestone.colorNombre}`);
    actualizarImagenDetalle(milestone.id, milestone.nombre);
    document.getElementById('detail-moon-slot').innerHTML = getMoonPhaseSVG(milestone.moonPhase || 'full', 28);
    document.getElementById('detail-offset').textContent = milestone.desplazamiento;
    document.getElementById('detail-title').textContent = milestone.nombre;
    document.getElementById('detail-dates').textContent = milestone.fechaTexto;
    document.getElementById('detail-description').textContent = milestone.descripcion;
    document.getElementById('detail-astro').textContent = milestone.astro;
    document.getElementById('detail-pesach').textContent = milestone.pesach;
  }

  function renderMilestonesList(data) {
    const container = document.getElementById('milestones-list');
    container.innerHTML = '';

    data.hitos.forEach(item => {
      const m = item._raw;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'w-full text-left py-2.5 px-2.5 rounded-xl hover:bg-slate-50 transition flex items-center justify-between gap-3 group';
      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-slate-900/95 flex items-center justify-center shrink-0 shadow-sm">
            ${getMoonPhaseSVG(m.moonPhase || 'full', 20)}
          </div>
          <div class="truncate">
            <div class="text-sm font-bold text-deep-900 group-hover:text-deep-700 truncate">${m.nombre}</div>
            <div class="text-xs font-mono text-slate-500">${m.desplazamiento}</div>
          </div>
        </div>
        <div class="text-right shrink-0">
          <span class="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200/80">${formatearFechaES(m.fecha)}</span>
        </div>
      `;
      row.addEventListener('click', () => seleccionarHito(m));
      container.appendChild(row);
    });
  }

  /* ---------------------------------------------------------------------- */
  /* 4b. Calendario mensual                                                 */
  /* ---------------------------------------------------------------------- */
  function escaparHTML(valor) {
    return String(valor).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function resumenDelMes(anio, mes) {
    const total = diasDelMes(anio, mes);
    const porTemporada = new Map();

    for (let d = 1; d <= total; d++) {
      const iso = aISO(new Date(anio, mes, d));
      const temporada = temporadaEnFecha(currentData, iso);
      if (!temporada) continue;
      if (!porTemporada.has(temporada.id)) {
        porTemporada.set(temporada.id, { temporada, dias: 0 });
      }
      porTemporada.get(temporada.id).dias++;
    }

    const prefijo = `${anio}-${String(mes + 1).padStart(2, '0')}`;
    const hitosMes = currentData.hitos.filter(h => h.fecha.startsWith(prefijo));
    return { total, porTemporada: Array.from(porTemporada.values()), hitosMes };
  }

  function renderDetalleMensual() {
    const detalle = document.getElementById('mensual-detalle');
    if (!detalle) return;

    if (!diaSeleccionadoMensual) {
      const resumen = resumenDelMes(currentYear, currentMonth);
      const chipsTemporadas = resumen.porTemporada.map(({ temporada, dias }) => `
        <span class="mensual-detalle-chip">
          <span class="mensual-leyenda-punto" style="background:${temporada.color_hex}"></span>
          ${escaparHTML(temporada.nombre)} · ${dias} día${dias === 1 ? '' : 's'}
        </span>`).join('');
      const chipsHitos = resumen.hitosMes.map(h => `
        <span class="mensual-detalle-chip" style="color:#92400e;border-color:#fcd34d;background:#fffbeb">
          ★ ${escaparHTML(h.nombre)} · ${escaparHTML(h.desplazamiento)}
        </span>`).join('');

      detalle.innerHTML = `
        <p class="mensual-detalle-vacio">
          ${MESES_ES[currentMonth]} de ${currentYear} · ${resumen.total} días.
          Selecciona un día para ver su tiempo litúrgico y sus hitos.
        </p>
        <div class="mensual-resumen">${chipsTemporadas}${chipsHitos}</div>`;
      return;
    }

    const [anio, mes, dia] = diaSeleccionadoMensual.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    const temporada = temporadaEnFecha(currentData, diaSeleccionadoMensual);
    const hitos = hitosEnFecha(currentData, diaSeleccionadoMensual).map(h => h._raw || h);
    const esHoy = diaSeleccionadoMensual === aISO(new Date());
    const hitosTexto = hitos.length
      ? hitos.map(h => `${escaparHTML(h.nombre)} (${escaparHTML(h.desplazamiento)})`).join('; ')
      : 'Sin hito especial en esta fecha.';

    let resolucion = null;
    if (window.DatosLiturgicos) {
      try {
        resolucion = resolverDia(diaSeleccionadoMensual, currentData, window.DatosLiturgicos);
      } catch (err) {
        console.warn('No se pudo resolver el santoral del día:', err);
      }
    }

    const cicloTexto = resolucion
      ? `Dominical ${resolucion.ciclo.dominical} · Ferial ${resolucion.ciclo.ferial}`
      : '—';

    const celebracionHTML = resolucion
      ? `<li><strong>Celebración:</strong> ${escaparHTML(resolucion.celebracion.nombre)}
           <span class="mensual-rango">${escaparHTML(resolucion.celebracion.rangoNombre)}</span></li>`
      : '';

    const santoralHTML = resolucion && resolucion.santoral.length
      ? `<div class="mensual-detalle-bloque">
           <h3 class="mensual-detalle-subtitulo">Santoral</h3>
           <ul class="mensual-santoral">
             ${resolucion.santoral.map(s => `<li>
               <span>${escaparHTML(s.nombre)}</span>
               <span class="mensual-rango">${escaparHTML(RANGOS_UI[s.rango] || '')}</span>
             </li>`).join('')}
           </ul>
         </div>`
      : '';

    const lecturasHTML = resolucion && resolucion.lecturas.length
      ? `<div class="mensual-detalle-bloque">
           <h3 class="mensual-detalle-subtitulo">Lecturas</h3>
           <ul class="mensual-lecturas">
             ${resolucion.lecturas.map(([tipo, cita], i, arr) => {
               let etiqueta = ETIQUETAS_LECTURA[tipo] || tipo;
               if (tipo === 'e') {
                 const evangelios = arr.filter(l => l[0] === 'e').length;
                 if (evangelios > 1) {
                   etiqueta = i === arr.findIndex(l => l[0] === 'e')
                     ? 'Evangelio (procesión)'
                     : 'Evangelio de la Pasión';
                 }
               }
               return `<li>
                 <span class="mensual-lectura-tipo">${escaparHTML(etiqueta)}</span>
                 <span class="mensual-lectura-cita">${escaparHTML(cita)}</span>
               </li>`;
             }).join('')}
           </ul>
         </div>`
      : '';

    detalle.innerHTML = `
      <div class="mensual-detalle-cabecera">
        <span class="mensual-detalle-fecha">${formatearFechaCompletaES(fecha)}</span>
        ${esHoy ? '<span class="mensual-detalle-chip" style="color:#b45309;border-color:#fcd34d;background:#fffbeb">Hoy</span>' : ''}
        ${temporada ? `<span class="mensual-detalle-chip">
          <span class="mensual-leyenda-punto" style="background:${temporada.color_hex}"></span>
          ${escaparHTML(temporada.nombre)}
        </span>` : ''}
      </div>
      <ul class="mensual-detalle-lista">
        ${celebracionHTML}
        <li><strong>Ciclo:</strong> ${cicloTexto}</li>
        <li><strong>Color litúrgico:</strong> ${temporada ? escaparHTML(temporada.color_liturgico) : '—'}</li>
        <li><strong>Día del año:</strong> ${diaDelAnio(fecha)} de ${currentData.dias_totales}</li>
        <li><strong>Hitos:</strong> ${hitosTexto}</li>
      </ul>
      ${santoralHTML}
      ${lecturasHTML}
      ${temporada && temporada._raw ? `<p class="mensual-detalle-desc">${escaparHTML(temporada._raw.descripcion)}</p>` : ''}`;
  }

  function seleccionarDiaMensual(iso) {
    diaSeleccionadoMensual = iso;
    document.querySelectorAll('#mensual-grid .mensual-dia').forEach(btn => {
      const activo = btn.dataset.fecha === iso;
      btn.classList.toggle('seleccionado', activo);
      btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
    });
    renderDetalleMensual();
  }

  function renderCalendarioMensual(data) {
    if (!data) return;
    const contenedor = document.getElementById('mensual-grid');
    if (!contenedor) return;

    document.getElementById('mensual-anio').textContent = currentYear;
    document.getElementById('mensual-anio-control').textContent = currentYear;
    document.getElementById('mensual-mes').textContent = MESES_ES[currentMonth];

    const leyenda = document.getElementById('mensual-leyenda');
    const coloresVistos = new Set();
    leyenda.innerHTML = '';
    data.tiempos_liturgicos.forEach(t => {
      if (coloresVistos.has(t.color_hex)) return;
      coloresVistos.add(t.color_hex);
      const item = document.createElement('span');
      item.className = 'mensual-leyenda-item';
      item.innerHTML = `<span class="mensual-leyenda-punto" style="background:${t.color_hex}"></span>${escaparHTML(t.color_liturgico)}`;
      leyenda.appendChild(item);
    });

    contenedor.innerHTML = '';
    const totalDias = diasDelMes(currentYear, currentMonth);
    const offset = offsetLunesMes(currentYear, currentMonth);
    const hoyISO = aISO(new Date());

    for (let i = 0; i < offset; i++) {
      const vacio = document.createElement('div');
      vacio.className = 'mensual-vacio';
      contenedor.appendChild(vacio);
    }

    for (let dia = 1; dia <= totalDias; dia++) {
      const fecha = new Date(currentYear, currentMonth, dia);
      const iso = aISO(fecha);
      const temporada = temporadaEnFecha(data, iso);
      const hitos = hitosEnFecha(data, iso).map(h => h._raw || h);
      const boton = document.createElement('button');

      boton.type = 'button';
      boton.className = 'mensual-dia';
      boton.dataset.fecha = iso;
      boton.setAttribute('aria-pressed', iso === diaSeleccionadoMensual ? 'true' : 'false');
      boton.setAttribute('aria-label',
        `${formatearFechaCompletaES(fecha)}. ${temporada ? temporada.nombre : 'Sin tiempo litúrgico'}. ` +
        `${hitos.length ? 'Hitos: ' + hitos.map(h => h.nombre).join(', ') : 'Sin hito especial'}.`
      );

      if (fecha.getDay() === 0) boton.classList.add('es-domingo');
      if (iso === hoyISO) {
        boton.classList.add('es-hoy');
        boton.setAttribute('aria-current', 'date');
      }
      if (iso === diaSeleccionadoMensual) boton.classList.add('seleccionado');

      boton.innerHTML = `
        <span class="mensual-barra" style="background:${temporada ? temporada.color_hex : '#94A3B8'}"></span>
        <span class="mensual-numero">${dia}</span>
        <span class="mensual-temporada">${temporada ? escaparHTML(temporada.nombre) : ''}</span>
        ${hitos.length ? `<span class="mensual-hito">${escaparHTML(hitos.map(h => h.nombre).join(' · '))}</span>` : ''}`;

      boton.addEventListener('click', () => seleccionarDiaMensual(iso));
      contenedor.appendChild(boton);
    }

    const resto = (7 - ((offset + totalDias) % 7)) % 7;
    for (let i = 0; i < resto; i++) {
      const vacio = document.createElement('div');
      vacio.className = 'mensual-vacio';
      contenedor.appendChild(vacio);
    }

    renderDetalleMensual();
  }

  /* ---------------------------------------------------------------------- */
  /* 4c. Calendario dominical anual (ciclos A, B, C + Juan)                 */
  /* ---------------------------------------------------------------------- */
  function cicloDelAnioLiturgico(anio) {
    return { 0: 'C', 1: 'A', 2: 'B' }[((anio % 3) + 3) % 3];
  }

  // Devuelve el año litúrgico más cercano al año seleccionado que pertenece
  // al ciclo pedido. Así las pestañas A/B/C muestran fechas reales.
  function anioLiturgicoDeCiclo(base, ciclo) {
    const objetivo = { A: 1, B: 2, C: 0 }[ciclo];
    for (const delta of [0, 1, -1, 2, -2]) {
      const anio = base + delta;
      if (anio < 1900 || anio > 2100) continue;
      if (((anio % 3) + 3) % 3 === objetivo) return anio;
    }
    return base;
  }

  function formatearFechaCorta(iso) {
    const [anio, mes, dia] = iso.split('-').map(Number);
    return `${dia} ${MESES_SHORT[mes - 1].toLowerCase()} ${anio}`;
  }

  // Enumera los domingos del año litúrgico: desde el primer domingo de
  // Adviento (año litúrgico - 1) hasta Jesucristo Rey del Universo.
  function domingosDelAnioLiturgico(anioLit) {
    if (cacheDomingosLiturgicos.has(anioLit)) {
      return cacheDomingosLiturgicos.get(anioLit);
    }

    const datosPorAnio = new Map();
    const datosDe = anio => {
      if (!datosPorAnio.has(anio)) {
        datosPorAnio.set(anio, anio === currentYear && currentData ? currentData : generar(anio));
      }
      return datosPorAnio.get(anio);
    };

    const domingos = [];
    let iso = aISO(primerDomingoAdviento(anioLit - 1));
    const fin = aISO(sumarDias(primerDomingoAdviento(anioLit), -7));

    while (iso <= fin) {
      const anioCivil = Number(iso.slice(0, 4));
      const resolucion = resolverDia(iso, datosDe(anioCivil), window.DatosLiturgicos);
      domingos.push({ iso, ...resolucion });
      iso = aISO(sumarDias(new Date(`${iso}T00:00:00`), 7));
    }

    cacheDomingosLiturgicos.set(anioLit, domingos);
    return domingos;
  }

  function claveGrupoDominical(resolucion) {
    const id = resolucion.temporada ? resolucion.temporada.id : 'otro';
    return id === 'navidad-inicio' || id === 'navidad-fin' ? 'navidad' : id;
  }

  function nombreGrupoDominical(clave, temporada) {
    if (NOMBRES_GRUPOS_DOMINICALES[clave]) return NOMBRES_GRUPOS_DOMINICALES[clave];
    return temporada ? temporada.nombre : 'Celebraciones';
  }

  function agruparDomingos(domingos) {
    const grupos = [];
    domingos.forEach(domingo => {
      const clave = claveGrupoDominical(domingo);
      let grupo = grupos.find(g => g.clave === clave);
      if (!grupo) {
        grupo = {
          clave,
          nombre: nombreGrupoDominical(clave, domingo.temporada),
          color: domingo.temporada && domingo.temporada.color_hex
            ? domingo.temporada.color_hex
            : '#94a3b8',
          domingos: []
        };
        grupos.push(grupo);
      }
      grupo.domingos.push(domingo);
    });
    return grupos;
  }

  function lecturasDelDomingo(domingo) {
    const lecturas = { p: '', s: '', sg: '', e: '' };
    (domingo.lecturas || []).forEach(([tipo, cita]) => {
      if (tipo in lecturas) lecturas[tipo] = cita;
    });
    return lecturas;
  }

  function renderResumenDominical(anioLit, ciclo, domingos, esJuan) {
    const contenedor = document.getElementById('dominical-resumen');
    if (!contenedor) return;

    const info = CICLOS_DOMINICALES[ciclo];
    const inicio = aISO(primerDomingoAdviento(anioLit - 1));
    const fin = aISO(sumarDias(primerDomingoAdviento(anioLit), -7));
    const chips = [];

    if (esJuan) {
      chips.push('<span class="dominical-chip"><strong>Evangelio de Juan</strong></span>');
      chips.push(`<span class="dominical-chip">Ciclo ${ciclo} · ${info.evangelista} (${anioLit})</span>`);
    } else {
      chips.push(`<span class="dominical-chip"><strong>Año litúrgico ${anioLit}</strong></span>`);
      chips.push(`<span class="dominical-chip">Ciclo ${ciclo} · ${info.evangelista}</span>`);
    }

    chips.push(`<span class="dominical-chip">${formatearFechaCorta(inicio)} – ${formatearFechaCorta(fin)}</span>`);
    chips.push(`<span class="dominical-chip">${domingos.length} domingo${domingos.length === 1 ? '' : 's'}</span>`);

    const cicloActual = cicloDelAnioLiturgico(currentYear);
    const esCicloActual = ciclo === cicloActual
      && anioLit === anioLiturgicoDeCiclo(currentYear, cicloActual);
    if (esCicloActual) {
      chips.push(`<span class="dominical-chip es-destacado">Ciclo actual · ${currentYear}</span>`);
    } else {
      chips.push(`<span class="dominical-chip">Año ${currentYear}: ciclo ${cicloActual}</span>`);
    }

    const nota = esJuan
      ? `El evangelio de Juan no forma un ciclo anual propio: esta vista reúne los domingos del ciclo ${ciclo} (${anioLit}) en los que se proclama.`
      : `Vista completa del año litúrgico ${anioLit}, desde el primer domingo de Adviento hasta Jesucristo Rey del Universo. Las fechas corresponden al ciclo ${ciclo}.`;

    contenedor.innerHTML = `
      <div class="dominical-chips">${chips.join('')}</div>
      <p class="dominical-nota">${escaparHTML(nota)}</p>`;
  }

  function renderTablaDominical(domingos) {
    const contenedor = document.getElementById('dominical-lista');
    if (!contenedor) return;

    if (!domingos.length) {
      contenedor.innerHTML = '<p class="dominical-vacio">No hay domingos que mostrar en este ciclo.</p>';
      return;
    }

    const hoy = aISO(new Date());
    const grupos = agruparDomingos(domingos);

    const filas = grupos.map(grupo => {
      const filasGrupo = grupo.domingos.map(domingo => {
        const lecturas = lecturasDelDomingo(domingo);
        const [anio, mes, dia] = domingo.iso.split('-').map(Number);
        const rango = domingo.celebracion && domingo.celebracion.rango !== 'D'
          ? `<span class="dominical-rango">${escaparHTML(domingo.celebracion.rangoNombre || '')}</span>`
          : '';
        const esHoy = domingo.iso === hoy;

        const celdas = ['p', 's', 'sg', 'e'].map(tipo => {
          const clase = tipo === 'e' ? ' class="dominical-evangelio"' : '';
          return `<td data-label="${ETIQUETAS_DOMINICAL[tipo]}"${clase}><span class="dominical-ref">${escaparHTML(lecturas[tipo] || '—')}</span></td>`;
        }).join('');

        return `<tr class="dominical-fila${esHoy ? ' es-hoy' : ''}" data-fecha="${domingo.iso}">
          <td data-label="Fecha"><time class="dominical-fecha" datetime="${domingo.iso}">${dia} ${MESES_SHORT[mes - 1].toLowerCase()} <span class="dominical-anio">${anio}</span></time></td>
          <td data-label="Domingo"><span class="dominical-nombre">${escaparHTML(domingo.celebracion.nombre)}${rango}</span></td>
          ${celdas}
        </tr>`;
      }).join('');

      return `<tr class="dominical-grupo">
        <th colspan="6" scope="rowgroup">
          <span class="dominical-color" style="background:${grupo.color}"></span>${escaparHTML(grupo.nombre)}
          <span class="dominical-grupo-cuenta">${grupo.domingos.length} domingo${grupo.domingos.length === 1 ? '' : 's'}</span>
        </th>
      </tr>${filasGrupo}`;
    }).join('');

    contenedor.innerHTML = `
      <div class="dominical-tabla-envoltura">
        <table class="dominical-tabla">
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Domingo / celebración</th>
              <th scope="col">1.ª lectura</th>
              <th scope="col">Salmo</th>
              <th scope="col">2.ª lectura</th>
              <th scope="col">Evangelio</th>
            </tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </div>`;
  }

  function actualizarTabsDominicales(cicloActual) {
    document.querySelectorAll('.dominical-tab').forEach(btn => {
      const ciclo = btn.dataset.ciclo;
      const activo = ciclo === cicloDominicalVista;
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-selected', activo ? 'true' : 'false');
      btn.tabIndex = activo ? 0 : -1;

      if (ciclo !== 'Juan') {
        btn.classList.toggle('es-ciclo-actual', ciclo === cicloActual);
        const detalle = btn.querySelector('.dominical-tab-detalle');
        if (detalle) detalle.textContent = String(anioLiturgicoDeCiclo(currentYear, ciclo));
      }
    });
  }

  function renderCalendarioDominical() {
    const tabs = document.getElementById('dominical-tabs');
    if (!tabs) return;

    const cicloActual = cicloDelAnioLiturgico(currentYear);
    if (!cicloDominicalVista) cicloDominicalVista = cicloActual;
    if (!ultimoCicloConcreto) ultimoCicloConcreto = cicloActual;
    actualizarTabsDominicales(cicloActual);

    const esJuan = cicloDominicalVista === 'Juan';
    const cicloBase = esJuan ? ultimoCicloConcreto : cicloDominicalVista;
    const anioLit = anioLiturgicoDeCiclo(currentYear, cicloBase);

    let domingos = domingosDelAnioLiturgico(anioLit);
    if (esJuan) {
      domingos = domingos.filter(domingo => {
        const evangelio = (domingo.lecturas || []).find(l => l[0] === 'e');
        return Boolean(evangelio && /^Jn\b/.test(evangelio[1]));
      });
    }

    renderResumenDominical(anioLit, cicloBase, domingos, esJuan);
    renderTablaDominical(domingos);

    const panel = document.getElementById('dominical-panel');
    if (panel) panel.setAttribute('aria-labelledby', `tab-ciclo-${cicloDominicalVista.toLowerCase()}`);
  }

  function seleccionarCicloDominical(ciclo) {
    if (!['A', 'B', 'C', 'Juan'].includes(ciclo)) return;
    if (ciclo !== 'Juan') ultimoCicloConcreto = ciclo;
    cicloDominicalVista = ciclo;
    renderCalendarioDominical();
  }

  function cambiarMes(delta) {
    let mes = currentMonth + delta;
    let anio = currentYear;

    if (mes < 0) { mes = 11; anio--; }
    if (mes > 11) { mes = 0; anio++; }

    if (anio < 1900 || anio > 2100) {
      showToast('El rango del calendario es 1900–2100');
      return;
    }

    currentMonth = mes;
    guardarPreferencia('calendarioLiturgico.mes', currentMonth);
    diaSeleccionadoMensual = null;

    if (anio !== currentYear) {
      setYear(anio);
    } else {
      renderCalendarioMensual(currentData);
    }
  }

  function irAlMesActual() {
    const hoy = new Date();
    const anio = hoy.getFullYear();

    if (anio < 1900 || anio > 2100) {
      showToast('El año actual está fuera del rango 1900–2100');
      return;
    }

    currentMonth = hoy.getMonth();
    diaSeleccionadoMensual = aISO(hoy);
    guardarPreferencia('calendarioLiturgico.mes', currentMonth);
    setYear(anio);
    showToast(`Hoy: ${formatearFechaCompletaES(hoy)}`);
  }

  function actualizarBotonAnioActual() {
    const boton = document.getElementById('btn-anio-actual');
    if (!boton) return;
    const anioActual = new Date().getFullYear();
    const esActual = currentYear === anioActual;
    boton.classList.toggle('es-anio-actual', esActual);
    boton.title = esActual ? 'Ya estás en el año actual' : `Volver a ${anioActual}`;
    boton.setAttribute('aria-label', esActual
      ? 'Año actual, ya seleccionado'
      : `Volver al año actual (${anioActual})`);
  }

  function renderAlgorithmSteps(data) {
    const c = data.computo_lunisolar;
    const p = c.parametros_meeus;
    const steps = [
      {
        step: 'Paso 1 · Ciclo Metónico',
        formula: `a = ${data.anio} mod 19 = ${p.a}`,
        result: `Número Áureo: ${c.ciclo_metonico_anio}`,
        detail: c.es_anio_embolismico_13_meses
          ? 'Posición embolísmica: requiere mes intercalar en calendarios lunisolares.'
          : 'Posición común de 12 meses lunares sinódicos.'
      },
      {
        step: 'Paso 2 · Epacta Gregoriana',
        formula: `Epacta = ${c.epacta_gregoriana} días`,
        result: 'Edad lunar al 1 Ene',
        detail: 'Incorpora las correcciones seculares solares y lunares de la reforma de 1582.'
      },
      {
        step: 'Paso 3 · Luna Llena Pascual',
        formula: `21 Mar + h (${p.h}d)`,
        result: formatearFechaES(new Date(c.luna_llena_pascual_14_nisan + 'T00:00:00')),
        detail: 'Primera luna llena eclesiástica en o tras el equinoccio convencional (14 Nisán).'
      },
      {
        step: 'Paso 4 · Regla Dominical',
        formula: `l = ${p.l} (ajuste semanal)`,
        result: formatearFechaES(new Date(c.domingo_pascua + 'T00:00:00')),
        detail: 'Primer domingo estrictamente posterior a la luna llena pascual.'
      }
    ];

    document.getElementById('algorithm-steps-grid').innerHTML = steps.map(s => `
      <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-1.5">
        <span class="text-xs font-bold uppercase tracking-wider text-deep-700">${s.step}</span>
        <div class="font-mono text-xs text-slate-600 bg-white px-2.5 py-1 rounded border border-slate-200">${s.formula}</div>
        <div class="text-base font-bold text-deep-900 pt-1">${s.result}</div>
        <p class="text-xs text-slate-600 leading-relaxed">${s.detail}</p>
      </div>
    `).join('');

    document.getElementById('algorithm-vars-strip').innerHTML = `
      <span class="text-amber-400 font-bold">Variables intermedias:</span>
      <span>a=${p.a}</span><span>b=${p.b}</span><span>c=${p.c}</span>
      <span>d=${p.d}</span><span>e=${p.e}</span><span>f=${p.f}</span>
      <span>g=${p.g}</span><span>h=${p.h}</span><span>i=${p.i}</span>
      <span>k=${p.k}</span><span>l=${p.l}</span><span>m=${p.m}</span>
    `;
  }

  function updateJSONInspector(data) {
    const limpio = {
      anio: data.anio,
      bisiesto: data.bisiesto,
      dias_totales: data.dias_totales,
      computo_lunisolar: data.computo_lunisolar,
      resumen: data.resumen,
      tiempos_liturgicos: data.tiempos_liturgicos.map(({ _raw, ...rest }) => rest),
      hitos: data.hitos.map(({ _raw, ...rest }) => rest)
    };
    document.getElementById('json-output').textContent = JSON.stringify(limpio, null, 2);
  }

  function updateKPIs(data) {
    const easterHito = data.hitos.find(h => h.id === 'pascua')._raw;
    const moonHito = data.hitos.find(h => h.id === 'luna-pascual')._raw;
    const adventHito = data.hitos.find(h => h.id === 'adviento-hito')._raw;

    const march21 = new Date(data.anio, 2, 21);
    const diffEquinox = Math.round((easterHito.fecha - march21) / 86400000);

    document.getElementById('kpi-easter-date').textContent = formatearFechaES(easterHito.fecha);
    document.getElementById('kpi-easter-meta').textContent = `${diffEquinox} días después del 21 de marzo`;
    document.getElementById('kpi-paschal-moon').textContent = formatearFechaES(moonHito.fecha);

    const pesachPrev = sumarDias(moonHito.fecha, -1);
    document.getElementById('kpi-pesach-note').textContent =
      `Pésaj aprox.: anochecer del ${pesachPrev.getDate()}–${formatearFechaES(moonHito.fecha)}`;

    const c = data.computo_lunisolar;
    document.getElementById('kpi-golden-number').textContent = c.ciclo_metonico_anio;
    document.getElementById('kpi-epact').textContent = c.epacta_gregoriana;

    const badge = document.getElementById('kpi-embolismic-badge');
    const moonIconSlot = document.getElementById('kpi-metonic-moon-icon');
    if (c.es_anio_embolismico_13_meses) {
      badge.textContent = 'Embolísmico (13m)';
      badge.className = 'px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-900 border border-purple-200';
      moonIconSlot.innerHTML = getMoonPhaseSVG('full', 24);
    } else {
      badge.textContent = 'Año Común (12m)';
      badge.className = 'px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-700';
      moonIconSlot.innerHTML = getMoonPhaseSVG('waxing', 24);
    }

    document.getElementById('kpi-advent-date').textContent = formatearFechaES(adventHito.fecha);
    document.getElementById('kpi-ordinary-weeks').textContent =
      `${data.resumen.semanas_tiempo_ordinario} semanas de Tiempo Ordinario`;

    const hoy = new Date();
    document.getElementById('today-pill').textContent =
      `Hoy: ${formatearFechaES(hoy, true)}${hoy.getFullYear() === data.anio ? ' · marcado en la rueda' : ''}`;
  }

  /* ---------------------------------------------------------------------- */
  /* 5. Descargas y navegación                                              */
  /* ---------------------------------------------------------------------- */
  function descargar(tipo) {
    const nombre = tipo === 'json'
      ? `calendario-liturgico-${currentYear}.json`
      : `hitos-liturgicos-${currentYear}.csv`;

    let contenido;
    let mime;

    if (tipo === 'json') {
      contenido = document.getElementById('json-output').textContent;
      mime = 'application/json;charset=utf-8';
    } else {
      const columnas = ['id', 'nombre', 'fecha', 'desplazamiento', 'fase_lunar', 'color_hex'];
      const filas = [columnas];
      currentData.hitos.forEach(h => filas.push(columnas.map(c => h[c])));
      contenido = '\uFEFF' + filas
        .map(fila => fila.map(valor => `"${String(valor).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
      mime = 'text/csv;charset=utf-8';
    }

    const url = URL.createObjectURL(new Blob([contenido], { type: mime }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${tipo.toUpperCase()} de ${currentYear} descargado`);
  }

  function showToast(msg) {
    const toast = document.getElementById('toast-notification');
    document.getElementById('toast-message').textContent = msg;
    toast.classList.remove('translate-y-20', 'opacity-0');
    setTimeout(() => toast.classList.add('translate-y-20', 'opacity-0'), 2500);
  }

  function setYear(nuevoAnio) {
    const anioSolicitado = limitarAnio(nuevoAnio);
    if (currentData && anioSolicitado !== currentYear) sonarAnio();
    currentYear = anioSolicitado;
    guardarPreferencia('calendarioLiturgico.anio', currentYear);
    currentData = generar(currentYear);

    if (hayGSAP && !sinMovimiento) {
      const ahora = performance.now();
      if (ahora - ultimaAnimacionAnio > 400) {
        ultimaAnimacionAnio = ahora;
        gsap.fromTo(wheelSpin.node(),
          {
            rotation: -6, opacity: 0.5,
            svgOrigin: `${wheelCenter} ${wheelCenter}`
          },
          {
            rotation: 0, opacity: 1, duration: 0.75,
            ease: 'power3.out', svgOrigin: `${wheelCenter} ${wheelCenter}`,
            overwrite: true
          });
        gsap.from(centerYearText.node(), {
          y: -14, opacity: 0, duration: 0.5, ease: 'back.out(1.8)', overwrite: true
        });
        gsap.from(centerEasterDateText.node(), {
          y: 10, opacity: 0, duration: 0.5, ease: 'power2.out', overwrite: true
        });
      }
    }

    document.getElementById('input-year').value = currentYear;
    document.getElementById('table-year-label').textContent = currentYear;
    document.querySelectorAll('.tab-year-span').forEach(el => el.textContent = currentYear);

    document.querySelectorAll('.quick-year-btn').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.year) === currentYear);
    });

    updateKPIs(currentData);
    renderSynodicStrip(currentData);
    renderWheel(currentData);
    renderMetonicChart(currentYear);
    renderMilestonesList(currentData);
    renderAlgorithmSteps(currentData);
    updateJSONInspector(currentData);

    if (diaSeleccionadoMensual && !diaSeleccionadoMensual.startsWith(`${currentYear}-`)) {
      diaSeleccionadoMensual = null;
    }
    renderCalendarioMensual(currentData);

    // El calendario dominical sigue el ciclo del año seleccionado al cambiar
    // de año; dentro de un mismo año, las pestañas permiten comparar ciclos.
    cicloDominicalVista = cicloDelAnioLiturgico(currentYear);
    ultimoCicloConcreto = cicloDominicalVista;
    renderCalendarioDominical();

    actualizarBotonAnioActual();

    const hito = currentData.hitos.find(h => h.id === selectedItemId);
    const tiempo = currentData.tiempos_liturgicos.find(t => t.id === selectedItemId);
    if (hito) {
      updateDetailPanelFromMilestone(hito._raw);
    } else if (tiempo) {
      updateDetailPanelFromSeason(tiempo._raw);
    } else {
      selectedItemId = 'pascua';
      updateDetailPanelFromMilestone(currentData.hitos.find(h => h.id === 'pascua')._raw);
    }
    highlightSelectedInWheel();
  }

  /* ---------------------------------------------------------------------- */
  /* 6. Eventos e inicialización                                            */
  /* ---------------------------------------------------------------------- */
  // Las muestras de la leyenda deben coincidir con los colores reales de la rueda.
  function sincronizarLeyendaRueda() {
    const pares = [
      ['.bg-liturgical-green', COLORES_RUEDA['ordinario-1']],
      ['.bg-liturgical-gold', COLORES_RUEDA['tiempo-pascual']],
      ['.bg-liturgical-purple', COLORES_RUEDA['cuaresma']],
      ['.bg-liturgical-red', COLORES_RUEDA['semana-santa']]
    ];
    pares.forEach(([selector, color]) => {
      document.querySelectorAll(selector).forEach(el => {
        el.style.backgroundColor = color;
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    // El indicador de foco solo aparece al navegar con teclado, nunca al hacer clic.
    window.addEventListener('keydown', e => {
      if (e.key === 'Tab') document.body.classList.add('teclado');
    });
    window.addEventListener('mousedown', () => document.body.classList.remove('teclado'));

    document.getElementById('input-year').addEventListener('change', e => setYear(e.target.value));
    document.getElementById('btn-prev-year').addEventListener('click', () => setYear(currentYear - 1));
    document.getElementById('btn-next-year').addEventListener('click', () => setYear(currentYear + 1));

    document.querySelectorAll('.quick-year-btn').forEach(btn => {
      btn.addEventListener('click', () => setYear(btn.dataset.year));
    });

    const btnAnioActual = document.getElementById('btn-anio-actual');
    if (btnAnioActual) btnAnioActual.addEventListener('click', irAlMesActual);

    const btnMesAnterior = document.getElementById('btn-mes-anterior');
    if (btnMesAnterior) btnMesAnterior.addEventListener('click', () => cambiarMes(-1));

    const btnMesSiguiente = document.getElementById('btn-mes-siguiente');
    if (btnMesSiguiente) btnMesSiguiente.addEventListener('click', () => cambiarMes(1));

    const btnMesHoy = document.getElementById('btn-mes-hoy');
    if (btnMesHoy) btnMesHoy.addEventListener('click', irAlMesActual);

    const tabsDominicales = document.getElementById('dominical-tabs');
    if (tabsDominicales) {
      tabsDominicales.querySelectorAll('.dominical-tab').forEach(btn => {
        btn.addEventListener('click', () => seleccionarCicloDominical(btn.dataset.ciclo));
      });

      tabsDominicales.addEventListener('keydown', event => {
        const tabs = Array.from(tabsDominicales.querySelectorAll('.dominical-tab'));
        const indice = tabs.indexOf(document.activeElement);
        if (indice < 0) return;

        let destino = null;
        if (event.key === 'ArrowRight') destino = (indice + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') destino = (indice - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') destino = 0;
        else if (event.key === 'End') destino = tabs.length - 1;
        if (destino === null) return;

        event.preventDefault();
        tabs[destino].focus();
        seleccionarCicloDominical(tabs[destino].dataset.ciclo);
      });
    }

    document.querySelectorAll('.didactic-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('.didactic-tab').forEach(b => {
          b.classList.remove('active', 'bg-white', 'text-deep-900', 'font-bold', 'border-t', 'border-x', 'border-slate-200', '-mb-px');
          b.classList.add('text-slate-600', 'font-medium');
        });
        tabBtn.classList.add('active', 'bg-white', 'text-deep-900', 'font-bold', 'border-t', 'border-x', 'border-slate-200', '-mb-px');
        tabBtn.classList.remove('text-slate-600', 'font-medium');

        const destino = tabBtn.dataset.tab;
        document.querySelectorAll('.tab-panel').forEach(panel => {
          panel.classList.toggle('hidden', panel.id !== destino);
        });
      });
    });

    document.getElementById('btn-copy-json').addEventListener('click', () => {
      const texto = document.getElementById('json-output').textContent;
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        showToast(`JSON litúrgico de ${currentYear} copiado al portapapeles`);
      } catch (e) {
        showToast('No se pudo copiar automáticamente el JSON');
      }
      document.body.removeChild(area);
    });

    document.getElementById('btn-download-json').addEventListener('click', () => descargar('json'));
    document.getElementById('btn-download-csv').addEventListener('click', () => descargar('csv'));

    const btnSonido = document.getElementById('btn-sonido');
    if (btnSonido) {
      btnSonido.addEventListener('click', () => {
        sonidoActivo = !sonidoActivo;
        guardarPreferencia('calendarioLiturgico.sonido', sonidoActivo ? '1' : '0');
        actualizarBotonSonido();
        if (sonidoActivo) sonarSeleccion({ moonPhase: 'full' });
      });
    }
    actualizarBotonSonido();
    sincronizarLeyendaRueda();

    setYear(currentYear);

    if (hayGSAP && !sinMovimiento) {
      gsap.from('#wheel-chart-container svg', {
        opacity: 0, scale: 0.94, duration: 0.9,
        ease: 'power3.out', transformOrigin: '50% 50%'
      });
      gsap.from('.season-arc', {
        opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out', delay: 0.1
      });
      gsap.from('.milestone-node', {
        opacity: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out', delay: 0.15
      });
      gsap.from('#metonic-chart-container svg', {
        opacity: 0, y: 12, duration: 0.7, ease: 'power2.out', delay: 0.25
      });
    }
  });
})();
