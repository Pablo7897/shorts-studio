"""Briefing creativo del día, sin LLM: out/briefing_hoy.json.

Uso (desde la carpeta del proyecto):
    python tools/preparar_briefing.py                 # hoy, canales activos
    python tools/preparar_briefing.py --fecha 2026-12-09 --canales gym-es,gta-es

Lee solo datos locales:
  - los últimos 30 guion.json de cada canal (videos/<canal>/*/guion.json, sin demos);
  - las métricas guardadas del Centro de control (por defecto ../centro_control/data/estado.json; otra ruta con
    la variable de entorno SS_ESTADO). Si no existen, sigue sin métricas.

Para cada uno de los 2 vídeos diarios de cada canal activo asigna:
  - área temática distinta de las de los últimos 4 vídeos del canal y de la del otro vídeo del día;
  - tipo de gancho distinto del de los 2 últimos vídeos y del otro vídeo del día;
  - tono según el % visto histórico por tono; 1 de cada 4 vídeos va en exploración (el tono menos probado);
  - elementos visuales: 3D (incluye flow3d, scale3d, layers3d, gauge3d) con camMove distinto entre escenas 3D
    seguidas, y una secuencia 3D que no repite la de los vídeos recientes ni la del otro vídeo del día; más 2D variado.

Es determinista: misma fecha y mismos datos -> mismo briefing. No escribe nada fuera de out/.
El briefing orienta; las reglas de RUTINA-DIARIA.md y las comprobaciones de make.py siguen mandando.
"""
import argparse
import datetime as dt
import glob
import hashlib
import json
import os
import random
import re
import statistics
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESTADO = os.environ.get("SS_ESTADO") or os.path.join(os.path.dirname(ROOT), "centro_control", "data", "estado.json")
OUT = os.path.join(ROOT, "out", "briefing_hoy.json")

ACTIVOS = ["gym-es", "gym-en", "gta-es", "gta-en", "stories-es", "stories-en"]
POR_DIA = 2
HISTORIA = 30  # guiones que se leen por canal
VENTANA_AREA = 4  # el área no se repite con los últimos 4 vídeos
VENTANA_GANCHO = 2
EXPLORA_CADA = 4  # 1 de cada 4 vídeos explora tono

NUEVOS_3D = ["flow3d", "scale3d", "layers3d", "gauge3d"]
THREE_D = ["bars3d", "spin3d", "map3d", "muscle3d", "gta3d", "story3d"] + NUEVOS_3D
CAM_MOVES = ["zoom-in", "top-down", "orbit", "sweep"]
ESCENARIOS = ["exterior", "interior", "blueprint", "macro"]  # story3d v2 (08/12/2026)
PLANOS = ["general", "detalle", "contrapicado", "travelling"]
POSES_V2 = ["neutral", "pensando", "sorprendido", "senalando", "caminando"]
ROLES = ["ingeniero", "cientifico", "piloto", "civil"]
MOTION_2D = ["trial", "rain", "chart", "ring", "versus", "count", "stamp", "timeline", "cards", "meter", "ticker", "flow", "form"]


def familia(canal):
    return canal.split("-")[0]


# --- áreas temáticas por familia: palabras clave (es + en) sobre título, fuentes y primera frase ---------------
AREAS = {
    "gym": {
        "nutricion": "proteina creatina comer comida dieta desayuno hidratos grasa zumo kiwi cafeina suplemento yema clara huevo cerveza agua pepinillo protein creatine diet breakfast carbs caffeine juice supplement egg beer eat meal",
        "fuerza-tecnica": "series repeticiones fallo peso pesado ligero sentadilla curl maquinas pesas gomas rango tecnica femoral triceps biceps hip thrust sets reps failure weight heavy light squat machines bands range technique overhead free",
        "cardio-actividad": "cardio pasos correr caminar ayunas steps running walking hiit",
        "sueno-descanso": "dormir sueno noche descanso siesta vela sleep night rest nap all-nighter",
        "recuperacion": "agujetas estirar rodillo frio hielo masaje recuperacion soreness stretch foam cold ice massage recovery",
        "mente-rendimiento": "mente musica palabrotas colega motivacion concentracion conexion mind music swear partner motivation focus",
        "salud-longevidad": "agarre salud corazon edad longevidad mortalidad grip health heart age longevity mortality",
        "composicion-corporal": "barriga abdominales perder peso adelgazar grasa abdominal belly abs lose weight fat loss",
        "programacion": "frecuencia semanal volumen entrenar menos duracion manana tarde frequency weekly volume train less duration morning evening",
    },
    "gta": {
        "lanzamiento-ventas": "lanzamiento ventas vendido record precio reserva launch sales sold record price preorder copies",
        "personajes-reparto": "personaje actor actriz lucia jason brian voz lineas character actor actress voice lines cast",
        "secretos-easter-eggs": "esconde secreto easter egg sombrero referencia oculto hides secret hat reference hidden",
        "jugadores-datos": "jugadores capitulo horas trofeo porcentaje players chapter hours trophy percent",
        "coleccionismo": "cromos panini copia subasta sellada coleccion cards sealed auction collect",
        "legal-industria": "hacker filtracion juicio condena take-two demanda aviso leak sentenced lawsuit notice court",
        "plataformas-tecnologia": "playstation pc xbox servidor caida consola server down console platform",
        "cultura-mundo": "biblioteca francia ciudad real miami vice mapa library france city real map culture",
    },
    "stories": {
        "puentes": "puente bridge",
        "aviacion": "avion aviones vuelo cabina jet plane aircraft flight",
        "agua-presas": "presa agua rio dam water river canal",
        "edificios-torres": "torre edificio rascacielos tower building skyscraper",
        "barcos-mar": "barco buque mar flota ship boat sea float",
        "materiales": "acero hormigon vidrio metal steel concrete glass material",
        "desastres-fallos": "derrumbe rompio colapso accidente fallo collapse broke failure accident disaster",
        "trenes-carreteras": "tren tunel carretera via train tunnel road rail",
        "energia": "energia electricidad central nuclear viento solar energy power nuclear wind solar",
    },
}

GANCHOS = {
    "pregunta": "Abre con una pregunta directa que el vídeo responde.",
    "cifra": "Abre con una cifra concreta y sorprendente en un cartel grande.",
    "paradoja": "Abre con una contradicción visual («… y no se rompe»).",
    "imagina": "Abre con «Imagina…» y una situación del espectador.",
    "mito": "Abre con un mito muy repetido y lo pone en duda.",
    "reto": "Abre con un reto o una apuesta («Te apuesto a que…»).",
    "antes-despues": "Abre con el antes y el después en pantalla.",
    "secreto": "Abre con algo escondido que casi nadie ha visto.",
}
GANCHOS_FAMILIA = {
    "gym": ["pregunta", "cifra", "paradoja", "imagina", "mito", "reto", "antes-despues"],
    "gta": ["pregunta", "cifra", "paradoja", "mito", "reto", "secreto"],
    "stories": ["paradoja", "cifra", "pregunta", "imagina", "secreto", "antes-despues"],
}
TONOS = {"gym": ["humor", "mixto", "estudio"], "gta": ["humor", "mixto", "estudio"], "stories": ["estudio", "mixto"]}

# 3D disponibles por familia (los 4 nuevos en todas). En stories cada escena lleva su 3D: story3d + 1–2 de datos.
TRES_D = {
    "gym": ["bars3d", "spin3d", "muscle3d"] + NUEVOS_3D,
    "gta": ["bars3d", "spin3d", "map3d", "gta3d", "flow3d", "scale3d", "gauge3d"],
    "stories": NUEVOS_3D,
}
PARA_QUE = {
    "flow3d": "un recorrido o flujo (sangre, energía, dinero, jugadores entrando)",
    "scale3d": "comparar dos valores reales que pesan distinto",
    "layers3d": "enseñar el interior o las capas de algo",
    "gauge3d": "un porcentaje, ritmo o umbral con zonas",
    "bars3d": "comparar 2–4 cifras",
    "spin3d": "un objeto protagonista girando",
    "muscle3d": "el músculo que trabaja",
    "map3d": "un lugar del mapa",
    "gta3d": "una escena de ciudad",
    "story3d": "la escena 3D de la historia",
}


def norm(s):
    s = unicodedata.normalize("NFKD", str(s).lower())
    return "".join(ch for ch in s if not unicodedata.combining(ch))


def clasifica_area(canal, g):
    fam = familia(canal)
    escenas = g.get("scenes") or []
    texto = norm(" ".join([g.get("title", ""), g.get("topic", ""), g.get("tema", "")] + [s.get("say", "") for s in escenas[:2]]))
    palabras = set(re.findall(r"[a-z0-9\-]+", texto))
    mejor, puntos = "otros", 0
    for area, claves in AREAS.get(fam, {}).items():
        p = sum(1 for k in claves.split() if (k in palabras if "-" not in k and " " not in k else k in texto))
        if p > puntos:
            mejor, puntos = area, p
    return mejor


def clasifica_gancho(g):
    escenas = g.get("scenes") or []
    say = norm(escenas[0].get("say", "")) if escenas else ""
    if not say:
        return "?"
    if say.startswith(("imagina", "imagine")):
        return "imagina"
    if "?" in say or say.startswith(("por que", "sabias", "why", "did you", "is ", "can ", "what")):
        return "pregunta"
    if re.search(r"\b(mito|myth|really|de verdad|seguro que)\b", say):
        return "mito"
    if re.search(r"\b(apuesto|bet|reto|challenge)\b", say):
        return "reto"
    if re.search(r"\b(esconde|secreto|hidden|hides|secret)\b", say):
        return "secreto"
    if re.search(r"\b(antes|despues|before|after)\b", say):
        return "antes-despues"
    if re.search(r"\d|\b(un|una|dos|tres|cien|mil|one|two|three|hundred|thousand|million|millon)\b", say) and re.search(r"\d|por ciento|percent|veces|times", say):
        return "cifra"
    if "…" in say or "..." in say or re.search(r"\b(y no|pero|and never|but)\b", say):
        return "paradoja"
    return "cifra" if re.search(r"\d", say) else "paradoja"


def secuencia_3d(g):
    seq = []
    for s in g.get("scenes") or []:
        for e in (s.get("show") or {}).get("els") or []:
            if e.get("k") in THREE_D:
                seq.append((e["k"], e.get("camMove")))
    return seq


def es_demo(slug, g):
    return slug.startswith(("demo", "prueba")) or "DEMO" in g.get("title", "") or "no se publica" in g.get("title", "")


def recientes(canal):
    out = []
    for d in sorted(glob.glob(os.path.join(ROOT, "videos", canal, "*", "guion.json"))):
        slug = os.path.basename(os.path.dirname(d))
        try:
            g = json.load(open(d, encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if es_demo(slug, g):
            continue
        out.append({"slug": slug, "g": g, "mtime": os.path.getmtime(d)})
    # numbered folders sort by creation order; mtime breaks ties for unnumbered ones
    out.sort(key=lambda r: (r["slug"][:3].isdigit(), r["slug"] if r["slug"][:3].isdigit() else "", r["mtime"]))
    return out[-HISTORIA:]


def metricas():
    """% visto medio por (canal, slug) desde la caché local del Centro de control; {} si no hay."""
    try:
        st = json.load(open(ESTADO, encoding="utf-8"))
    except (OSError, ValueError):
        return {}, "sin métricas locales"
    cs = st.get("canales") or {}
    yt = {c.get("id"): c.get("youtube") or {} for c in cs.get("canales", [])}
    res = {}
    for v in cs.get("videos", []):
        vid = v.get("youtube_id")
        an = ((yt.get(v.get("canal")) or {}).get("por_video") or {}).get(vid, {}) if vid else {}
        pct = an.get("averageViewPercentage")
        if pct is not None:
            res[(v.get("canal"), v.get("slug"))] = float(pct)
    return res, f"métricas locales del {cs.get('generado', '?')}"


def elige(rng, opciones, evitar, pesos=None):
    libres = [o for o in opciones if o not in evitar] or list(opciones)
    if pesos:
        w = [pesos.get(o, 1.0) for o in libres]
        return rng.choices(libres, weights=w, k=1)[0]
    return rng.choice(libres)


def plan_visual(rng, fam, usados_3d, seqs_evitar):
    """Elementos 3D + camMove y 2D. Prima los 3D poco usados (sobre todo los 4 nuevos)."""
    pool = TRES_D[fam]
    pesos = {k: 1.0 / (1 + usados_3d.get(k, 0)) * (2.0 if k in NUEVOS_3D else 1.0) for k in pool}
    n3d = rng.choice([1, 2]) if fam == "stories" else rng.choice([2, 3])  # stories: acentos de datos sobre story3d
    for _ in range(60):
        els, cams = [], []
        for _i in range(n3d):
            k = elige(rng, pool, els, pesos)  # sin repetir elemento dentro del vídeo
            if not any(e in NUEVOS_3D for e in els) and _i == n3d - 1 and k not in NUEVOS_3D:
                k = elige(rng, NUEVOS_3D, els, pesos)  # al menos uno de los 4 nuevos por vídeo
            els.append(k)
            cams.append(elige(rng, CAM_MOVES, cams[-1:]))
        seq = list(zip(els, cams))
        if seq not in seqs_evitar and [e for e, _ in seq] not in [[e for e, _ in s] for s in seqs_evitar]:
            break
    dos_d = rng.sample(MOTION_2D, 3 if fam != "stories" else 2)
    return [{"k": k, "camMove": c, "para": PARA_QUE.get(k, "")} for k, c in seq], dos_d, seq


def plan_stories(rng, n_escenas, evitar_primero):
    """escenario y plano por escena: >= 2 escenarios (nunca el mismo dos escenas seguidas) y >= 3 planos distintos"""
    for _ in range(80):
        esc = []
        for i in range(n_escenas):
            esc.append(elige(rng, ESCENARIOS, set(esc[-1:]) | (evitar_primero if i == 0 else set())))
        pl = []
        for i in range(n_escenas):
            pl.append(elige(rng, PLANOS, set(pl[-1:])))
        if len(set(esc)) >= 2 and len(set(pl)) >= 3:
            break
    return esc, pl


def tono_plan(fam, canal, hist, pcts, explorar, rng):
    tonos = TONOS[fam]
    por_tono = {t: [] for t in tonos}
    for r in hist:
        t = (r["g"].get("tone") or "").lstrip("~")
        p = pcts.get((canal, r["slug"]))
        if t in por_tono and p is not None:
            por_tono[t].append(p)
    medias = {t: round(statistics.mean(v), 1) for t, v in por_tono.items() if v}
    usados = {t: sum(1 for r in hist if (r["g"].get("tone") or "") == t) for t in tonos}
    if explorar or not medias:
        t = min(tonos, key=lambda x: (len(por_tono[x]), usados[x], rng.random()))
        motivo = "exploración (1 de cada 4): el tono con menos datos" if explorar else "sin % visto todavía: el tono menos usado"
        return t, motivo, medias
    t = max(medias, key=lambda x: (medias[x], len(por_tono[x])))
    return t, f"mejor % visto medio ({medias[t]} %, {len(por_tono[t])} vídeos)", medias


def stories_v2(rng, primeros):
    n = rng.choice([4, 5, 5, 6])
    esc, pl = plan_stories(rng, n, primeros)
    primeros.add(esc[0])
    reparto = rng.sample(ROLES, 2)
    return {
        "escenas": n,
        "escenarios": esc,
        "planos": pl,
        "reparto": reparto,
        "poses": rng.sample(POSES_V2, 3),
        "nota_v2": "story3d v2: cada escena lleva su `escenario` y su `plano` en este orden (mínimo 2 escenarios y 3 planos, make.py lo exige); personajes con `rol` y poses que cuenten la historia",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fecha", default=dt.date.today().isoformat())
    ap.add_argument("--canales", default=",".join(ACTIVOS))
    a = ap.parse_args()
    canales = [c for c in a.canales.split(",") if c]
    pcts, fuente = metricas()
    dia = dt.date.fromisoformat(a.fecha).toordinal()
    briefing = {
        "fecha": a.fecha,
        "generado": dt.datetime.now().isoformat(timespec="seconds"),
        "metricas": fuente,
        "reglas": "Orientativo: RUTINA-DIARIA.md y make.py mandan. Área y gancho no repiten los últimos vídeos; 1 de cada 4 tonos explora.",
        "canales": {},
    }
    slot = 0
    for canal in canales:
        fam = familia(canal)
        if fam not in AREAS:
            continue
        rng = random.Random(int(hashlib.md5(f"{a.fecha}|{canal}".encode()).hexdigest()[:8], 16))
        hist = recientes(canal)
        areas_hist = [clasifica_area(canal, r["g"]) for r in hist]
        ganchos_hist = [clasifica_gancho(r["g"]) for r in hist]
        seqs_hist = [secuencia_3d(r["g"]) for r in hist]
        usados_3d = {}
        for s in seqs_hist[-10:]:
            for k, _c in s:
                usados_3d[k] = usados_3d.get(k, 0) + 1
        evitar_area = set(areas_hist[-VENTANA_AREA:])
        evitar_gancho = set(ganchos_hist[-VENTANA_GANCHO:])
        seqs_evitar = [s for s in seqs_hist[-6:] if s]
        primeros = set()  # stories: el 2.º vídeo no abre en el mismo escenario que el 1.º
        cuenta_area = {k: areas_hist.count(k) for k in AREAS[fam]}
        videos = []
        for n in range(POR_DIA):
            # áreas menos tratadas primero (más peso), nunca las de los últimos 4 ni la del otro vídeo de hoy
            pesos_area = {k: 1.0 / (1 + cuenta_area.get(k, 0)) for k in AREAS[fam]}
            area = elige(rng, list(AREAS[fam]), evitar_area, pesos_area)
            evitar_area.add(area)
            gancho = elige(rng, GANCHOS_FAMILIA[fam], evitar_gancho)
            evitar_gancho.add(gancho)
            explorar = (slot + dia) % EXPLORA_CADA == 0
            tono, motivo, medias = tono_plan(fam, canal, hist, pcts, explorar, rng)
            els3d, els2d, seq = plan_visual(rng, fam, usados_3d, seqs_evitar)
            seqs_evitar.append(seq)
            for k, _c in seq:
                usados_3d[k] = usados_3d.get(k, 0) + 1
            videos.append({
                "n": n + 1,
                "area": area,
                "gancho": {"tipo": gancho, "como": GANCHOS[gancho]},
                "tono": tono,
                "exploracion": explorar,
                "tono_motivo": motivo,
                "elementos3d": els3d,
                "elementos2d": els2d,
                **({"base": "story3d en cada escena (regla de stories); los elementos3d de arriba son 1–2 escenas de datos, siempre toon"} if fam == "stories" else {}),
                **(stories_v2(rng, primeros) if fam == "stories" else {}),
            })
            slot += 1
        briefing["canales"][canal] = {
            "historial": {
                "guiones_leidos": len(hist),
                "ultimas_areas": areas_hist[-VENTANA_AREA:],
                "ultimos_ganchos": ganchos_hist[-VENTANA_GANCHO:],
                "ultimas_secuencias_3d": [[f"{k}/{c}" for k, c in s] for s in seqs_hist[-3:]],
                "pct_visto_por_tono": tono_plan(fam, canal, hist, pcts, False, rng)[2],
            },
            "videos": videos,
        }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(briefing, f, ensure_ascii=False, indent=1)
    print(f"OK {os.path.relpath(OUT, ROOT)} ({fuente})")
    for c, d in briefing["canales"].items():
        for v in d["videos"]:
            tres = " ".join(f"{e['k']}/{e['camMove']}" for e in v["elementos3d"])
            print(f"  {c} #{v['n']}: {v['area']:22} gancho={v['gancho']['tipo']:13} tono={v['tono']:7}{' (explora)' if v['exploracion'] else '':10} 3D: {tres}")
            if "escenarios" in v:
                print(f"      escenas: {' / '.join(f'{a}+{b}' for a, b in zip(v['escenarios'], v['planos']))} · reparto: {', '.join(v['reparto'])}")


if __name__ == "__main__":
    main()
