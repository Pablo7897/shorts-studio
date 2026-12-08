"""Qué se ha publicado y cómo le ha ido, para elegir los temas y el tono del día.

Uso:
    python tools/rendimiento.py              # usa las estadísticas guardadas del Centro de control
    python tools/rendimiento.py --actualizar # las vuelve a pedir a YouTube (API gratuita, solo lectura)

Escribe la nota «Rendimiento de vídeos.md» en la bóveda de Obsidian y muestra un resumen.
No borra nada: solo reescribe esa nota, que es automática.

Tono de cada vídeo (campo "tone" del guion.json):
    humor   -> solo humor o situación, sin estudio ni datos en pantalla
    mixto   -> humor + estudio o datos
    estudio -> sobre todo el estudio o los datos
Si un guion antiguo no tiene "tone", se estima mirando sus escenas y se marca con «~».

Experimento de personajes (regla del usuario, 27/11/2026), medido solo a partir de las escenas:
    personajes "todo"     -> salen personajes animados en el 75 % de las escenas o más
    personajes "limitado" -> en menos del 75 % (la mascota solo en gancho, cierre y reacciones)
Escenarios: cuántos lugares distintos (env) usa el vídeo: "1-2", "3" o "4+".
"""
import datetime as dt
import json
import os
import statistics
import sys

STUDIO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROYECTOS = os.path.dirname(STUDIO)
CC = os.path.join(PROYECTOS, "centro_control")
CACHE = os.path.join(CC, "data", "estado.json")
VAULT = os.path.join(os.path.dirname(PROYECTOS), "Boveda Proyectos")
NOTA = os.path.join(VAULT, "Rendimiento de vídeos.md")
CANALES = ["gym-es", "gym-en", "gta-es", "gta-en", "stories-es", "stories-en"]
NOMBRES = {"gym-es": "Ciencia del Gym", "gym-en": "Gym Science", "gta-es": "Ciudad Secreta", "gta-en": "Secret City", "stories-es": "Historias en 3D", "stories-en": "Stories in 3D"}
DATOS = {"trial", "chart", "bars", "ring", "count", "stat", "versus"}
INICIO_EXPERIMENTO = "2026-11-27"  # desde aquí se alterna a propósito todo/limitado
MIN_HORAS = 48  # solo se comparan vídeos con al menos 2 días publicados


def actualizar(state):
    sys.path.insert(0, CC)
    from modulos import canales  # noqa: E402
    state["canales"] = canales.collect()
    with open(CACHE, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=1)


def tono(carpeta):
    path = os.path.join(STUDIO, carpeta, "guion.json")
    if not os.path.exists(path):
        return "clip" if os.path.exists(os.path.join(STUDIO, carpeta, "clip.json")) else "?"
    g = json.load(open(path, encoding="utf-8"))
    if g.get("tone"):
        return g["tone"]
    escenas = g.get("scenes") or []
    con_datos = 0
    for s in escenas:
        els = (s.get("show") or {}).get("els") or []
        if any(e.get("k") in DATOS or (e.get("k") == "rain" and e.get("item") == "paper") for e in els):
            con_datos += 1
    # Todos los guiones antiguos cuentan un dato o un estudio con humor, así que por defecto son mixtos.
    # El humor puro solo se sabe si el guion lo dice con "tone": "humor".
    return "~estudio" if escenas and con_datos / len(escenas) > 0.5 else "~mixto"


CON_PERSONAJES = {"hook", "myth", "talk", "end", "groups"}  # explicadores en los que sale la mascota


def _guion(carpeta):
    path = os.path.join(STUDIO, carpeta, "guion.json")
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else None


def _hay_personaje(show):
    t = show.get("type")
    if t == "split":
        return any((show.get(k) or {}).get("actors") for k in ("left", "right"))
    if t == "shot":
        return bool(show.get("actors"))
    if t == "motion":
        return False  # un `peek` es una aparición corta: no cuenta como escena con personajes
    return t in CON_PERSONAJES


def personajes(carpeta):
    """("todo" | "limitado" | "?", % de escenas con personajes)."""
    g = _guion(carpeta)
    escenas = (g or {}).get("scenes") or []
    if not escenas:
        return "?", None
    pct = 100 * sum(_hay_personaje(s.get("show") or {}) for s in escenas) / len(escenas)
    return ("todo" if pct >= 75 else "limitado"), pct


def escenarios(carpeta):
    """("1-2" | "3" | "4+" | "?", número de lugares distintos)."""
    g = _guion(carpeta)
    envs = set()
    for s in (g or {}).get("scenes") or []:
        sh = s.get("show") or {}
        for e in [sh.get("env"), sh.get("bg") if sh.get("type") != "motion" else None,
                  (sh.get("left") or {}).get("env"), (sh.get("right") or {}).get("env")]:
            if e:
                envs.add(e)
    if not g:
        return "?", None
    n = len(envs)
    return ("1-2" if n <= 2 else "3" if n == 3 else "4+"), n


def main():
    state = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
    aviso = ""
    if "--actualizar" in sys.argv or "canales" not in state:
        try:
            actualizar(state)
        except Exception as e:  # sin conexión o token caducado: seguimos con lo guardado
            aviso = f"No se pudieron actualizar las estadísticas ({e}); se usan las guardadas."
    cs = state.get("canales") or {}
    generado = cs.get("generado", "?")
    yt = {c["id"]: c.get("youtube") or {} for c in cs.get("canales", [])}
    ahora = dt.datetime.now(dt.timezone.utc)

    filas = {c: [] for c in CANALES}
    for v in cs.get("videos", []):
        if v.get("canal") not in filas:
            continue
        y = yt.get(v["canal"], {})
        vid = v.get("youtube_id")
        sub = next((s for s in y.get("subidas", []) if s.get("id") == vid), {}) if vid else {}
        an = (y.get("por_video") or {}).get(vid, {}) if vid else {}
        horas = None
        if sub.get("publicado"):
            pub = dt.datetime.fromisoformat(sub["publicado"].replace("Z", "+00:00"))
            horas = (ahora - pub).total_seconds() / 3600
        filas[v["canal"]].append({
            "fecha": v.get("fecha", ""), "slug": v.get("slug", ""), "formato": v.get("formato", ""),
            "tono": tono(os.path.join("videos", v["canal"], v.get("slug", ""))),
            "personajes": personajes(os.path.join("videos", v["canal"], v.get("slug", "")))[0],
            "pct_pers": personajes(os.path.join("videos", v["canal"], v.get("slug", "")))[1],
            "experimento": (personajes(os.path.join("videos", v["canal"], v.get("slug", "")))[0]
                            if v.get("fecha", "") >= INICIO_EXPERIMENTO else "?"),
            "escenarios": escenarios(os.path.join("videos", v["canal"], v.get("slug", "")))[0],
            "n_env": escenarios(os.path.join("videos", v["canal"], v.get("slug", "")))[1],
            "titulo": v.get("titulo") or v.get("tema", ""), "tema": v.get("tema", ""),
            "vistas": sub.get("vistas", an.get("views")), "pct": an.get("averageViewPercentage"),
            "likes": sub.get("likes"), "subs": an.get("subscribersGained"), "horas": horas,
            "publicado": bool(vid),
        })

    out = ["---", "tags: [automatico, estadisticas]", f"actualizado: {dt.date.today().isoformat()}", "---",
           "# Rendimiento de vídeos", "",
           "Nota automática: la reescribe `python tools/rendimiento.py` antes de elegir los temas de cada noche. No la edites a mano.",
           f"Estadísticas de YouTube del {generado}. Solo se comparan vídeos con al menos {MIN_HORAS} h publicados.", ""]
    if aviso:
        out += [f"> [!warning] {aviso}", ""]
    out += ["Tono: **humor** = solo humor · **mixto** = humor + estudio o datos · **estudio** = sobre todo el estudio. «~» = estimado por las escenas.",
            "Personajes (experimento del 27/11/2026): **todo** = personajes animados en el 75 % de las escenas o más · **limitado** = menos. Escenarios = lugares distintos del vídeo. Las dos cosas se miden solas a partir del guion. El grupo **experimento** cuenta solo los vídeos desde el 27/11/2026, que son los que se alternan a propósito.", ""]
    resumen = []
    for c in CANALES:
        rows = sorted(filas[c], key=lambda r: r["fecha"], reverse=True)
        maduros = [r for r in rows if r["horas"] and r["horas"] >= MIN_HORAS and r["vistas"] is not None]
        out += [f"## {NOMBRES[c]} (`{c}`)", ""]
        if maduros:
            out += ["| Agrupado por | Grupo | Vídeos | Vistas (mediana) | % visto (media) |", "|---|---|---|---|---|"]
            mejores = {}
            for campo in ("tono", "formato", "personajes", "experimento", "escenarios"):
                grupos = {}
                for r in maduros:
                    if r[campo] == "?":
                        continue  # clips sin guion
                    grupos.setdefault(r[campo].lstrip("~"), []).append(r)
                for g, rs in sorted(grupos.items(), key=lambda kv: -statistics.median(x["vistas"] for x in kv[1])):
                    pcts = [x["pct"] for x in rs if x["pct"] is not None]
                    med = statistics.median(x["vistas"] for x in rs)
                    out.append(f"| {campo} | {g} | {len(rs)} | {med:.0f} | {statistics.mean(pcts):.0f} % |" if pcts else
                               f"| {campo} | {g} | {len(rs)} | {med:.0f} | – |")
                    mejores.setdefault(campo, (g, med, len(rs)))
            out.append("")
            t = mejores.get("tono")
            resumen.append(f"{c}: mejor tono {t[0]} (mediana {t[1]:.0f} vistas, {t[2]} vídeos)")
            p = mejores.get("personajes")
            if p:
                resumen.append(f"{c}: personajes (todos los vídeos), va mejor «{p[0]}» (mediana {p[1]:.0f} vistas, {p[2]} vídeos); mira también el % visto")
            e = mejores.get("experimento")
            resumen.append(f"{c}: experimento desde el 27/11: " + (f"va mejor «{e[0]}» ({e[2]} vídeos)" if e else "aún sin vídeos con 48 h"))
        else:
            out += ["Aún no hay vídeos con 2 días publicados para comparar.", ""]
            resumen.append(f"{c}: sin datos suficientes")
        top = sorted(maduros, key=lambda r: -r["vistas"])
        if top:
            out.append("**Mejores:** " + " · ".join(f"{r['slug']} ({r['vistas']})" for r in top[:3]))
            out.append("**Peores:** " + " · ".join(f"{r['slug']} ({r['vistas']})" for r in top[-3:][::-1]))
            out.append("")
        out += ["| Fecha | Vídeo | Formato | Tono | Personajes | Escenarios | Vistas | % visto | Likes | Subs | Tema |", "|---|---|---|---|---|---|---|---|---|---|---|"]
        for r in rows:
            vistas = "sin subir" if not r["publicado"] else (r["vistas"] if r["vistas"] is not None else "–")
            pct = f"{r['pct']:.0f} %" if r["pct"] is not None else "–"
            tema = r["tema"].replace("|", "/")
            pers = f"{r['personajes']} ({r['pct_pers']:.0f} %)" if r["pct_pers"] is not None else "–"
            out.append(f"| {r['fecha']} | {r['slug']} | {r['formato']} | {r['tono']} | {pers} | {r['n_env'] if r['n_env'] is not None else '–'} | {vistas} | {pct} | "
                       f"{r['likes'] if r['likes'] is not None else '–'} | {r['subs'] if r['subs'] is not None else '–'} | {tema} |")
        out.append("")

    if os.path.isdir(VAULT):
        with open(NOTA, "w", encoding="utf-8") as f:
            f.write("\n".join(out))
        print(f"ok nota escrita: {NOTA}")
    else:
        print("aviso: no existe la bóveda, solo muestro el resumen")
    if aviso:
        print(aviso)
    print("\n".join(resumen))


if __name__ == "__main__":
    main()
