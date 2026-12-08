"""Refresh the user's Obsidian vault from historial.md.

usage:  python tools/boveda.py
Rewrites `Historial de vídeos.md` and the automatic block of `Pendientes.md`
(between the AUTO markers). Never deletes notes; everything else is left as is.
"""
import datetime
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# the vault sits next to the projects folder; another place with the SS_BOVEDA environment variable
VAULT = os.environ.get("SS_BOVEDA") or os.path.join(os.path.dirname(os.path.dirname(ROOT)), "Boveda Proyectos")
NAMES = {"gym-es": "Ciencia del Gym", "gym-en": "Gym Science", "gta-es": "Ciudad Secreta", "gta-en": "Secret City", "stories-es": "Historias en 3D", "stories-en": "Stories in 3D"}
START, END = "<!-- AUTO: rutina diaria -->", "<!-- /AUTO -->"


def read_history():
    rows = {k: [] for k in NAMES}
    for line in open(os.path.join(ROOT, "historial.md"), encoding="utf-8"):
        p = [x.strip() for x in line.split("|")]
        if len(p) < 6 or not re.match(r"\d{4}-\d\d-\d\d", p[0]) or p[1] not in rows:
            continue
        estado = " | ".join(p[6:])
        url = re.search(r"https://\S+", estado)
        if estado.startswith("PUBLICADO") and url:
            e = f"✅ [{estado.split()[1]}]({url.group(0)})"
        elif estado.startswith("PENDIENTE"):
            e = "⏳ Pendiente"
        elif estado.startswith("DESCARTADO"):
            e = "❌ Descartado"
        else:
            e = estado or "—"
        rows[p[1]].append({"fecha": p[0], "slug": p[2].split("/")[-1], "formato": p[3], "tema": p[4],
                           "fuente": p[5], "estado": e, "motivo": estado})
    return rows


def write_history(rows, today):
    out = ["---", "tags: [video, historial]", "fuente: shorts_studio/historial.md", f"generado: {today}", "---",
           "# Historial de vídeos", "",
           f"Se genera con `python tools/boveda.py` desde el `historial.md` de [[Shorts Studio]]. "
           f"La rutina diaria la actualiza cada noche. Última vez: {today}.", "",
           "| Canal | Publicados | Pendientes | Descartados |", "|---|---|---|---|"]
    for k, n in NAMES.items():
        r = [x["estado"][0] for x in rows[k]]
        out.append(f"| [[{n}]] | {r.count('✅')} | {r.count('⏳')} | {r.count('❌')} |")
    for k, n in NAMES.items():
        out += ["", f"## {k}", f"[[{n}]]", "", "| Fecha | Vídeo | Formato | Tema | Fuente | Estado |",
                "|---|---|---|---|---|---|"]
        out += [f"| {x['fecha']} | `{x['slug']}` | {x['formato']} | {x['tema']} | {x['fuente']} | {x['estado']} |"
                for x in rows[k]]
    with open(os.path.join(VAULT, "Historial de vídeos.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")


def write_pending(rows, today):
    path = os.path.join(VAULT, "Pendientes.md")
    text = open(path, encoding="utf-8").read()
    items = [f"- [ ] `{k}/{x['slug']}` en [[{NAMES[k]}]] ({x['fecha']}): {x['motivo'].removeprefix('PENDIENTE DE SUBIR:').strip()}"
             for k in NAMES for x in rows[k] if x["estado"].startswith("⏳")]
    block = "\n".join([START, f"## Vídeos sin subir (automático, {today})", *(items or ["Ninguno."]), END])
    if START in text and END in text:
        text = text[:text.index(START)] + block + text[text.index(END) + len(END):]
    else:
        text = text.rstrip() + "\n\n" + block + "\n"
    text = re.sub(r"^actualizado: .*$", f"actualizado: {today}", text, count=1, flags=re.M)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return len(items)


if __name__ == "__main__":
    if not os.path.isdir(VAULT):
        raise SystemExit(f"No encuentro la bóveda en {VAULT}")
    today = datetime.date.today().isoformat()
    rows = read_history()
    write_history(rows, today)
    n = write_pending(rows, today)
    print(f"ok bóveda actualizada: {sum(len(v) for v in rows.values())} vídeos, {n} sin subir")
