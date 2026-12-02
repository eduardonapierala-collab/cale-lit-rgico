/**
 * Motor de cómputo litúrgico (cómputo gregoriano).
 *
 * Es código puro: no toca el DOM ni usa D3, así que puede probarse por separado
 * en test.html. Se expone como window.Calendario para funcionar con file://.
 */
(function (global) {
  'use strict';

  const MESES_ES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const MESES_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const WEEKDAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  // Posiciones del ciclo metónico de 19 años con mes intercalar.
  const POSICIONES_EMBOLISMICAS = new Set([3, 6, 8, 11, 14, 17, 19]);

  function esBisiesto(year) {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  }

  function sumarDias(date, days) {
    const resultado = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    resultado.setDate(resultado.getDate() + days);
    return resultado;
  }

  function formatearFechaES(date, incluirAnio = false) {
    const d = date.getDate();
    const m = MESES_ES[date.getMonth()].toLowerCase();
    return incluirAnio ? `${d} de ${m} de ${date.getFullYear()}` : `${d} de ${m}`;
  }

  function formatearFechaCompletaES(date) {
    return `${WEEKDAYS_ES[date.getDay()]}, ${date.getDate()} de ${MESES_ES[date.getMonth()].toLowerCase()} de ${date.getFullYear()}`;
  }

  function aISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Día del año (1..366). Se calcula en UTC para que el cambio de horario de
   * verano no reste ni sume un día a los ángulos de la rueda en marzo.
   */
  function diaDelAnio(date) {
    const y = date.getFullYear();
    const inicio = Date.UTC(y, 0, 1);
    const actual = Date.UTC(y, date.getMonth(), date.getDate());
    return Math.round((actual - inicio) / 86400000) + 1;
  }

  /**
   * Algoritmo de Meeus / Jones / Butcher para la Pascua gregoriana.
   * Devuelve también los parámetros intermedios para explicar el cálculo.
   */
  function calcularPascua(year) {
    const a = year % 19;
    const goldenNumber = a + 1;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;

    const easterDate = new Date(year, month - 1, day);

    // Luna llena eclesiástica: 21 de marzo + h, con ajuste excepcional.
    let paschalOffset = h;
    if (h === 29 || (h === 28 && a > 10)) paschalOffset = h - 1;
    const paschalFullMoon = sumarDias(new Date(year, 2, 21), paschalOffset);
    const paschalNewMoon = sumarDias(paschalFullMoon, -13);
    const paschalFirstQuarter = sumarDias(paschalNewMoon, 7);
    const paschalLastQuarter = sumarDias(paschalFullMoon, 7);

    const epactRaw = (11 * a + 8 - b + d + Math.floor((8 * b + 13) / 25)) % 30;
    const epact = epactRaw < 0 ? epactRaw + 30 : epactRaw;

    return {
      year, a, goldenNumber, b, c, d, e, f, g, h, i, k, l, m,
      epact,
      isEmbolismic: POSICIONES_EMBOLISMICAS.has(goldenNumber),
      paschalNewMoon,
      paschalFirstQuarter,
      paschalFullMoon,
      paschalLastQuarter,
      easterDate
    };
  }

  /**
   * Primer domingo de Adviento: domingo más cercano al 30 de noviembre
   * (entre el 27 de noviembre y el 3 de diciembre).
   */
  function primerDomingoAdviento(year) {
    const nov30 = new Date(year, 10, 30);
    const dow = nov30.getDay();
    const diff = dow <= 3 ? -dow : 7 - dow;
    return sumarDias(nov30, diff);
  }

  /** Genera el objeto completo del año litúrgico. */
  function generar(year) {
    const easterInfo = calcularPascua(year);
    const easter = easterInfo.easterDate;
    const totalDays = esBisiesto(year) ? 366 : 365;

    const jan1 = new Date(year, 0, 1);
    const dec31 = new Date(year, 11, 31);
    const epiphany = new Date(year, 0, 6);
    const dowEpiphany = epiphany.getDay();
    const baptismDays = dowEpiphany === 0 ? 7 : 7 - dowEpiphany;
    const baptismOfLord = sumarDias(epiphany, baptismDays);

    const ashWednesday = sumarDias(easter, -46);
    const palmSunday = sumarDias(easter, -7);
    const holyThursday = sumarDias(easter, -3);
    const ascensionThursday = sumarDias(easter, 39);
    const pentecost = sumarDias(easter, 49);
    const trinitySunday = sumarDias(easter, 56);
    const corpusChristi = sumarDias(easter, 60);

    const adventStart = primerDomingoAdviento(year);
    const christmas = new Date(year, 11, 25);

    const seasons = [
      {
        id: 'navidad-inicio',
        nombre: 'Tiempo de Navidad (Cont.)',
        color: '#F59E0B',
        colorNombre: 'Blanco / Dorado',
        moonPhase: 'sun',
        startDate: jan1,
        endDate: baptismOfLord,
        descripcion: 'Prolongación de las fiestas navideñas desde Solemnidad de Santa María Madre de Dios (1 ene) y Epifanía (6 ene) hasta la Fiesta del Bautismo del Señor.',
        astro: 'Ciclo solar fijo tras el solsticio de invierno',
        pesach: 'Celebración de la manifestación mesiánica'
      },
      {
        id: 'ordinario-1',
        nombre: 'Tiempo Ordinario I',
        color: '#15803D',
        colorNombre: 'Verde',
        moonPhase: 'waxing',
        startDate: sumarDias(baptismOfLord, 1),
        endDate: sumarDias(ashWednesday, -1),
        descripcion: 'Primera etapa del Tiempo Ordinario. Su duración se acorta cuando la Pascua es temprana y se alarga cuando la Pascua cae en abril.',
        astro: 'Puente variable entre ciclo solar navideño y ciclo lunar pascual',
        pesach: 'Prepara el camino hacia la subida a Jerusalén'
      },
      {
        id: 'cuaresma',
        nombre: 'Cuaresma',
        color: '#7E22CE',
        colorNombre: 'Morado',
        moonPhase: 'waning',
        startDate: ashWednesday,
        endDate: sumarDias(holyThursday, -1),
        descripcion: '40 días de preparación penitencial que comienzan el Miércoles de Ceniza (46 días antes de Pascua, descontando los 6 domingos).',
        astro: 'Anclado a −46 días del domingo posterior a la luna llena vernal',
        pesach: 'Evoca los 40 años del Éxodo de Israel en el desierto'
      },
      {
        id: 'semana-santa',
        nombre: 'Semana Santa y Triduo Pascual',
        color: '#DC2626',
        colorNombre: 'Rojo / Blanco',
        moonPhase: 'full',
        startDate: palmSunday,
        endDate: sumarDias(easter, -1),
        descripcion: 'Comienza con el Domingo de Ramos y culmina en el Triduo Pascual (Jueves Santo, Viernes Santo y Vigilia Pascual).',
        astro: 'Semana de la primera luna llena de primavera (14 de Nisán)',
        pesach: 'Coincide directamente con la inmolación del cordero pascual en Pésaj'
      },
      {
        id: 'tiempo-pascual',
        nombre: 'Tiempo Pascual',
        color: '#F59E0B',
        colorNombre: 'Blanco / Dorado',
        moonPhase: 'full',
        startDate: easter,
        endDate: pentecost,
        descripcion: 'Cincuentena pascual (50 días / 7 semanas) desde el Domingo de Resurrección hasta Pentecostés, pasando por la Ascensión del Señor.',
        astro: '50 días exactos desde el domingo pascual (+49 días)',
        pesach: 'Paralelo a la Cuenta del Ómer (50 días entre Pésaj y Shavuot)'
      },
      {
        id: 'ordinario-2',
        nombre: 'Tiempo Ordinario II',
        color: '#15803D',
        colorNombre: 'Verde',
        moonPhase: 'waxing',
        startDate: sumarDias(pentecost, 1),
        endDate: sumarDias(adventStart, -1),
        descripcion: 'Segunda etapa del Tiempo Ordinario tras Pentecostés; incluye la Santísima Trinidad, Corpus Christi y culmina con Cristo Rey.',
        astro: 'Se extiende hasta el domingo más cercano al 30 de noviembre',
        pesach: 'Desarrollo de la Iglesia en el tiempo histórico'
      },
      {
        id: 'adviento',
        nombre: 'Adviento',
        color: '#7E22CE',
        colorNombre: 'Morado',
        moonPhase: 'new',
        startDate: adventStart,
        endDate: sumarDias(christmas, -1),
        descripcion: 'Inicio del nuevo Año Litúrgico. Comprende 4 domingos de espera antes de la Navidad.',
        astro: 'Domingo más cercano a San Andrés (30 nov), ciclo solar',
        pesach: 'Espera mesiánica del cumplimiento de las promesas'
      },
      {
        id: 'navidad-fin',
        nombre: 'Tiempo de Navidad',
        color: '#F59E0B',
        colorNombre: 'Blanco / Dorado',
        moonPhase: 'sun',
        startDate: christmas,
        endDate: dec31,
        descripcion: 'Celebración del Nacimiento de Jesucristo (25 de diciembre) anclada al calendario solar juliano/gregoriano.',
        astro: 'Fecha solar fija: 25 de diciembre',
        pesach: 'Encarnación del Verbo'
      }
    ];

    seasons.forEach(s => {
      const inicio = diaDelAnio(s.startDate);
      const fin = diaDelAnio(s.endDate);
      s.dias = Math.max(1, fin - inicio + 1);
      s.startRatio = (inicio - 1) / totalDays;
      s.endRatio = fin / totalDays;
    });

    const milestones = [
      {
        id: 'epifania', nombre: 'Epifanía del Señor', fecha: epiphany,
        desplazamiento: 'Fija (6 Ene)', color: '#F59E0B', colorNombre: 'Blanco / Dorado',
        moonPhase: 'sun',
        descripcion: 'Manifestación de Jesús a las naciones. Cierra el núcleo central de las fiestas navideñas.',
        astro: 'Ciclo solar fijo (6 de enero)', pesach: 'Luz para todas las naciones'
      },
      {
        id: 'ceniza', nombre: 'Miércoles de Ceniza', fecha: ashWednesday,
        desplazamiento: 'Pascua −46 días', color: '#7E22CE', colorNombre: 'Morado',
        moonPhase: 'waning',
        descripcion: 'Inicio de la Cuaresma. Marca exactamente 46 días calendario (40 días de ayuno + 6 domingos) antes de Pascua.',
        astro: 'Determinado retrospectivamente desde la luna llena pascual',
        pesach: 'Inicio de los 40 días de purificación'
      },
      {
        id: 'luna-nueva-pascual', nombre: 'Luna Nueva Pascual (1 Nisán)', fecha: easterInfo.paschalNewMoon,
        desplazamiento: 'Luna Llena −13d', color: '#64748B', colorNombre: 'Novilunio Eclesiástico',
        moonPhase: 'new', isLunarOrbit: true,
        descripcion: 'Inicio del mes lunar pascual (1 de Nisán en el cómputo tradicional) que desembocará en la luna llena posterior al 21 de marzo.',
        astro: 'Conjunción lunar previa al equinoccio o inicio de lunación',
        pesach: 'Marca el comienzo del mes bíblico de Nisán (Éxodo 12, 2)'
      },
      {
        id: 'ramos', nombre: 'Domingo de Ramos', fecha: palmSunday,
        desplazamiento: 'Pascua −7 días', color: '#DC2626', colorNombre: 'Rojo',
        moonPhase: 'waxing',
        descripcion: 'Entrada triunfal en Jerusalén y apertura de la Semana Santa.',
        astro: 'Domingo anterior al Domingo de Pascua',
        pesach: '10 de Nisán tradicional: día en que se apartaba el cordero pascual'
      },
      {
        id: 'luna-pascual', nombre: 'Luna Llena Pascual (14 Nisán)', fecha: easterInfo.paschalFullMoon,
        desplazamiento: `21 Mar +${Math.round((easterInfo.paschalFullMoon - new Date(year, 2, 21)) / 86400000)} días`,
        color: '#F59E0B', colorNombre: 'Plenilunio Pascual',
        moonPhase: 'full', isLunarOrbit: true,
        descripcion: 'Primera luna llena eclesiástica en o después del 21 de marzo. Determina el domingo siguiente como Pascua.',
        astro: `Epacta ${easterInfo.epact} · Nº Áureo ${easterInfo.goldenNumber}`,
        pesach: 'Corresponde al 14 de Nisán en el cómputo lunar original'
      },
      {
        id: 'pascua', nombre: 'Domingo de Pascua', fecha: easter,
        desplazamiento: 'Pascua +0 días', color: '#F59E0B', colorNombre: 'Blanco / Dorado',
        moonPhase: 'full',
        descripcion: 'Solemnidad de las solemnidades. Primer domingo después de la luna llena pascual posterior al equinoccio vernal.',
        astro: '1.er domingo tras la Luna Llena Pascual (22 mar – 25 abr)',
        pesach: 'Domingo siguiente al Pésaj bíblico (Concilio de Nicea, 325 d.C.)'
      },
      {
        id: 'ascension', nombre: 'Ascensión del Señor', fecha: ascensionThursday,
        desplazamiento: 'Pascua +39 días', color: '#F59E0B', colorNombre: 'Blanco / Dorado',
        moonPhase: 'waxing',
        descripcion: 'Celebrada a los 40 días de la Resurrección (jueves de la 6.ª semana de Pascua, o trasladada al domingo +42d).',
        astro: '40 días contando inclusivamente desde Pascua',
        pesach: 'Culminación de las apariciones pascuales'
      },
      {
        id: 'pentecostes', nombre: 'Domingo de Pentecostés', fecha: pentecost,
        desplazamiento: 'Pascua +49 días', color: '#DC2626', colorNombre: 'Rojo',
        moonPhase: 'full',
        descripcion: 'Venida del Espíritu Santo a los 50 días de Pascua. Concluye el Tiempo Pascual.',
        astro: '7 semanas completas (+49 días) después de Pascua',
        pesach: 'Coincide históricamente con Shavuot (Fiesta de las Semanas, 50 días tras Pésaj)'
      },
      {
        id: 'trinidad', nombre: 'Santísima Trinidad', fecha: trinitySunday,
        desplazamiento: 'Pascua +56 días', color: '#F59E0B', colorNombre: 'Blanco / Dorado',
        moonPhase: 'sun',
        descripcion: 'Domingo siguiente a Pentecostés dedicado al misterio de Dios Uno y Trino.',
        astro: '8 semanas (+56 días) después de Pascua',
        pesach: 'Plenitud de la revelación trinitaria'
      },
      {
        id: 'corpus', nombre: 'Corpus Christi', fecha: corpusChristi,
        desplazamiento: 'Pascua +60 días', color: '#F59E0B', colorNombre: 'Blanco / Dorado',
        moonPhase: 'sun',
        descripcion: 'Solemnidad del Santísimo Cuerpo y Sangre de Cristo, jueves posterior a la Santísima Trinidad.',
        astro: 'Pascua +60 días (o domingo +63 días)',
        pesach: 'Memorial eucarístico de la Última Cena pascual'
      },
      {
        id: 'adviento-hito', nombre: '1.er Domingo de Adviento', fecha: adventStart,
        desplazamiento: 'Móvil Solar (Nov/Dic)', color: '#7E22CE', colorNombre: 'Morado',
        moonPhase: 'new',
        descripcion: 'Primer día del nuevo Año Litúrgico católico; 4 domingos antes de Navidad.',
        astro: 'Domingo más cercano al 30 de noviembre',
        pesach: 'Inicio del ciclo anual de lectura bíblica'
      },
      {
        id: 'navidad-hito', nombre: 'Natividad del Señor', fecha: christmas,
        desplazamiento: 'Fija (25 Dic)', color: '#F59E0B', colorNombre: 'Blanco / Dorado',
        moonPhase: 'sun',
        descripcion: 'Celebración del nacimiento de Jesús, anclada al calendario solar.',
        astro: 'Fecha solar fija: 25 de diciembre',
        pesach: 'Ancla fija del calendario civil y litúrgico'
      }
    ];

    milestones.forEach(m => {
      m.ratio = (diaDelAnio(m.fecha) - 0.5) / totalDays;
      m.fechaISO = aISO(m.fecha);
      m.fechaTexto = formatearFechaCompletaES(m.fecha);
    });

    const ordinaryTotalDays = seasons.find(s => s.id === 'ordinario-1').dias
      + seasons.find(s => s.id === 'ordinario-2').dias;

    return {
      anio: year,
      bisiesto: esBisiesto(year),
      dias_totales: totalDays,
      computo_lunisolar: {
        ciclo_metonico_anio: easterInfo.goldenNumber,
        es_anio_embolismico_13_meses: easterInfo.isEmbolismic,
        epacta_gregoriana: easterInfo.epact,
        equinoccio_convencional: `${year}-03-21`,
        luna_nueva_pascual_1_nisan: aISO(easterInfo.paschalNewMoon),
        luna_llena_pascual_14_nisan: aISO(easterInfo.paschalFullMoon),
        domingo_pascua: aISO(easter),
        parametros_meeus: {
          a: easterInfo.a, b: easterInfo.b, c: easterInfo.c, d: easterInfo.d,
          e: easterInfo.e, f: easterInfo.f, g: easterInfo.g, h: easterInfo.h,
          i: easterInfo.i, k: easterInfo.k, l: easterInfo.l, m: easterInfo.m
        }
      },
      resumen: {
        semanas_tiempo_ordinario: Math.round(ordinaryTotalDays / 7),
        inicio_adviento: aISO(adventStart)
      },
      tiempos_liturgicos: seasons.map(s => ({
        id: s.id,
        nombre: s.nombre,
        color_hex: s.color,
        color_liturgico: s.colorNombre,
        inicio: aISO(s.startDate),
        fin: aISO(s.endDate),
        duracion_dias: s.dias,
        _raw: s
      })),
      hitos: milestones.map(m => ({
        id: m.id,
        nombre: m.nombre,
        fecha: m.fechaISO,
        desplazamiento: m.desplazamiento,
        fase_lunar: m.moonPhase,
        color_hex: m.color,
        _raw: m
      })),
      _easterInfo: easterInfo
    };
  }

  /**
   * Utilidades del calendario mensual. Se mantienen aquí, sin DOM, para poder
   * probarlas en test.html junto con el resto del motor.
   */
  function diasDelMes(anio, mes) {
    return new Date(anio, mes + 1, 0).getDate();
  }

  // Desplazamiento de la primera celda si la semana empieza en lunes.
  function offsetLunesMes(anio, mes) {
    return (new Date(anio, mes, 1).getDay() + 6) % 7;
  }

  function temporadaEnFecha(datos, iso) {
    return datos.tiempos_liturgicos.find(t => iso >= t.inicio && iso <= t.fin) || null;
  }

  function hitosEnFecha(datos, iso) {
    return datos.hitos.filter(h => h.fecha === iso);
  }

  global.Calendario = {
    MESES_ES, MESES_SHORT, WEEKDAYS_ES,
    esBisiesto, sumarDias, formatearFechaES, formatearFechaCompletaES,
    aISO, diaDelAnio, calcularPascua, primerDomingoAdviento, generar,
    diasDelMes, offsetLunesMes, temporadaEnFecha, hitosEnFecha
  };
})(window);
