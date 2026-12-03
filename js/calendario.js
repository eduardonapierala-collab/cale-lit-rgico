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

  /* ---------------------------------------------------------------------- */
  /* 5. Santoral y lecturas del día                                         */
  /* ---------------------------------------------------------------------- */
  const RANGOS = {
    S: 'Solemnidad', F: 'Fiesta', M: 'Memoria', m: 'Memoria opcional',
    c: 'Conmemoración', D: 'Domingo', f: 'Feria', A: 'Día penitencial'
  };
  const RANGO_VALOR = { S: 6, F: 5, M: 4, m: 3, c: 2, D: 1, f: 0, A: 5 };

  // Fiestas del Señor que, en domingo del Tiempo Ordinario, prevalecen.
  const FESTIVIDADES_SENOR = new Set([
    'la-presentacion-del-senor',
    'la-transfiguracion-del-senor',
    'la-exaltacion-de-la-santa-cruz',
    'la-dedicacion-de-la-basilica-de-letran'
  ]);

  function fechaDesdeISO(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function mesDia(iso) {
    return iso.slice(5);
  }

  function datosPascua(year) {
    const easter = calcularPascua(year).easterDate;
    return {
      easter,
      ceniza: sumarDias(easter, -46),
      ramos: sumarDias(easter, -7),
      jueves: sumarDias(easter, -3),
      viernes: sumarDias(easter, -2),
      sabado: sumarDias(easter, -1),
      misericordia: sumarDias(easter, 7),
      ascension: sumarDias(easter, 39),
      pentecostes: sumarDias(easter, 49),
      trinidad: sumarDias(easter, 56),
      corpus: sumarDias(easter, 60),
      sagradoCorazon: sumarDias(easter, 68),
      inmaculadoCorazon: sumarDias(easter, 69),
      madreIglesia: sumarDias(easter, 50)
    };
  }

  function fechaBautismo(year) {
    const epifania = new Date(year, 0, 6);
    const dow = epifania.getDay();
    return sumarDias(epifania, dow === 0 ? 7 : 7 - dow);
  }

  function anioLiturgicoEnFecha(iso) {
    const fecha = fechaDesdeISO(iso);
    const adviento = primerDomingoAdviento(fecha.getFullYear());
    return aISO(fecha) >= aISO(adviento)
      ? fecha.getFullYear() + 1
      : fecha.getFullYear();
  }

  function cicloDominicalEnFecha(iso) {
    const resto = anioLiturgicoEnFecha(iso) % 3;
    return resto === 1 ? 'A' : resto === 2 ? 'B' : 'C';
  }

  function cicloFerialEnFecha(iso) {
    return anioLiturgicoEnFecha(iso) % 2 === 0 ? 'II' : 'I';
  }

  function numeroRomano(n) {
    const tablas = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'],
      [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'],
      [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    let resto = Math.max(0, Math.floor(n));
    let salida = '';
    for (const [valor, letra] of tablas) {
      while (resto >= valor) { salida += letra; resto -= valor; }
    }
    return salida || '0';
  }

  function claveDiaFerial(fecha) {
    return fecha.getDay() === 0 ? 7 : fecha.getDay() + 1;
  }

  function semanaAdvientoEnFecha(iso) {
    const fecha = fechaDesdeISO(iso);
    const inicio = primerDomingoAdviento(fecha.getFullYear());
    return Math.floor((fecha - inicio) / 604800000) + 1;
  }

  function semanaCuaresmaEnFecha(iso, p) {
    return Math.floor((fechaDesdeISO(iso) - sumarDias(p.ceniza, 4)) / 604800000) + 1;
  }

  function semanaPascuaEnFecha(iso, p) {
    return Math.floor((fechaDesdeISO(iso) - p.easter) / 604800000) + 1;
  }

  /**
   * Número de semana del Tiempo Ordinario (1..34). Para los domingos se usa
   * la semana del lunes siguiente: el domingo que cierra la semana N es el
   * «N+1 Domingo del Tiempo Ordinario».
   */
  function numeroSemanaOrdinario(iso, year) {
    const fecha = fechaDesdeISO(iso);
    const p = datosPascua(year);
    const bautismo = fechaBautismo(year);
    const lunesBautismo = sumarDias(bautismo, 1);
    const adviento = primerDomingoAdviento(year);
    const lunesAdviento = sumarDias(adviento, -6);
    const lunesRef = fecha.getDay() === 0
      ? sumarDias(fecha, 1)
      : sumarDias(fecha, -((fecha.getDay() + 6) % 7));

    if (fecha < p.ceniza) {
      return Math.floor((lunesRef - lunesBautismo) / 604800000) + 1;
    }
    const dif = Math.floor((lunesAdviento - lunesRef) / 604800000);
    return 34 - dif;
  }

  function trasladosFijos(year, p) {
    const traslados = [];
    const inmaculada = new Date(year, 11, 8);
    if (inmaculada.getDay() === 0) {
      traslados.push({ desde: '12-08', hasta: '12-09', slug: 'inmaculada-concepcion' });
    }

    const sanJose = new Date(year, 2, 19);
    const finOctavaPascua = sumarDias(p.easter, 7);
    let destinoJose = null;
    if (sanJose.getDay() === 0) {
      destinoJose = '03-20';
    } else if (sanJose >= p.ramos && sanJose <= finOctavaPascua) {
      destinoJose = aISO(sumarDias(p.ramos, -1)).slice(5);
    }
    if (destinoJose && destinoJose !== '03-19') {
      traslados.push({ desde: '03-19', hasta: destinoJose, slug: 'san-jose' });
    }

    const anunciacion = new Date(year, 2, 25);
    let destinoAnunciacion = null;
    if (anunciacion >= p.ramos && anunciacion <= finOctavaPascua) {
      destinoAnunciacion = aISO(sumarDias(p.easter, 8)).slice(5);
    } else if (anunciacion.getDay() === 0) {
      destinoAnunciacion = '03-26';
    }
    if (destinoAnunciacion && destinoAnunciacion !== '03-25') {
      traslados.push({ desde: '03-25', hasta: destinoAnunciacion, slug: 'anunciacion' });
    }
    return traslados;
  }

  function fijoDelDia(iso, year, datosDiarios, p) {
    const md = mesDia(iso);
    const base = (datosDiarios.santoralFijo[md] || []).map(a => ({
      nombre: a[0], rango: a[1], slug: a[2]
    }));
    const traslados = trasladosFijos(year, p);
    const fuera = new Set(traslados.filter(t => t.desde === md).map(t => t.slug));
    const entradas = base.filter(e => !fuera.has(e.slug));

    for (const t of traslados.filter(t => t.hasta === md)) {
      const original = (datosDiarios.santoralFijo[t.desde] || []).find(a => a[2] === t.slug);
      if (original) {
        entradas.push({ nombre: original[0], rango: original[1], slug: original[2], trasladada: true });
      }
    }

    const vistos = new Set();
    return entradas.filter(e => {
      const clave = e.slug || e.nombre;
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
  }

  function claveMovible(iso, year, p) {
    if (iso === aISO(p.ceniza)) return 'ash-wednesday';
    if (iso === aISO(p.ramos)) return 'palm-sunday';
    if (iso === aISO(p.jueves)) return 'holy-thursday';
    if (iso === aISO(p.viernes)) return 'good-friday';
    if (iso === aISO(p.sabado)) return 'holy-saturday';
    if (iso === aISO(p.easter)) return 'easter-sunday';
    if (iso === aISO(p.misericordia)) return 'divine-mercy';
    if (iso === aISO(p.ascension)) return 'ascension';
    if (iso === aISO(p.pentecostes)) return 'pentecost';
    if (iso === aISO(p.trinidad)) return 'trinity';
    if (iso === aISO(p.corpus)) return 'corpus-christi';
    if (iso === aISO(p.sagradoCorazon)) return 'sacred-heart';
    if (iso === aISO(p.inmaculadoCorazon)) return 'immaculate-heart';
    if (iso === aISO(p.madreIglesia)) return 'mary-mother-church';

    const adviento = primerDomingoAdviento(year);
    if (iso === aISO(sumarDias(adviento, -7))) return 'christ-king';

    // Sagrada Familia: domingo dentro de la octava de Navidad; si no lo hay,
    // el 30 de diciembre (cuando la Navidad cae en domingo).
    let sagradaFamilia = null;
    for (let d = 26; d <= 31; d++) {
      const f = new Date(year, 11, d);
      if (f.getDay() === 0) { sagradaFamilia = f; break; }
    }
    if (!sagradaFamilia) sagradaFamilia = new Date(year, 11, 30);
    if (iso === aISO(sagradaFamilia)) return 'holy-family';

    if (iso === aISO(fechaBautismo(year))) return 'baptism';
    return null;
  }

  function tituloDomingo(iso, datosAnio, p) {
    const fecha = fechaDesdeISO(iso);
    const temporada = temporadaEnFecha(datosAnio, iso);
    const sid = temporada ? temporada.id : null;
    if (sid === 'adviento') {
      return `${numeroRomano(semanaAdvientoEnFecha(iso))} Domingo de Adviento`;
    }
    if (sid === 'cuaresma' || sid === 'semana-santa') {
      const semana = semanaCuaresmaEnFecha(iso, p);
      return semana >= 6
        ? 'Domingo de Ramos de la Pasión del Señor'
        : `${numeroRomano(semana)} Domingo de Cuaresma`;
    }
    if (sid === 'tiempo-pascual') {
      const semana = semanaPascuaEnFecha(iso, p);
      return semana === 1
        ? 'Domingo de Pascua de la Resurrección del Señor'
        : `${numeroRomano(semana)} Domingo de Pascua`;
    }
    if (sid === 'ordinario-1' || sid === 'ordinario-2') {
      return `${numeroRomano(numeroSemanaOrdinario(iso, fecha.getFullYear()))} Domingo del Tiempo Ordinario`;
    }
    const md = mesDia(iso);
    if (md >= '01-02' && md <= '01-05') return 'II Domingo de Navidad';
    return 'Domingo de Navidad';
  }

  function tituloFerial(iso, datosAnio, p) {
    const fecha = fechaDesdeISO(iso);
    const temporada = temporadaEnFecha(datosAnio, iso);
    const sid = temporada ? temporada.id : null;
    if (sid === 'adviento') {
      return mesDia(iso) >= '12-17'
        ? `Feria de Adviento (${fecha.getDate()} de diciembre)`
        : 'Feria de Adviento';
    }
    if (sid === 'cuaresma') return 'Feria de Cuaresma';
    if (sid === 'semana-santa') {
      const indice = Math.round((fecha - p.ramos) / 86400000) - 1;
      return ['Lunes Santo', 'Martes Santo', 'Miércoles Santo'][indice] || 'Feria de Semana Santa';
    }
    if (sid === 'tiempo-pascual') {
      return `${numeroRomano(semanaPascuaEnFecha(iso, p))} Semana de Pascua`;
    }
    if (sid === 'ordinario-1' || sid === 'ordinario-2') {
      return `${numeroRomano(numeroSemanaOrdinario(iso, fecha.getFullYear()))} Semana del Tiempo Ordinario`;
    }
    return 'Feria de Navidad';
  }

  function claveLecturaDomingo(iso, datosAnio, p) {
    const temporada = temporadaEnFecha(datosAnio, iso);
    const sid = temporada ? temporada.id : null;
    const ciclo = cicloDominicalEnFecha(iso).toLowerCase();
    if (sid === 'adviento') return `advent.week${semanaAdvientoEnFecha(iso)}.1.${ciclo}`;
    if (sid === 'cuaresma' || sid === 'semana-santa') {
      const semana = semanaCuaresmaEnFecha(iso, p);
      return semana >= 6 ? null : `lent.week${semana}.1.${ciclo}`;
    }
    if (sid === 'tiempo-pascual') return `easter.week${semanaPascuaEnFecha(iso, p)}.1.${ciclo}`;
    if (sid === 'ordinario-1' || sid === 'ordinario-2') {
      return `ordinary.week${numeroSemanaOrdinario(iso, fechaDesdeISO(iso).getFullYear())}.1.${ciclo}`;
    }
    return null;
  }

  function lecturasFerialesDia(iso, datosAnio, datosDiarios, p) {
    const fecha = fechaDesdeISO(iso);
    const temporada = temporadaEnFecha(datosAnio, iso);
    const sid = temporada ? temporada.id : null;
    const dia = claveDiaFerial(fecha);
    const feriales = datosDiarios.lecturasFeriales || {};

    if (sid === 'adviento') {
      const md = mesDia(iso);
      if (md >= '12-17') return feriales[`adviento.${md}`] || null;
      return feriales[`advent.week${semanaAdvientoEnFecha(iso)}.${dia}`] || null;
    }
    if (sid === 'cuaresma' || sid === 'semana-santa') {
      if (iso === aISO(p.ceniza)) return feriales['lent.week0.4'] || null;
      const primera = sumarDias(p.ceniza, 4);
      if (fecha < primera) return feriales[`lent.week0.${dia}`] || null;
      return feriales[`lent.week${semanaCuaresmaEnFecha(iso, p)}.${dia}`] || null;
    }
    if (sid === 'tiempo-pascual') {
      return feriales[`easter.week${semanaPascuaEnFecha(iso, p)}.${dia}`] || null;
    }
    if (sid === 'ordinario-1' || sid === 'ordinario-2') {
      const semana = numeroSemanaOrdinario(iso, fecha.getFullYear());
      const sufijo = cicloFerialEnFecha(iso) === 'II' ? 'even' : 'odd';
      return feriales[`ordinary.week${semana}.${dia}.${sufijo}`] || null;
    }
    if (sid === 'navidad-inicio' || sid === 'navidad-fin') {
      const md = mesDia(iso);
      if (datosDiarios.lecturasNavidad[md]) return datosDiarios.lecturasNavidad[md];
      const epifania = new Date(fecha.getFullYear(), 0, 6);
      const bautismo = fechaBautismo(fecha.getFullYear());
      if (fecha > epifania && fecha < bautismo && fecha.getDay() !== 0) {
        return datosDiarios.lecturasNavidad[`ae-${fecha.getDay()}`] || null;
      }
    }
    return null;
  }

  function resolverLecturas(iso, celebracion, esDomingo, datosAnio, datosDiarios, p, claveMov) {
    if (claveMov) {
      const ciclo = cicloDominicalEnFecha(iso).toLowerCase();
      const year = fechaDesdeISO(iso).getFullYear();
      for (const k of [`${claveMov}.${ciclo}`, `${claveMov}.${year}`, claveMov]) {
        if (datosDiarios.lecturasMovibles[k]) return datosDiarios.lecturasMovibles[k];
      }
      return [];
    }

    const propia = celebracion && celebracion.slug && (celebracion.rango === 'S' || celebracion.rango === 'F')
      ? (datosDiarios.lecturasPropias || {})[celebracion.slug]
      : null;
    if (propia && propia.length) return propia;

    if (esDomingo) {
      const clave = claveLecturaDomingo(iso, datosAnio, p);
      if (clave && datosDiarios.lecturasDomingos[clave]) return datosDiarios.lecturasDomingos[clave];
      const md = mesDia(iso);
      if (md >= '01-02' && md <= '01-05' && datosDiarios.lecturasNavidad['domingo-2']) {
        return datosDiarios.lecturasNavidad['domingo-2'];
      }
      if (datosDiarios.lecturasNavidad[md]) return datosDiarios.lecturasNavidad[md];
      return [];
    }

    return lecturasFerialesDia(iso, datosAnio, datosDiarios, p) || [];
  }

  /**
   * Resuelve todo lo que se muestra para un día concreto: tiempo litúrgico,
   * ciclos, celebración principal, santoral y referencias de lecturas.
   * `datosAnio` es el objeto de `generar(year)`; `datosDiarios` es
   * `window.DatosLiturgicos`.
   */
  function resolverDia(iso, datosAnio, datosDiarios) {
    const fecha = fechaDesdeISO(iso);
    const year = fecha.getFullYear();
    const datos = datosAnio || generar(year);
    const p = datosPascua(year);
    const esDomingo = fecha.getDay() === 0;
    const temporada = temporadaEnFecha(datos, iso);
    const claveMov = claveMovible(iso, year, p);

    let celebracion;
    let santoral = [];

    if (claveMov) {
      const info = (datosDiarios && datosDiarios.moviblesInfo && datosDiarios.moviblesInfo[claveMov]) || {};
      celebracion = { nombre: info.n || claveMov, rango: info.r || 'S', slug: null, movible: true, clave: claveMov };
      // En las memorias móviles (p. ej. la Madre de la Iglesia) sí pueden
      // aparecer como secundarios los santos fijos del mismo día.
      if (datosDiarios && !esDomingo && celebracion.rango !== 'S' && celebracion.rango !== 'F') {
        santoral = fijoDelDia(iso, year, datosDiarios, p);
      }
    } else if (datosDiarios) {
      const fijos = fijoDelDia(iso, year, datosDiarios, p);
      if (esDomingo) {
        let elegido = fijos.filter(e => e.rango === 'S')
          .sort((a, b) => RANGO_VALOR[b.rango] - RANGO_VALOR[a.rango])[0];
        if (!elegido) {
          elegido = fijos.find(e => e.rango === 'F' && FESTIVIDADES_SENOR.has(e.slug));
        }
        celebracion = elegido
          ? { ...elegido, movible: false }
          : { nombre: tituloDomingo(iso, datos, p), rango: 'D', slug: null, movible: false };
      } else if (fijos.length) {
        const ordenados = fijos.slice().sort((a, b) => RANGO_VALOR[b.rango] - RANGO_VALOR[a.rango]);
        celebracion = { ...ordenados[0], movible: false };
        santoral = ordenados.slice(1);
      } else {
        celebracion = { nombre: tituloFerial(iso, datos, p), rango: 'f', slug: null, movible: false };
      }
    } else {
      celebracion = { nombre: esDomingo ? tituloDomingo(iso, datos, p) : tituloFerial(iso, datos, p), rango: esDomingo ? 'D' : 'f', slug: null, movible: false };
    }

    const lecturas = datosDiarios
      ? resolverLecturas(iso, celebracion, esDomingo, datos, datosDiarios, p, claveMov)
      : [];

    return {
      fechaISO: iso,
      esDomingo,
      temporada,
      ciclo: {
        liturgico: anioLiturgicoEnFecha(iso),
        dominical: cicloDominicalEnFecha(iso),
        ferial: cicloFerialEnFecha(iso)
      },
      celebracion: {
        ...celebracion,
        rangoNombre: RANGOS[celebracion.rango] || 'Celebración'
      },
      santoral,
      lecturas,
      claveMovible: claveMov
    };
  }

  global.Calendario = {
    MESES_ES, MESES_SHORT, WEEKDAYS_ES,
    esBisiesto, sumarDias, formatearFechaES, formatearFechaCompletaES,
    aISO, diaDelAnio, calcularPascua, primerDomingoAdviento, generar,
    diasDelMes, offsetLunesMes, temporadaEnFecha, hitosEnFecha,
    resolverDia, anioLiturgicoEnFecha, cicloDominicalEnFecha,
    cicloFerialEnFecha, numeroSemanaOrdinario
  };
})(window);
