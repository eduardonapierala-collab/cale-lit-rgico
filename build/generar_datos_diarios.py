#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera js/datos-diarios.js con santoral fijo y referencias de lecturas.

Fuentes locales cacheadas en %TEMP%/opencode:
- ambo-2026.json, ambo-2027.json (Ambo Liturgical Calendars, General Roman, es)
- baseKeys.json, pt_BR.json (malbq/lectionary)
- readings.json (westhong/lectionary, USCCB refs)

Salida: js/datos-diarios.js (UTF-8, JS compacto, sin dependencias).
"""
from __future__ import annotations
import json, re, unicodedata
from datetime import date as _date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TMP = Path.home() / "AppData" / "Local" / "Temp" / "opencode"
OUT = ROOT / "js" / "datos-diarios.js"

# ---------- load ----------
ambo_days = {}
for y in (2026, 2027):
    d = json.loads((TMP / f"ambo-{y}.json").read_text(encoding="utf-8"))
    for x in d["days"]:
        ambo_days[x["date"]] = x
pt = json.loads((TMP / "pt_BR.json").read_text(encoding="utf-8"))
base_keys = json.loads((TMP / "baseKeys.json").read_text(encoding="utf-8"))
west = json.loads((TMP / "readings.json").read_text(encoding="utf-8"))

# ---------- helpers ----------
READING_CODE = {
    "first-reading": "p", "responsorial-psalm": "s", "second-reading": "sg",
    "epistle": "sg", "gospel": "e",
}
# old-testament-reading-N / old-testament-psalm-N etc. not in normal days; keep robust
OT_RE = re.compile(r"old-testament-reading-\d+")
OT_PS_RE = re.compile(r"old-testament-psalm-\d+")

def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s

# Book abbreviations normalization to Spanish, preserving numbers and punctuation.
# Input may be English (Ambo/westhong) or Portuguese/malbq conventions.
BOOK_MAP = [
    # order matters: longer/specific first
    (r"\b1\s*Samuel\b", "1 Sam"), (r"\b2\s*Samuel\b", "2 Sam"),
    (r"\b1\s*Kings\b", "1 Re"), (r"\b2\s*Kings\b", "2 Re"),
    (r"\b1\s*Chronicles\b", "1 Cro"), (r"\b2\s*Chronicles\b", "2 Cro"),
    (r"\b1\s*Corinthians\b", "1 Cor"), (r"\b2\s*Corinthians\b", "2 Cor"),
    (r"\b1\s*Thessalonians\b", "1 Tes"), (r"\b2\s*Thessalonians\b", "2 Tes"),
    (r"\b1\s*Timothy\b", "1 Tim"), (r"\b2\s*Timothy\b", "2 Tim"),
    (r"\b1\s*Peter\b", "1 Pe"), (r"\b2\s*Peter\b", "2 Pe"),
    (r"\b1\s*John\b", "1 Jn"), (r"\b2\s*John\b", "2 Jn"), (r"\b3\s*John\b", "3 Jn"),
    (r"\b1\s*Maccabees\b", "1 Mac"), (r"\b2\s*Maccabees\b", "2 Mac"),
    (r"\b1\s*Sm\b", "1 Sam"), (r"\b2\s*Sm\b", "2 Sam"),
    (r"\b1\s*Rs\b", "1 Re"), (r"\b2\s*Rs\b", "2 Re"),
    (r"\b1\s*Cr\b", "1 Cro"), (r"\b2\s*Cr\b", "2 Cro"),
    (r"\b1\s*Cor\b", "1 Cor"), (r"\b2\s*Cor\b", "2 Cor"), (r"\b1\s*Co\b", "1 Cor"), (r"\b2\s*Co\b", "2 Cor"),
    (r"\b1\s*Ts\b", "1 Tes"), (r"\b2\s*Ts\b", "2 Tes"),
    (r"\b1\s*Tm\b", "1 Tim"), (r"\b2\s*Tm\b", "2 Tim"),
    (r"\b1\s*Pd\b", "1 Pe"), (r"\b2\s*Pd\b", "2 Pe"),
    (r"\b1\s*Jo\b", "1 Jn"), (r"\b2\s*Jo\b", "2 Jn"), (r"\b3\s*Jo\b", "3 Jn"),
    (r"\b1\s*Mc\b", "1 Mac"), (r"\b2\s*Mc\b", "2 Mac"),
    (r"\bGn\b", "Gn"), (r"\bGenesis\b", "Gn"),
    (r"\bEx\b", "Ex"), (r"\bExodus\b", "Ex"), (r"\bExod\b", "Ex"),
    (r"\bLv\b", "Lv"), (r"\bLeviticus\b", "Lv"), (r"\bLev\b", "Lv"),
    (r"\bNm\b", "Nm"), (r"\bNumbers\b", "Nm"), (r"\bNum\b", "Nm"),
    (r"\bDt\b", "Dt"), (r"\bDeuteronomy\b", "Dt"), (r"\bDeut\b", "Dt"),
    (r"\bJos\b", "Jos"), (r"\bJoshua\b", "Jos"), (r"\bJosh\b", "Jos"),
    (r"\bJue\b", "Jue"), (r"\bJudges\b", "Jue"), (r"\bJudg\b", "Jue"), (r"\bJgs\b", "Jue"),
    (r"\bRt\b", "Rt"), (r"\bRuth\b", "Rt"),
    (r"\b1\s*S\b", "1 Sam"), (r"\b2\s*S\b", "2 Sam"),
    (r"\b1\s*Kgs\b", "1 Re"), (r"\b2\s*Kgs\b", "2 Re"),
    (r"\b1\s*Chr\b", "1 Cro"), (r"\b2\s*Chr\b", "2 Cro"),
    (r"\bEzra\b", "Esd"), (r"\bEsd\b", "Esd"),
    (r"\bNehemiah\b", "Neh"), (r"\bNeh\b", "Neh"),
    (r"\bTobit\b", "Tb"), (r"\bTb\b", "Tb"), (r"\bTob\b", "Tb"),
    (r"\bJudith\b", "Jdt"), (r"\bJdt\b", "Jdt"),
    (r"\bEsther\b", "Est"), (r"\bEst\b", "Est"),
    (r"\b1\s*Macc\b", "1 Mac"), (r"\b2\s*Macc\b", "2 Mac"),
    (r"\bJob\b", "Jb"), (r"\bJb\b", "Jb"),
    (r"\bPsalms\b", "Sal"), (r"\bPsalm\b", "Sal"), (r"\bPs\b", "Sal"), (r"\bSal\b", "Sal"), (r"\bSl\b", "Sal"),
    (r"\bProverbs\b", "Pr"), (r"\bProv\b", "Pr"), (r"\bPrv\b", "Pr"), (r"\bPr\b", "Pr"),
    (r"\bEcclesiastes\b", "Qo"), (r"\bEccl\b", "Qo"), (r"\bQoh\b", "Qo"), (r"\bEcl\b", "Qo"), (r"\bQo\b", "Qo"),
    (r"\bSong of Songs\b", "Ct"), (r"\bSong\b", "Ct"), (r"\bCanticles\b", "Ct"), (r"\bCt\b", "Ct"), (r"\bCant\b", "Ct"),
    (r"\bWisdom\b", "Sab"), (r"\bWis\b", "Sab"), (r"\bSab\b", "Sab"),
    (r"\bSirach\b", "Eclo"), (r"\bSir\b", "Eclo"), (r"\bEcclesiasticus\b", "Eclo"), (r"\bEclo\b", "Eclo"),
    (r"\bIsaiah\b", "Is"), (r"\bIsa\b", "Is"), (r"\bIs\b", "Is"),
    (r"\bJeremiah\b", "Jr"), (r"\bJer\b", "Jr"), (r"\bJr\b", "Jr"),
    (r"\bLamentations\b", "Lm"), (r"\bLam\b", "Lm"), (r"\bLm\b", "Lm"),
    (r"\bBaruch\b", "Ba"), (r"\bBar\b", "Ba"), (r"\bBa\b", "Ba"),
    (r"\bEzekiel\b", "Ez"), (r"\bEzek\b", "Ez"), (r"\bEz\b", "Ez"),
    (r"\bDaniel\b", "Dn"), (r"\bDan\b", "Dn"), (r"\bDn\b", "Dn"),
    (r"\bHosea\b", "Os"), (r"\bHos\b", "Os"), (r"\bOs\b", "Os"),
    (r"\bJoel\b", "Jl"), (r"\bJl\b", "Jl"),
    (r"\bAmos\b", "Am"), (r"\bAm\b", "Am"),
    (r"\bObadiah\b", "Abd"), (r"\bObad\b", "Abd"), (r"\bAbd\b", "Abd"),
    (r"\bJonah\b", "Jon"), (r"\bJon\b", "Jon"),
    (r"\bMicah\b", "Mi"), (r"\bMic\b", "Mi"), (r"\bMi\b", "Mi"), (r"\bMiq\b", "Mi"),
    (r"\bNahum\b", "Na"), (r"\bNah\b", "Na"), (r"\bNa\b", "Na"),
    (r"\bHabakkuk\b", "Hab"), (r"\bHab\b", "Hab"),
    (r"\bZephaniah\b", "So"), (r"\bZeph\b", "So"), (r"\bSof\b", "So"), (r"\bSo\b", "So"),
    (r"\bHaggai\b", "Ag"), (r"\bHag\b", "Ag"), (r"\bAg\b", "Ag"),
    (r"\bZechariah\b", "Za"), (r"\bZech\b", "Za"), (r"\bZc\b", "Za"), (r"\bZa\b", "Za"),
    (r"\bMalachi\b", "Ml"), (r"\bMal\b", "Ml"), (r"\bMl\b", "Ml"),
    (r"\bMatthew\b", "Mt"), (r"\bMatt\b", "Mt"), (r"\bMt\b", "Mt"),
    (r"\bMark\b", "Mc"), (r"\bMk\b", "Mc"), (r"\bMc\b", "Mc"),
    (r"\bLuke\b", "Lc"), (r"\bLk\b", "Lc"), (r"\bLc\b", "Lc"),
    (r"\bJohn\b", "Jn"), (r"\bJn\b", "Jn"), (r"\bJo\b", "Jn"),
    (r"\bActs\b", "Hch"), (r"\bHch\b", "Hch"), (r"\bAt\b", "Hch"),
    (r"\bRomans\b", "Rom"), (r"\bRom\b", "Rom"), (r"\bRm\b", "Rom"),
    (r"\b1\s*Cor\b", "1 Cor"), (r"\b2\s*Cor\b", "2 Cor"),
    (r"\bGalatians\b", "Gal"), (r"\bGal\b", "Gal"), (r"\bGl\b", "Gal"),
    (r"\bEphesians\b", "Ef"), (r"\bEph\b", "Ef"), (r"\bEf\b", "Ef"),
    (r"\bPhilippians\b", "Flp"), (r"\bPhil\b", "Flp"), (r"\bFlp\b", "Flp"), (r"\bFl\b", "Flp"),
    (r"\bColossians\b", "Col"), (r"\bCol\b", "Col"), (r"\bCl\b", "Col"),
    (r"\b1\s*Thess\b", "1 Tes"), (r"\b2\s*Thess\b", "2 Tes"),
    (r"\b1\s*Thes\b", "1 Tes"), (r"\b2\s*Thes\b", "2 Tes"),
    (r"\b1\s*Tim\b", "1 Tim"), (r"\b2\s*Tim\b", "2 Tim"),
    (r"\bTitus\b", "Tit"), (r"\bTit\b", "Tit"), (r"\bTt\b", "Tit"),
    (r"\bPhilemon\b", "Flm"), (r"\bPhlm\b", "Flm"), (r"\bFlm\b", "Flm"), (r"\bFm\b", "Flm"),
    (r"\bHebrews\b", "Heb"), (r"\bHeb\b", "Heb"), (r"\bHb\b", "Heb"),
    (r"\bJames\b", "St"), (r"\bJas\b", "St"), (r"\bSt\b", "St"), (r"\bTg\b", "St"),
    (r"\b1\s*Pet\b", "1 Pe"), (r"\b2\s*Pet\b", "2 Pe"),
    (r"\b1\s*Jn\b", "1 Jn"), (r"\b2\s*Jn\b", "2 Jn"), (r"\b3\s*Jn\b", "3 Jn"),
    (r"\bJude\b", "Jud"), (r"\bJud\b", "Jud"),
    (r"\bRevelation\b", "Ap"), (r"\bRev\b", "Ap"), (r"\bAp\b", "Ap"), (r"\bApoc\b", "Ap"),
    # Abreviaturas portuguesas que no coinciden con las españolas.
    (r"\bGen\b", "Gn"), (r"\bJs\b", "Jos"), (r"\bJz\b", "Jue"), (r"\bJó\b", "Jb"),
    (r"\bSb\b", "Sab"), (r"\bSf\b", "So"), (r"\bMq\b", "Mi"), (r"\bBr\b", "Ba"),
    (r"\bSI(?=\s*\d)", "Sal"),
]

# Precompile map
BOOK_MAP = [(re.compile(pat, re.IGNORECASE), repl) for pat, repl in BOOK_MAP]

def normalize_psalm_verse(s: str) -> str:
    """Convierte los grupos de versículos separados por comas en puntos.

    ``Sal 67, 2-3, 5, 6, 8`` -> ``Sal 67, 2-3.5.6.8``. Respeta los puntos y
    comas que separan capítulos distintos de un mismo salmo.
    """
    m = re.match(r"^(Sal\s+\d+[A-Za-z]?(?:\(\d+[A-Za-z]?\))?)\s*,\s*(.+)$", s)
    if not m:
        return s
    cabecera, resto = m.group(1), m.group(2)
    partes = re.split(r"\s*;\s*", resto)
    salida = []
    for i, parte in enumerate(partes):
        if i > 0:
            # El primer número es el capítulo del salmo: conserva la coma.
            parte = re.sub(r"^(\d+[A-Za-z]?)\s*,\s*", r"\1, ", parte)
        # Comas entre versículos -> puntos.
        parte = re.sub(r"(?<=[0-9A-Za-z])\s*,\s*(?=\d)", ".", parte)
        # Espacios entre versículos (p. ej. "6-7 8abcd") -> punto.
        parte = re.sub(r"(?<=\d)\s+(?=\d)", ".", parte)
        salida.append(parte)
    return f"{cabecera}, {'; '.join(salida)}"


def normalize_citation(ref: str | None) -> str | None:
    if not ref:
        return None
    s = str(ref).strip()
    s = s.replace("\u00a0", " ").replace("\u2013", "-").replace("\u2014", "-")
    s = re.sub(r"\s+", " ", s).strip()
    # Marcadores responsoriales, incluso si el paréntesis quedó sin cerrar.
    s = re.sub(r"\s*\(\s*R\s*[:.,]?.*$", "", s, flags=re.IGNORECASE)
    # Notas de traducción o variantes griegas/latinas.
    s = re.sub(r"\s*\(\s*(?:gr|lat|hebr|cf)\.?[^)]*\)", "", s, flags=re.IGNORECASE)
    # Conjunción portuguesa "e" entre versículos: 6e7 -> 6.7; 31 e 33 -> 31.33
    s = re.sub(r"(?<=\d)e(?=\d)", ".", s)
    s = re.sub(r"\s+e\s+(?=\d)", ".", s)
    # Conjunción inglesa "and": «27 and 29» -> «27.29».
    s = re.sub(r"\s+and\s+(?=\d)", ".", s)
    # Mapas de libros (inglés/portugués -> abreviatura española).
    for pat, repl in BOOK_MAP:
        s = pat.sub(repl, s)
    # Capítulo:versículo (inglés) -> coma española.
    s = s.replace(":", ",")
    # Salmos sin la abreviatura: «50(51), ...» -> «Sal 50(51), ...».
    if re.match(r"^\d+[A-Za-z]?\s*\(", s):
        s = "Sal " + s
    # Salmos: conserva el número hebreo entre paréntesis y normaliza la coma.
    s = re.sub(r"\bSal\s*(\d+[A-Za-z]?)\s*\(\s*(\d+[A-Za-z]?)\s*\)\s*,?", r"Sal \1(\2), ", s)
    s = re.sub(r"\bSal\s*(\d+[A-Za-z]?)(?![\d(])\s*,?", r"Sal \1, ", s)
    # Espaciado uniforme de la puntuación.
    s = re.sub(r"\s*,\s*", ", ", s)
    s = re.sub(r"\s*;\s*", "; ", s)
    s = re.sub(r"\s*\.\s*", ".", s)
    # Corinthians sin número inicial (glitches de malbq).
    s = re.sub(r"(^|[.;]\s*)Cor\s", r"\g<1>1 Cor ", s)
    # Artefactos "1 1 Cor".
    s = re.sub(r"\b(\d)\s+\1\s+", r"\1 ", s)
    # Grupos de versículos de salmos.
    s = normalize_psalm_verse(s)
    # Grupos de versículos separados solo por espacio (también en cánticos).
    s = re.sub(r"(?<=\d)\s+(?=\d)", ".", s)
    # Números sueltos al final, típicos de malbq: "Heb 1, 1-6 1".
    s = re.sub(r"(?<=\d)\s+\d\s*$", "", s)
    # Limpieza final.
    s = re.sub(r",\s*,", ", ", s)
    s = re.sub(r"\.\s*\.", ".", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    s = s.rstrip(" ,;.")
    return s or None

def normalize_readings(readings):
    out = []
    for rid, cit in readings:
        nc = normalize_citation(cit)
        if nc:
            out.append([rid, nc])
    return out

# ---------- extract fixed santoral from Ambo ----------
MOVABLE_TITLES = {
    "El Bautismo del Señor","La Ascensión del Señor","Pentecostés","La Santísima Trinidad",
    "El Cuerpo y la Sangre Santísimos de Cristo","El Sagrado Corazón de Jesús","El Inmaculado Corazón de María",
    "Bienaventurada Virgen María, Madre de la Iglesia","Nuestro Señor Jesucristo, Rey del Universo",
    "La Sagrada Familia de Jesús, María y José","Miércoles de Ceniza","Domingo de Ramos de la Pasión del Señor",
    "Jueves Santo en la Cena del Señor","Viernes Santo de la Pasión del Señor","Sábado Santo",
    "Domingo de Pascua de la Resurrección del Señor","La Cátedra de San Pedro, apóstol"  # movable? no, Feb 22 fixed - keep
}
# Cátedra de San Pedro is fixed (Feb 22) - remove from movable
MOVABLE_TITLES.discard("La Cátedra de San Pedro, apóstol")

def is_movable_title(t: str) -> bool:
    if t in MOVABLE_TITLES: return True
    if "Octava de Pascua" in t: return True
    if "Semana Santa" in t and ("Lunes" in t or "Martes" in t or "Miércoles" in t): return True
    return False

CANON_DATE = {
    "La Anunciación del Señor": "03-25",
    "La Inmaculada Concepción de la Bienaventurada Virgen María": "12-08",
    "San José, esposo de la Bienaventurada Virgen María": "03-19",
}

rank_order = {"solemnity":1,"feast":2,"memorial":3,"optional-memorial":4,"commemoration":5}
rank_code_out = {"solemnity":"S","feast":"F","memorial":"M","optional-memorial":"m","commemoration":"c"}

fixed = {}  # mm-dd -> {title: (title,rank,slug)}
for date, x in ambo_days.items():
    md = date[5:]
    ents = [x["celebration"]] + (x.get("alternatives") or [])
    for e in ents:
        r = e["rank"]["code"]
        if r in ("weekday","sunday"): continue
        t = e["title"]["es"]
        if is_movable_title(t): continue
        cmd = CANON_DATE.get(t, md)
        fixed.setdefault(cmd, {})
        prev = fixed[cmd].get(t)
        if prev is None or rank_order.get(r,9) < rank_order.get(prev[1],9):
            fixed[cmd][t] = (t, r, slugify(t))

# Manual missing General Roman fixed entries
for md, t, r in [
    ("04-02","San Francisco de Paola, eremita","optional-memorial"),
    ("04-04","San Isidoro, obispo y doctor de la Iglesia","optional-memorial"),
    ("04-05","San Vicente Ferrer, presbítero","optional-memorial"),
    ("04-11","San Estanislao, obispo y mártir","memorial"),
]:
    fixed.setdefault(md, {})[t] = (t, r, slugify(t))

# Force canonical slugs for transferables
for t, s in [("La Inmaculada Concepción de la Bienaventurada Virgen María","inmaculada-concepcion"),
             ("San José, esposo de la Bienaventurada Virgen María","san-jose"),
             ("La Anunciación del Señor","anunciacion")]:
    for md in fixed:
        if t in fixed[md]:
            fixed[md][t] = (t, fixed[md][t][1], s)

# Build santoralFijo output: mm-dd -> [[name, rankCode, slugOrNull]]
santoral_fijo = {}
for md in sorted(fixed.keys()):
    arr = []
    # sort by rank then name
    items = sorted(fixed[md].values(), key=lambda it: (rank_order.get(it[1],9), it[0]))
    for t, r, s in items:
        rc = rank_code_out.get(r, "m")
        has_proper = r in ("solemnity","feast")
        arr.append([t, rc, s if has_proper else None])
    santoral_fijo[md] = arr

# ---------- proper readings for fixed solemnities/feasts ----------
def ambo_readings_to_arr(x):
    out = []
    for rd in x.get("readings", []):
        rid = rd.get("id","")
        cit = rd.get("citation")
        code = READING_CODE.get(rid)
        if not code:
            if OT_RE.match(rid): code = "p"
            elif OT_PS_RE.match(rid): code = "s"
            else: continue
        if cit:
            out.append([code, cit])
    return normalize_readings(out)

lecturas_propias = {}
for date, x in ambo_days.items():
    e = x["celebration"]
    r = e["rank"]["code"]
    if r not in ("solemnity","feast"): continue
    t = e["title"]["es"]
    if is_movable_title(t): continue
    # only include if in fixed table
    cmd = CANON_DATE.get(t, date[5:])
    if cmd not in fixed or t not in fixed[cmd]: continue
    s = fixed[cmd][t][2]
    if s not in lecturas_propias:
        lecturas_propias[s] = ambo_readings_to_arr(x)

# Ensure Epiphany and Nativity are present (fixed dates)
for md, title in [("01-06","Epifanía"), ("12-25","La Natividad del Señor")]:
    # find in ambo
    for date,x in ambo_days.items():
        if date.endswith(md) and x["celebration"]["title"]["es"]==title:
            cmd=CANON_DATE.get(title,md)
            s=fixed[cmd][title][2]
            lecturas_propias.setdefault(s, ambo_readings_to_arr(x))
            break

# ---------- extract from malbq/pt_BR ----------
def pt_ref(node, prefer_optional=False):
    if not isinstance(node, dict):
        return None
    if prefer_optional and isinstance(node.get("optional"), dict) and node["optional"].get("ref"):
        return node["optional"]["ref"]
    if node.get("ref"):
        return node["ref"]
    if isinstance(node.get("main"), dict) and node["main"].get("ref"):
        return node["main"]["ref"]
    if isinstance(node.get("optional"), dict) and node["optional"].get("ref"):
        return node["optional"]["ref"]
    if isinstance(node.get("long"), dict) and node["long"].get("ref"):
        return node["long"]["ref"]
    if isinstance(node.get("short"), dict) and node["short"].get("ref"):
        return node["short"]["ref"]
    return None


def pt_readings(key, prefer_optional=False):
    """Extrae lecturas de malbq asignando el código por posición.

    malbq usa ``type: reading`` tanto para la primera lectura como para la
    segunda. La posición respecto al salmo desambigua: la lectura posterior al
    salmo es segunda lectura (``sg``). El Domingo de Ramos tiene además un
    evangelio de la procesión al inicio y el relato de la Pasión al final.
    """
    d = pt.get(key)
    if not d:
        return None
    nodos = d.get("readings", [])
    codigos = []
    if (len(nodos) == 5 and nodos[0].get("type") == "gospel"
            and nodos[-1].get("type") == "gospel"):
        codigos = ["e", "p", "s", "sg", "e"]
    elif (len(nodos) == 4 and nodos[0].get("type") == "reading"
          and nodos[1].get("type") == "psalm"
          and nodos[2].get("type") == "reading"
          and nodos[3].get("type") == "gospel"):
        codigos = ["p", "s", "sg", "e"]
    else:
        vio_salmo = False
        for r in nodos:
            typ = r.get("type")
            if typ == "psalm":
                codigos.append("s")
                vio_salmo = True
            elif typ == "reading":
                codigos.append("sg" if vio_salmo else "p")
            elif typ == "epistle":
                codigos.append("sg")
            elif typ == "gospel":
                codigos.append("e")
            else:
                codigos.append(None)
    out = []
    for r, code in zip(nodos, codigos):
        if not code:
            continue
        ref = pt_ref(r, prefer_optional=prefer_optional)
        if ref:
            nc = normalize_citation(ref)
            if nc:
                out.append([code, nc])
    return out

def has_content(key):
    rs = pt_readings(key)
    return bool(rs and any(c for _,c in rs))

# ---------- manual/fallback readings ----------
# Manual Year C and fixes (Spanish-normalized refs)
MANUAL = {
  # Lent Year C scrutiny Sundays
  "lent.week3.1.c": [["p","Ex 3, 1-8a.13-15"],["s","Sal 103(102), 1-2.3-4.6-7.8.11"],["sg","1 Cor 10, 1-6.10-12"],["e","Lc 13, 1-9"]],
  "lent.week4.1.c": [["p","Jos 5, 9a.10-12"],["s","Sal 34(33), 2-3.4-5.6-7"],["sg","2 Cor 5, 17-21"],["e","Lc 15, 1-3.11-32"]],
  "lent.week5.1.c": [["p","Is 43, 16-21"],["s","Sal 126(125), 1-2ab.2cd-3.4-5.6"],["sg","Flp 3, 8-14"],["e","Jn 8, 1-11"]],
  # Easter 7th Sunday C
  "easter.week7.1.c": [["p","Hch 7, 55-60"],["s","Sal 97(96), 1-2.6-7.9"],["sg","Ap 22, 12-14.16-17.20"],["e","Jn 17, 20-26"]],
  # Baptism C
  "baptism.c": [["p","Is 40, 1-5.9-11"],["s","Sal 104(103), 1b-2.3-4.24-25.27-28.29-30"],["sg","Tit 2, 11-14; 3, 4-7"],["e","Lc 3, 15-16.21-22"]],
  # Holy Family B/C
  "holyFamily.b": [["p","Gn 15, 1-6; 21, 1-3"],["s","Sal 105(104), 1b-2.3-4.5-6.8-9"],["sg","Heb 11, 8.11-12.17-19"],["e","Lc 2, 22-40"]],
  "holyFamily.c": [["p","1 Sam 1, 20-22.24-28"],["s","Sal 84(83), 2-3.5-6.9-10"],["sg","1 Jn 3, 1-2.21-24"],["e","Lc 2, 41-52"]],
  # Palm Sunday C
  "lent.week6.1.c": [["p","Is 50, 4-7"],["s","Sal 22(21), 8-9.17-18a.19-20.23-24"],["sg","Flp 2, 6-11"],["e","Lc 22, 14-23, 56"]],
  # Ascension C second reading fix
  "ascension.c": [["p","Hch 1, 1-11"],["s","Sal 47(46), 2-3.6-7.8-9"],["sg","Ef 1, 17-23"],["e","Lc 24, 46-53"]],
  # Pentecost C (day)
  "easter.week8.1.c": [["p","Hch 2, 1-11"],["s","Sal 104(103), 1ab.24ac.29bc-30.31.34"],["sg","Rom 8, 8-17"],["e","Jn 14, 15-16.23b-26"]],
  # malbq glitches
  "corpusChristi.c": [["p","Gn 14, 18-20"],["s","Sal 110(109), 1.2.3.4"],["sg","1 Cor 11, 23-26"],["e","Lc 9, 11b-17"]],
  "ordinary.week4.1.c": [["p","Jr 1, 4-5.17-19"],["s","Sal 71(70), 1-2.3-4.5-6.15-17"],["sg","1 Cor 12, 31-13, 13"],["e","Lc 4, 21-30"]],
  # Bautismo del Señor, ciclo B (malbq repite el formulario del ciclo A)
  "baptism.b": [["p","Is 55, 1-11"],["s","Is 12, 2-3.4bcd.5-6"],["sg","Hch 10, 34-38"],["e","Mc 1, 7-11"]],
  # Domingos de malbq vacíos o ausentes
  "ordinary.week7.1.b": [["p","Is 43, 18-19.21-22.24b-25"],["s","Sal 41, 2-3.4-5.13-14"],["sg","2 Cor 1, 18-22"],["e","Mc 2, 1-12"]],
  "ordinary.week8.1.b": [["p","Os 2, 16b.17b.21-22"],["s","Sal 103, 1-2.3-4.8.10.12-13"],["sg","2 Cor 3, 1b-6"],["e","Mc 2, 18-22"]],
  "ordinary.week9.1.a": [["p","Dt 11, 18.26-28.32"],["s","Sal 31, 2-3a.3b-4.17.25"],["sg","Rom 3, 21-25a.28"],["e","Mt 7, 21-27"]],
  "ordinary.week13.1.a": [["p","2 Re 4, 8-11.14-16a"],["s","Sal 89, 2-3.16-17.18-19"],["sg","Rom 6, 3-4.8-11"],["e","Mt 10, 37-42"]],
  "ordinary.week20.1.a": [["p","Is 56, 1.6-7"],["s","Sal 67, 2-3.5.6.8"],["sg","Rom 11, 13-15.29-32"],["e","Mt 15, 21-28"]],
  "ordinary.week20.1.b": [["p","Pr 9, 1-6"],["s","Sal 34, 2-3.4-5.6-7"],["sg","Ef 5, 15-20"],["e","Jn 6, 51-58"]],
  "ordinary.week31.1.a": [["p","Ml 1, 14b-2, 2b.8-10"],["s","Sal 131, 1.2.3"],["sg","1 Tes 2, 7b-9.13"],["e","Mt 23, 1-12"]],
  # XV Domingo del Tiempo Ordinario, ciclo C (malbq omite la segunda lectura).
  "ordinary.week15.1.c": [["p","Dt 30, 10-14"],["s","Sal 68(69), 14.17.30-31.33-34.36ab.37"],["sg","Col 1, 15-20"],["e","Lc 10, 25-37"]],
  # Referencias de malbq con el título de la lectura pegado.
  "advent.week1.2": [["p","Is 4, 2-6"],["s","Sal 121(122), 1-2.3-4a.4b-5.6-7.8-9"],["e","Mt 8, 5-11"]],
  "easter.week3.1.c": [["p","Hch 5, 27b-32.40b-41"],["s","Sal 29(30), 2.4.5-6.11.12a.13b"],["sg","Ap 5, 11-14"],["e","Jn 21, 1-19"]],
  # Carta de San Judas (un solo capítulo); malbq usa «Jd 17.20b-25».
  "ordinary.week8.7.even": [["p","Jud 17, 20b-25"],["s","Sal 62(63), 2.3-4.5-6"],["e","Mc 11, 27-33"]],
}
# Fix other malbq entries with "Cor ..." missing 1 prefix (done in normalize, but be safe)

# westhong helper
def west_sunday_readings(date_str, cycle):
    arr = west.get(date_str)
    if not arr: return None
    # prefer YearX, default
    pick = None
    for e in arr:
        mass = (e.get("mass") or "").lower()
        feast = (e.get("feast") or "").lower()
        if cycle.lower() in mass or cycle.lower() in feast or f"year {cycle.lower()}" in feast:
            pick = e; break
    if not pick:
        for e in arr:
            if (e.get("mass") or "default").lower() in ("default","day","sunday"):
                pick = e; break
    if not pick: pick = arr[0]
    rd = e_read = pick.get("readings") or {}
    out = []
    for k, code in [("first_reading","p"),("responsorial_psalm","s"),("second_reading","sg"),("gospel","e")]:
        v = rd.get(k)
        if v and v[0].get("citation"):
            out.append([code, normalize_citation(v[0]["citation"])])
    return out if out else None

# Fill missing generic Sunday A/B from westhong 2023/2024
for date_str, key in [("2023-11-05","ordinary.week31.1.a"), ("2024-08-18","ordinary.week20.1.b")]:
    wr = west_sunday_readings(date_str, "A" if key.endswith('.a') else "B")
    if wr: MANUAL[key] = wr

# Pentecost vigil/extended not needed; day is enough.

# ---------- helpers de ciclo litúrgico ----------
def primer_domingo_adviento_py(year):
    nov30 = _date(year, 11, 30)
    dow = (nov30.weekday() + 1) % 7  # 0 = domingo
    diff = -dow if dow <= 3 else 7 - dow
    return nov30 + timedelta(days=diff)


def anio_liturgico_py(iso):
    y, m, d = map(int, iso.split("-"))
    return y + 1 if _date(y, m, d) >= primer_domingo_adviento_py(y) else y


def ciclo_dominical_py(iso):
    return {1: "a", 2: "b", 0: "c"}[anio_liturgico_py(iso) % 3]


# ---------- build lecturasDomingos (generic Sundays) ----------
lecturas_domingos = {}
for k in base_keys:
    m = re.match(r"^(advent|lent|easter)\.week(\d+)\.1\.([abc])$", k)
    m2 = re.match(r"^ordinary\.week(\d+)\.1\.([abc])$", k)
    if not (m or m2):
        continue
    rs = pt_readings(k)
    if rs and any(c for _, c in rs):
        lecturas_domingos[k] = rs

# Los manuales corrigen citas y cubren claves ausentes o vacías.
for k, v in MANUAL.items():
    if re.match(r"^(advent|lent|easter|ordinary)\.week\d+\.1\.[abc]$", k):
        lecturas_domingos[k] = v

# Claves especiales (Bautismo, Sagrada Familia, Trinidad, Corpus,
# Sagrado Corazón y Cristo Rey).
SPECIAL_SUNDAY_KEYS = [
    f"{base}.{cyc}"
    for base in ("baptism", "holyFamily", "mostHolyTrinity", "corpusChristi", "sacredHeartOfJesus")
    for cyc in "abc"
] + [f"ordinary.week34.1.{cyc}" for cyc in "abc"]
for k in SPECIAL_SUNDAY_KEYS:
    if k in MANUAL:
        lecturas_domingos[k] = MANUAL[k]
    else:
        rs = pt_readings(k)
        if rs and any(c for _, c in rs):
            lecturas_domingos[k] = rs

# Rellenar domingos A/B desde Ambo 2026/2027 (citas ya normalizadas).
AMBO_SEASON = {"advent": "advent", "lent": "lent", "easter": "easter", "ordinary-time": "ordinary"}
for date_iso, x in ambo_days.items():
    c = x.get("celebration") or {}
    if (c.get("rank") or {}).get("code") != "sunday":
        continue
    season = (x.get("season") or {}).get("code")
    week = (x.get("season") or {}).get("week")
    if season not in AMBO_SEASON or not week:
        continue
    if season == "easter" and week in (1, 8):
        continue
    key = f"{AMBO_SEASON[season]}.week{week}.1.{ciclo_dominical_py(date_iso)}"
    if key in lecturas_domingos and any(cita for _, cita in lecturas_domingos[key]):
        continue
    arr = ambo_readings_to_arr(x)
    if arr:
        lecturas_domingos[key] = arr

# ---------- lecturasFeriales ----------
def arr(key, prefer_optional=False):
    rs = pt_readings(key, prefer_optional=prefer_optional)
    if rs and any(c for _, c in rs):
        return rs
    return None


lecturas_feriales = {}
for k in base_keys:
    if (re.match(r"^(advent|lent)\.week\d+\.[2-7]$", k)
            or re.match(r"^easter\.week\d+\.[2-7]$", k)
            or re.match(r"^ordinary\.week\d+\.[2-7]\.(odd|even)$", k)):
        a = arr(k)
        if a:
            lecturas_feriales[k] = a
for k in ["lent.week0.4", "lent.week0.5", "lent.week0.6", "lent.week0.7"]:
    a = arr(k)
    if a:
        lecturas_feriales[k] = a

# Hueco conocido de malbq (jueves de la semana 8, ciclo par).
lecturas_feriales["ordinary.week8.5.even"] = [
    ["p", "1 Pe 2, 2-5.9-12"],
    ["s", "Sal 100, 2.3.4.5"],
    ["e", "Mc 10, 46-52"],
]

# Correcciones manuales de ferias (referencias con títulos pegados, etc.).
for k, v in MANUAL.items():
    if not re.match(r"^(advent|lent|easter|ordinary)\.week\d+\.1\.[abc]$", k):
        lecturas_feriales[k] = v

# Adviento 17-24: lecturas propias por fecha (malbq no trae la semana 4).
for date_iso, x in ambo_days.items():
    if date_iso.startswith("2026-12-") and "12-17" <= date_iso[5:] <= "12-24":
        a = ambo_readings_to_arr(x)
        if a:
            lecturas_feriales[f"adviento.{date_iso[5:]}"] = a

# ---------- lecturasMovibles ----------
lecturas_movibles = {}
movibles_info = {
  "ash-wednesday": {"n":"Miércoles de Ceniza","r":"A","s":"ceniza"},
  "palm-sunday": {"n":"Domingo de Ramos de la Pasión del Señor","r":"S","s":"ramos"},
  "holy-thursday": {"n":"Jueves Santo en la Cena del Señor","r":"S","s":None},
  "good-friday": {"n":"Viernes Santo de la Pasión del Señor","r":"S","s":None},
  "holy-saturday": {"n":"Sábado Santo / Vigilia Pascual","r":"S","s":None},
  "easter-sunday": {"n":"Domingo de Pascua de la Resurrección del Señor","r":"S","s":"pascua"},
  "divine-mercy": {"n":"II Domingo de Pascua / Divina Misericordia","r":"S","s":None},
  "ascension": {"n":"La Ascensión del Señor","r":"S","s":"ascension"},
  "pentecost": {"n":"Pentecostés","r":"S","s":"pentecostes"},
  "trinity": {"n":"La Santísima Trinidad","r":"S","s":"trinidad"},
  "corpus-christi": {"n":"El Cuerpo y la Sangre Santísimos de Cristo","r":"S","s":"corpus"},
  "sacred-heart": {"n":"El Sagrado Corazón de Jesús","r":"S","s":None},
  "immaculate-heart": {"n":"El Inmaculado Corazón de María","r":"M","s":None},
  "mary-mother-church": {"n":"Bienaventurada Virgen María, Madre de la Iglesia","r":"M","s":None},
  "christ-king": {"n":"Nuestro Señor Jesucristo, Rey del Universo","r":"S","s":None},
  "holy-family": {"n":"La Sagrada Familia de Jesús, María y José","r":"F","s":None},
  "baptism": {"n":"El Bautismo del Señor","r":"F","s":None},
}


def add_mov(k, a):
    if a:
        lecturas_movibles[k] = a


add_mov("ash-wednesday", arr("lent.week0.4"))
for cyc in "abc":
    add_mov(f"palm-sunday.{cyc}", lecturas_domingos.get(f"lent.week6.1.{cyc}"))
    add_mov(f"holy-thursday.{cyc}", arr("easter.week0.5.day"))
    add_mov(f"good-friday.{cyc}", arr("easter.week0.6"))
    add_mov(f"easter-sunday.{cyc}", arr(f"easter.week1.1.{cyc}"))
    add_mov(f"divine-mercy.{cyc}", arr(f"easter.week2.1.{cyc}"))
    add_mov(f"ascension.{cyc}", arr(f"ascension.{cyc}"))
    add_mov(f"pentecost.{cyc}", MANUAL.get(f"easter.week8.1.{cyc}") or arr(f"easter.week8.1.{cyc}"))
    add_mov(f"trinity.{cyc}", arr(f"mostHolyTrinity.{cyc}"))
    add_mov(f"corpus-christi.{cyc}", MANUAL.get(f"corpusChristi.{cyc}") or arr(f"corpusChristi.{cyc}"))
    add_mov(f"sacred-heart.{cyc}", arr(f"sacredHeartOfJesus.{cyc}"))
    add_mov(f"christ-king.{cyc}", arr(f"ordinary.week34.1.{cyc}"))
    add_mov(f"holy-family.{cyc}", MANUAL.get(f"holyFamily.{cyc}") or arr(f"holyFamily.{cyc}"))
    add_mov(f"baptism.{cyc}", MANUAL.get(f"baptism.{cyc}") or arr(f"baptism.{cyc}"))

# Corazón Inmaculado: lecturas propias fijas.
add_mov("immaculate-heart", arr("immaculateHeartOfMary"))

# María, Madre de la Iglesia: lecturas propias por año (Ambo) y formulario común.
add_mov("mary-mother-church", [["p", "Gn 3, 9-15.20"], ["s", "Sal 87(86), 1-2.3.5.6-7"], ["e", "Jn 19, 25-34"]])
for date_iso, x in ambo_days.items():
    if x["celebration"]["title"]["es"] == "Bienaventurada Virgen María, Madre de la Iglesia":
        add_mov(f"mary-mother-church.{date_iso[:4]}", ambo_readings_to_arr(x))

# Sábado Santo / Vigilia Pascual: guardamos el formulario por año y por ciclo.
for date_iso, x in ambo_days.items():
    if x["celebration"]["title"]["es"] == "Sábado Santo":
        a = ambo_readings_to_arr(x)
        y = date_iso[:4]
        add_mov(f"holy-saturday.{y}", a)
        add_mov(f"holy-saturday.{'a' if y == '2026' else 'b'}", a)

hs_a = lecturas_movibles.get("holy-saturday.a")
if hs_a:
    hs_c = [list(item) for item in hs_a]
    for i in range(len(hs_c) - 1, -1, -1):
        if hs_c[i][0] == "e":
            hs_c[i][1] = "Lc 24, 1-12"
            break
    add_mov("holy-saturday.c", hs_c)

# ---------- lecturasNavidad (fechas irregulares) ----------
lecturas_navidad = {}
for date_iso, x in ambo_days.items():
    if date_iso.startswith("2026-") and (
            date_iso[5:] in {"12-29", "12-30", "12-31"}
            or "2026-01-02" <= date_iso <= "2026-01-05"):
        a = ambo_readings_to_arr(x)
        if a:
            lecturas_navidad[date_iso[5:]] = a
# Días después de Epifanía: lunes a sábado.
for wd, key in [(1, "christmas.week2.2"), (2, "christmas.week2.3"), (3, "christmas.week2.4"),
                (4, "christmas.week2.5"), (5, "christmas.week2.6"), (6, "christmas.week2.7")]:
    a = arr(key)
    if a:
        lecturas_navidad[f"ae-{wd}"] = a

# II Domingo de Navidad (domingo entre el 2 y el 5 de enero): formulario fijo.
if "01-04" in lecturas_navidad:
    lecturas_navidad["domingo-2"] = [list(item) for item in lecturas_navidad["01-04"]]

# ---------- JS output ----------
def js(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",",":"))

lines = []
lines.append("// Generado por build/generar_datos_diarios.py - no editar a mano")
lines.append("(function(global){'use strict';")
lines.append("global.DatosLiturgicos={")
lines.append("santoralFijo:" + js(santoral_fijo) + ",")
lines.append("moviblesInfo:" + js(movibles_info) + ",")
lines.append("lecturasPropias:" + js(lecturas_propias) + ",")
lines.append("lecturasMovibles:" + js(lecturas_movibles) + ",")
lines.append("lecturasDomingos:" + js(lecturas_domingos) + ",")
lines.append("lecturasFeriales:" + js(lecturas_feriales) + ",")
lines.append("lecturasNavidad:" + js(lecturas_navidad))
lines.append("};})(typeof window!=='undefined'?window:globalThis);")
OUT.write_text("\n".join(lines), encoding="utf-8")
print(f"Wrote {OUT} ({OUT.stat().st_size} bytes)")
print(f"santoralFijo dates: {len(santoral_fijo)}")
print(f"lecturasPropias: {len(lecturas_propias)}")
print(f"lecturasMovibles: {len(lecturas_movibles)}")
print(f"lecturasDomingos: {len(lecturas_domingos)}")
print(f"lecturasFeriales: {len(lecturas_feriales)}")
print(f"lecturasNavidad: {len(lecturas_navidad)}")
