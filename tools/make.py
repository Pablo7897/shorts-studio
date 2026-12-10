"""One command: guion.json -> voice -> music -> animation + captions -> mastered MP4.

usage (from the project folder):
  python tools/make.py videos/gym-es/001-proteina-30g --stills        # key frames only (to review)
  python tools/make.py videos/gym-es/001-proteina-30g                 # full video with free voice (edge)
  python tools/make.py videos/gym-es/001-proteina-30g --voz elevenlabs --gastar   # final voice (spends credits)

Everything heavy (node_modules, audio, renders) lives in %TEMP%\\ss so the project folder stays clean.
Results go to out/<canal>/<video>/.
"""
import argparse, glob, hashlib, json, math, os, re, shutil, subprocess, sys, time, uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from voice import speak, load_env  # noqa: E402
from music import make_track  # noqa: E402

SHORT = os.path.join(os.environ["TEMP"], "ss")
FPS, LEAD, TAIL = 30, 4, 0.35


def refresh_path():
    """ffmpeg is installed by winget into the user PATH; make sure this process sees it."""
    try:
        import winreg
        parts = []
        for hive, key in ((winreg.HKEY_CURRENT_USER, "Environment"),
                          (winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment")):
            with winreg.OpenKey(hive, key) as k:
                parts.append(os.path.expandvars(winreg.QueryValueEx(k, "Path")[0]))
        os.environ["PATH"] = ";".join(parts + [os.environ.get("PATH", "")])
    except OSError:
        pass


def run(cmd, cwd=None, quiet=False):
    r = subprocess.run(cmd, cwd=cwd, shell=True, text=True, capture_output=quiet, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        if quiet:
            print(r.stdout[-2000:], r.stderr[-3000:])
        raise SystemExit(f"Falló: {cmd}")
    return r


STALE_H = 3  # leftovers older than this come from crashed/killed runs and are safe to delete


def _rmtree(p):
    shutil.rmtree(p, ignore_errors=True)


def sweep_stale():
    """Delete bundle/public leftovers of old runs (02/12/2026). Fresh ones (< STALE_H h) are kept,
    so a render running at the same time in another task is never touched."""
    limit = time.time() - STALE_H * 3600
    pats = [os.path.join(os.environ["TEMP"], "remotion-webpack-bundle-*"),
            os.path.join(SHORT, "_bundles", "*"), os.path.join(SHORT, "_pub", "*")]
    for pat in pats:
        for p in glob.glob(pat):
            try:
                if os.path.getmtime(p) < limit:
                    _rmtree(p)
            except OSError:
                pass
    # voice/music builds of other videos: make.py rebuilds the current one each run
    for p in glob.glob(os.path.join(SHORT, "public", "_build", "*")):
        try:
            if os.path.getmtime(p) < time.time() - 24 * 3600:
                _rmtree(p)
        except OSError:
            pass


def render_node(args, quiet=False):
    """node tools/render.mjs <args> with ONE bundle in a known folder that is always deleted afterwards
    (try/finally: also on errors and Ctrl+C). render.mjs deletes it too; this is the safety net."""
    rid = f"{os.getpid()}-{uuid.uuid4().hex[:8]}"
    bdir = os.path.join(SHORT, "_bundles", rid)
    pdir = os.path.join(SHORT, "_pub", rid)
    env = {**os.environ, "SS_BUNDLE_DIR": bdir, "SS_SLIM_PUBLIC": pdir}
    try:
        r = subprocess.run(f"node tools/render.mjs {args}", cwd=SHORT, shell=True, text=True, capture_output=quiet,
                           encoding="utf-8", errors="replace", env=env)
        if r.returncode != 0:
            if quiet:
                print(r.stdout[-2000:], r.stderr[-3000:])
            raise SystemExit(f"Falló el render: node tools/render.mjs {args}")
        return r
    finally:
        _rmtree(bdir)
        _rmtree(pdir)


def sync():
    os.makedirs(SHORT, exist_ok=True)
    sweep_stale()
    for f in ("package.json", "package-lock.json"):
        shutil.copyfile(os.path.join(ROOT, f), os.path.join(SHORT, f))
    # reinstall when the lockfile changed (e.g. three.js added on 03/12/2026), not only the first time
    import hashlib
    lock_hash = hashlib.sha1(open(os.path.join(ROOT, "package-lock.json"), "rb").read()).hexdigest()
    stamp = os.path.join(SHORT, "node_modules", ".ss-lock")
    have = open(stamp).read().strip() if os.path.exists(stamp) else ""
    if not os.path.exists(os.path.join(SHORT, "node_modules", "remotion")) or have != lock_hash:
        print("Instalando dependencias en la carpeta temporal (cambió package-lock.json)...")
        run("npm ci --no-fund --no-audit", cwd=SHORT)
        open(stamp, "w").write(lock_hash)
    for d, extra in (("src", ""), ("tools", ""), ("public", " /XD _build")):
        subprocess.run(f'robocopy "{os.path.join(ROOT, d)}" "{os.path.join(SHORT, d)}" /MIR{extra} /NFL /NDL /NJH /NJS /NP',
                       shell=True, capture_output=True)



THREE_D = ("bars3d", "spin3d", "map3d", "muscle3d", "gta3d", "flow3d", "scale3d", "layers3d", "gauge3d")
# 07/12/2026: 4 elementos de datos 3D toon (src/scenes3d/Flow3D, Scale3D, Layers3D, Gauge3D), siempre cel-shaded
DATA3D = ("flow3d", "scale3d", "layers3d", "gauge3d")
FLOW_PATHS = {"pipe", "rise", "zigzag", "loop"}
FLOW_PARTICLES = {"sphere", "cell", "coin", "spark"}
LAYER_SHAPES = {"slab", "disc", "core"}


def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_data3d(i, e):
    """errores de los 4 elementos de datos 3D (valores reales y campos válidos)"""
    errs, k = [], e.get("k")
    if k == "flow3d":
        pts = e.get("points")
        if pts is not None and not (isinstance(pts, list) and len(pts) >= 3 and all(isinstance(p, list) and len(p) == 3 and all(_num(v) for v in p) for p in pts)):
            errs.append(f"escena {i}: flow3d \"points\" necesita 3 o más puntos [x, y, z]")
        if pts is None and e.get("path", "pipe") not in FLOW_PATHS:
            errs.append(f"escena {i}: flow3d \"path\" \"{e.get('path')}\" no existe (usa {', '.join(sorted(FLOW_PATHS))} o \"points\")")
        if e.get("particle", "sphere") not in FLOW_PARTICLES:
            errs.append(f"escena {i}: flow3d \"particle\" \"{e.get('particle')}\" no existe (usa {', '.join(sorted(FLOW_PARTICLES))})")
        if "count" in e and not (_num(e["count"]) and 8 <= e["count"] <= 40):
            errs.append(f"escena {i}: flow3d \"count\" entre 8 y 40")
        for s in e.get("speeds", []) or []:
            if not (isinstance(s, dict) and _num(s.get("v")) and s.get("v") > 0):
                errs.append(f"escena {i}: flow3d \"speeds\" necesita {{at, v}} con v > 0")
    elif k == "scale3d":
        for side in ("left", "right"):
            s = e.get(side)
            if not (isinstance(s, dict) and _num(s.get("value")) and s["value"] >= 0):
                errs.append(f"escena {i}: scale3d \"{side}\" necesita \"value\" numérico ≥ 0 (dato real de la fuente)")
            elif not s.get("label"):
                errs.append(f"escena {i}: scale3d \"{side}\" sin \"label\" (qué se pesa en ese lado)")
    elif k == "layers3d":
        ls = e.get("layers")
        if e.get("shape", "slab") not in LAYER_SHAPES:
            errs.append(f"escena {i}: layers3d \"shape\" \"{e.get('shape')}\" no existe (usa {', '.join(sorted(LAYER_SHAPES))})")
        if not (isinstance(ls, list) and 2 <= len(ls) <= 6 and all(isinstance(l, dict) and l.get("label") for l in ls)):
            errs.append(f"escena {i}: layers3d necesita de 2 a 6 \"layers\", cada una con \"label\"")
    elif k == "gauge3d":
        lo, hi, v = e.get("min", 0), e.get("max", 100), e.get("value")
        if not (_num(lo) and _num(hi) and hi > lo):
            errs.append(f"escena {i}: gauge3d \"min\"/\"max\" numéricos con max > min")
        elif not (_num(v) and lo <= v <= hi):
            errs.append(f"escena {i}: gauge3d \"value\" numérico entre min y max (dato real de la fuente)")
        else:
            for s in e.get("values", []) or []:
                if not (isinstance(s, dict) and _num(s.get("v")) and lo <= s["v"] <= hi):
                    errs.append(f"escena {i}: gauge3d \"values\" necesita {{at, v}} con v entre min y max")
            zs = e.get("zones")
            if zs is not None:
                tos = [z.get("to") for z in zs if isinstance(z, dict)]
                if not (2 <= len(zs) <= 6 and len(tos) == len(zs) and all(_num(x) for x in tos) and tos == sorted(tos) and tos[-1] <= hi):
                    errs.append(f"escena {i}: gauge3d \"zones\": de 2 a 6 zonas con \"to\" numérico, en orden y ≤ max")
    return errs


def _plain(t):
    import unicodedata
    t = unicodedata.normalize("NFD", str(t).lower())
    return "".join(ch for ch in t if unicodedata.category(ch) != "Mn")
CON_PERSONAJES = {"hook", "myth", "talk", "end", "groups"}  # same rule as tools/rendimiento.py


def has_character(show):
    t = show.get("type")
    if t == "split":
        return any((show.get(k) or {}).get("actors") for k in ("left", "right"))
    if t == "shot":
        return bool(show.get("actors"))
    if t == "motion":
        return False  # a `peek` is a short appearance
    return t in CON_PERSONAJES


# muscle3d (src/muscle3d.tsx, 04/12/2026): allowed values and the anti-repetition rule
MUSCLE3D_EX = ["bench-press", "incline-press", "lateral-raise", "bicep-curl", "tricep-pushdown", "lat-pulldown", "row", "squat", "rdl", "anatomy-focus"]
MUSCLE3D_CAM = ["front-34", "side-profile", "top-angle", "orbit"]
MUSCLE3D_FRAME = ["full-body", "muscle-zoom"]
MUSCLE3D_MUSCLES = ["chest", "upper-chest", "lats", "front-delt", "side-delt", "rear-delt", "biceps", "triceps", "quads", "hamstrings", "glutes", "abs"]
MUSCLE3D_RECENT = 8  # how many previous videos of the channel are checked

def muscle3d_combo(e):
    return f'{e.get("exercise", "?")} + {e.get("cameraAngle", "front-34")} + {e.get("framing", "full-body")}'

def recent_muscle3d(channel, vdir):
    """combo -> video, for the last MUSCLE3D_RECENT numbered videos of the channel before this one"""
    base = os.path.join(ROOT, "videos", channel)
    here = os.path.basename(os.path.normpath(vdir)) if vdir else ""
    num = lambda n: int(n.split("-")[0]) if n.split("-")[0].isdigit() else None
    vids = sorted((d for d in os.listdir(base) if num(d) is not None and d != here), key=num) if os.path.isdir(base) else []
    if num(here) is not None:
        vids = [d for d in vids if num(d) < num(here)]
    out = {}
    for d in vids[-MUSCLE3D_RECENT:]:
        try:
            gg = json.load(open(os.path.join(base, d, "guion.json"), encoding="utf-8"))
        except Exception:
            continue
        for sc in gg.get("scenes", []):
            for e in sc.get("show", {}).get("els", []):
                if isinstance(e, dict) and e.get("k") == "muscle3d":
                    out[muscle3d_combo(e)] = d
    return out

# GTA upgrade (04/12/2026): the 5 new places and the gta3d element
GTA_ENVS = ["gta-penthouse", "gta-board", "gta-marina", "gta-garage", "gta-studio"]
GTA3D_MODES = ["timeline", "evidence", "scale-compare"]

def previous_video(channel, vdir):
    """envs and gta3d modes of the previous numbered video of the channel (only for numbered videos)"""
    base = os.path.join(ROOT, "videos", channel)
    here = os.path.basename(os.path.normpath(vdir)) if vdir else ""
    num = lambda n: int(n.split("-")[0]) if n.split("-")[0].isdigit() else None
    if num(here) is None or not os.path.isdir(base):
        return {}
    older = sorted((d for d in os.listdir(base) if num(d) is not None and num(d) < num(here)), key=num)
    if not older:
        return {}
    try:
        gg = json.load(open(os.path.join(base, older[-1], "guion.json"), encoding="utf-8"))
    except Exception:
        return {}
    envs, modes = set(), set()
    for sc in gg.get("scenes", []):
        sh = sc.get("show", {})
        envs.add(sh.get("env"))
        for e in sh.get("els", []):
            if isinstance(e, dict) and e.get("k") == "gta3d":
                modes.add(e.get("mode"))
    return {"name": older[-1], "envs": envs, "modes": modes}

# 06/12/2026 (usuario): variedad en gym y GTA. 2–3 escenas 3D clave por vídeo, cada una con su movimiento de cámara
# (`camMove`, distinto del de la escena 3D anterior) y control anti-clones contra los 3 vídeos anteriores del canal
CAM_MOVES = ["zoom-in", "top-down", "orbit", "sweep"]
CLONE_RECENT = 3

def recent_guiones(channel, vdir, n=CLONE_RECENT):
    """[(nombre, guion)] de los n vídeos numerados anteriores del canal, del más reciente al más antiguo"""
    base = os.path.join(ROOT, "videos", channel)
    here = os.path.basename(os.path.normpath(vdir)) if vdir else ""
    num = lambda d: int(d.split("-")[0]) if d.split("-")[0].isdigit() else None
    if not os.path.isdir(base):
        return []
    vids = sorted((d for d in os.listdir(base) if num(d) is not None and d != here), key=num)
    if num(here) is not None:
        vids = [d for d in vids if num(d) < num(here)]
    out = []
    for d in reversed(vids[-n:]):
        try:
            out.append((d, json.load(open(os.path.join(base, d, "guion.json"), encoding="utf-8"))))
        except Exception:
            pass
    return out

def seq3d(g):
    """secuencia de elementos 3D del vídeo, escena a escena"""
    out = []
    for sc in g.get("scenes", []):
        for e in sc.get("show", {}).get("els", []):
            if isinstance(e, dict) and e.get("k") in THREE_D:
                out.append(e["k"])
                break
    return tuple(out)

def main3d(g):
    """combinación principal del vídeo: muscle3d (ejercicio + ángulo) y gta3d (modos), en orden"""
    mus, gta = [], []
    for sc in g.get("scenes", []):
        for e in sc.get("show", {}).get("els", []):
            if isinstance(e, dict) and e.get("k") == "muscle3d":
                ex = e.get("exercise", "?")
                ex = f'{ex}:{e.get("primaryMuscle", "?")}' if ex == "anatomy-focus" else ex
                mus.append(f'{ex} + {e.get("cameraAngle", "front-34")}')
            elif isinstance(e, dict) and e.get("k") == "gta3d":
                gta.append(str(e.get("mode")))
    return tuple(mus), tuple(gta)

def check_layout(g, vdir=None):
    """Stop before rendering if a doll would go through the furniture (bed in `bedroom`)."""
    errs = []
    models_seen = set()
    # gym-weights / gym-kitchen / gym-lab have blurred foreground props in the bottom corners (02/12/2026)
    layered = {"gym-weights", "gym-kitchen", "gym-lab"} | set(GTA_ENVS)
    # in gym channels gym / kitchen / lab are drawn as the layered versions unless "classic": true
    upgrade = {"gym": "gym-weights", "kitchen": "gym-kitchen", "lab": "gym-lab"} if g["channel"].startswith("gym") else {}
    for i, sc in enumerate(g["scenes"]):
        sh = sc.get("show", {})
        worlds = [sh] + [sh[k] for k in ("left", "right") if isinstance(sh.get(k), dict)]
        for w in worlds:
            env = w.get("env") if w.get("classic") else upgrade.get(w.get("env"), w.get("env"))
            if env in layered:
                for a in w.get("actors", []):
                    xs = [a.get("x", 540)] + [m.get("x", a.get("x", 540)) for m in a.get("move", [])]
                    if a.get("over") is not True and any(not (200 <= x <= 880) for x in xs):
                        errs.append(f"escena {i}: muñeco en x {xs} en {env}: debe ir entre x 200 y 880 (el primer plano tapa las esquinas) o con \"over\": true")
        if sh.get("env") != "bedroom":
            continue
        for a in sh.get("actors", []):
            lying = a.get("rotate") is not None
            if not lying and a.get("over") is False:
                errs.append(f"escena {i}: muñeco de pie con \"over\": false en bedroom (atravesaría la cama)")
            if lying and not (600 <= a.get("x", 540) <= 820 and 880 <= a.get("y", 1250) <= 980):
                errs.append(f"escena {i}: muñeco tumbado fuera de la cama (usa x 716, y 930, rotate -90, scale 0.85)")
    # characters of one channel must not appear in the other (02/12/2026): the gym mascot in GTA or vice versa
    other = {"gta": "gym", "gym": "gta"}.get(g["channel"].split("-")[0])
    def kinds(v):
        if isinstance(v, dict):
            if isinstance(v.get("kind"), str):
                yield v["kind"]
            for x in v.values():
                yield from kinds(x)
        elif isinstance(v, list):
            for x in v:
                yield from kinds(x)
    for i, sc in enumerate(g["scenes"]):
        if other and other in set(kinds(sc)):
            errs.append(f"escena {i}: \"kind\": \"{other}\" es la mascota del otro canal; aquí usa person, worker o scientist (o quita \"kind\" para la mascota propia)")
    photos = [sc["show"]["photo"] for sc in g["scenes"] if sc.get("show", {}).get("photo")]
    if photos and not g["channel"].startswith("gta"):
        errs.append("las capturas reales («photo») solo se usan en los canales de GTA")
    if len(photos) > 3:
        errs.append(f"{len(photos)} escenas con captura real: máximo 3 por vídeo")
    for ph in photos:
        if not os.path.exists(os.path.join(ROOT, "public", *ph.split("/"))):
            errs.append(f"no existe public/{ph} (mira public/gta/)")
    # 3D elements (src/three3d.tsx), in the routine since 04/12/2026: an accent, not the whole video
    gym = g["channel"].startswith("gym")
    n3d = 0
    last_move = None
    combos_here = set()
    recent = recent_muscle3d(g["channel"], vdir) if gym else {}
    modes_here = set()
    prev = previous_video(g["channel"], vdir) if not gym else {}
    if prev:
        used = {sc.get("show", {}).get("env") for sc in g["scenes"]} & set(GTA_ENVS)
        for env in sorted(used & prev["envs"]):
            errs.append(f"el escenario {env} ya salió en el vídeo anterior del canal ({prev['name']}): no repitas los escenarios gta-* en vídeos seguidos")
    for i, sc in enumerate(g["scenes"]):
        sh = sc.get("show", {})
        els = [e for e in sh.get("els", []) if isinstance(e, dict) and e.get("k") in THREE_D]
        if not els:
            continue
        n3d += 1
        if len(els) > 1:
            errs.append(f"escena {i}: {len(els)} elementos 3D en una escena: máximo 1")
        for e in els:
            if not (850 <= e.get("y", 900) <= 1050) or e.get("h", 1000) > 1300:
                errs.append(f"escena {i}: {e['k']} con y {e.get('y', 900)} / h {e.get('h', 1000)}: usa y 850–1050 y h ≤ 1300 (si no, tapa subtítulos o título)")
            if g.get("style") == "visual":
                mv = e.get("camMove")
                if mv not in CAM_MOVES:
                    errs.append(f"escena {i}: {e['k']} sin \"camMove\" válido (usa {', '.join(CAM_MOVES)}): cada escena 3D lleva su movimiento de cámara")
                elif mv == last_move:
                    errs.append(f"escena {i}: {e['k']} repite \"camMove\": \"{mv}\" de la escena 3D anterior: alterna (zoom-in, top-down, orbit, sweep)")
                last_move = mv
            if e["k"] == "map3d":
                if gym:
                    errs.append(f"escena {i}: map3d solo en los canales de GTA")
                if not str(e.get("note", "")).strip():
                    errs.append(f"escena {i}: map3d sin \"note\" (pon «ESQUEMA ORIENTATIVO · NO ES EL MAPA OFICIAL» / «SCHEMATIC · NOT THE OFFICIAL MAP»)")
            if e["k"] == "gta3d":
                if gym:
                    errs.append(f"escena {i}: gta3d solo en los canales de GTA")
                mode = e.get("mode")
                if mode not in GTA3D_MODES:
                    errs.append(f"escena {i}: gta3d sin \"mode\" válido (usa {', '.join(GTA3D_MODES)})")
                elif mode == "timeline" and len(e.get("points", [])) < 2:
                    errs.append(f"escena {i}: gta3d timeline necesita 2–6 \"points\"")
                elif mode in ("evidence", "scale-compare") and len(e.get("items", [])) < 2:
                    errs.append(f"escena {i}: gta3d {mode} necesita al menos 2 \"items\"")
                elif mode == "scale-compare" and not all(isinstance(it.get("value"), (int, float)) for it in e["items"]):
                    errs.append(f"escena {i}: gta3d scale-compare: cada item necesita \"value\" numérico (dato real de la fuente)")
                if mode in modes_here:
                    errs.append(f"escena {i}: gta3d repite el modo {mode} dentro del vídeo")
                modes_here.add(mode)
                if mode and mode in prev.get("modes", set()):
                    errs.append(f"escena {i}: gta3d {mode} ya salió en el vídeo anterior del canal ({prev['name']}): usa otro modo")
            if e["k"] == "muscle3d":
                if not gym:
                    errs.append(f"escena {i}: muscle3d solo en los canales de gym")
                for key, ok in (("exercise", MUSCLE3D_EX), ("cameraAngle", MUSCLE3D_CAM), ("framing", MUSCLE3D_FRAME)):
                    if key in e and e[key] not in ok:
                        errs.append(f"escena {i}: muscle3d {key} \"{e[key]}\" no existe (usa {', '.join(ok)})")
                if "exercise" not in e:
                    errs.append(f"escena {i}: muscle3d sin \"exercise\" (para hablar de un músculo sin ejercicio usa \"anatomy-focus\" con \"primaryMuscle\")")
                for mname in [e.get("primaryMuscle")] + list(e.get("secondaryMuscles", [])):
                    if mname is not None and mname not in MUSCLE3D_MUSCLES:
                        errs.append(f"escena {i}: músculo \"{mname}\" no existe (usa {', '.join(MUSCLE3D_MUSCLES)})")
                if e.get("exercise") == "anatomy-focus" and "primaryMuscle" not in e:
                    errs.append(f"escena {i}: anatomy-focus necesita \"primaryMuscle\"")
                combo = muscle3d_combo(e)
                if combo in combos_here:
                    errs.append(f"escena {i}: muscle3d repite {combo} dentro del vídeo: cambia el ángulo o el encuadre")
                combos_here.add(combo)
                if combo in recent:
                    errs.append(f"escena {i}: muscle3d {combo} ya salió en {recent[combo]}: cambia cameraAngle o framing (regla anti-repetición)")
            if e.get("look") not in (None, "toon"):
                errs.append(f"escena {i}: {e['k']} \"look\" \"{e.get('look')}\" no existe (usa \"toon\" o quítalo)")
            if "actor" in e:
                a = e["actor"]
                pos = a.get("pos") if isinstance(a, dict) else None
                if not (isinstance(pos, list) and len(pos) == 3 and all(isinstance(v, (int, float)) for v in pos)):
                    errs.append(f"escena {i}: {e['k']} \"actor\" necesita \"pos\": [x, y, z] (y = altura del suelo 3D)")
                elif isinstance(a.get("kind"), str) and a["kind"] in ("gym", "gta") and not g["channel"].startswith(a["kind"]):
                    errs.append(f"escena {i}: actor con la mascota de otro canal (\"kind\": \"{a['kind']}\")")
            if e["k"] in DATA3D:
                errs += check_data3d(i, e)
            if e["k"] == "spin3d":
                ok = ("dumbbell", "pill") if gym else ("box", "coin")
                if e.get("obj", "dumbbell") not in ok:
                    errs.append(f"escena {i}: spin3d \"{e.get('obj', 'dumbbell')}\" no es de este canal: usa {' o '.join(ok)}")
    # "style": "visual" (04/12/2026; 06/12/2026: 2–3 key 3D scenes, never two in a row, with varied 2D motion between),
    # characters only in the hook, the close and ONE short mid appearance (`peek` or an `actor` inside a 3D scene)
    if g.get("style") == "visual":
        scenes = g["scenes"]
        last = len(scenes) - 1
        mid_shots = [i for i, sc in enumerate(scenes) if 0 < i < last and has_character(sc.get("show", {}))]
        if mid_shots:
            errs.append(f"estilo visual: personajes en escenas del medio ({', '.join(map(str, mid_shots))}): solo gancho y cierre; en medio, una aparición corta con `peek` o con `actor` dentro de una escena 3D")
        mids = []
        for i, sc in enumerate(scenes):
            for e in sc.get("show", {}).get("els", []):
                if isinstance(e, dict) and (e.get("k") == "peek" or (e.get("k") in THREE_D and e.get("actor"))):
                    mids.append(i)
        if len(mids) > 1:
            errs.append(f"estilo visual: {len(mids)} apariciones cortas de personajes (escenas {', '.join(map(str, mids))}): máximo 1 (`peek` o `actor`)")
        # 06/12/2026 (usuario): 2–3 escenas 3D clave (no 4–6), alternadas con `motion` 2D variadas
        if not (2 <= n3d <= 3):
            errs.append(f"estilo visual: {n3d} escenas 3D: pon 2 o 3 escenas 3D clave (06/12/2026) y el resto `motion` 2D variadas (trial, rain, chart, ring, versus, count...) o capturas oficiales")
        prev3 = False
        kinds2d = set()
        for i, sc in enumerate(scenes):
            sh = sc.get("show", {})
            is3 = any(isinstance(e, dict) and e.get("k") in THREE_D for e in sh.get("els", []))
            if is3 and prev3:
                errs.append(f"escena {i}: dos escenas 3D seguidas: alterna con una `motion` 2D o una captura (06/12/2026)")
            prev3 = is3
            if 0 < i < last and not is3 and sh.get("type") == "motion":
                kinds2d |= {e.get("k") for e in sh.get("els", []) if isinstance(e, dict) and e.get("k") not in ("title", "peek", None)}
        if n3d and len(kinds2d) < 2:
            errs.append(f"estilo visual: las escenas `motion` 2D del medio usan {len(kinds2d)} tipo(s) de animación ({', '.join(sorted(kinds2d)) or 'ninguno'}): usa al menos 2 distintos (trial, rain, chart, ring, versus, count, stamp...)")
        # anti-clones: ni la misma secuencia 3D que el vídeo anterior, ni la misma combinación principal de
        # muscle3d / gta3d que alguno de los 3 anteriores del canal
        recent = recent_guiones(g["channel"], vdir)
        here_seq, (here_mus, here_gta) = seq3d(g), main3d(g)
        if recent and here_seq and here_seq == seq3d(recent[0][1]):
            errs.append(f"anti-clones: misma secuencia 3D ({' → '.join(here_seq)}) que el vídeo anterior ({recent[0][0]}): cambia el orden o los elementos")
        for name, gg in recent:
            mus, gta = main3d(gg)
            if here_mus and here_mus == mus:
                errs.append(f"anti-clones: muscle3d con la misma combinación principal ({' | '.join(here_mus)}) que {name}: cambia el ejercicio, el músculo o el ángulo")
            if here_gta and here_gta == gta:
                errs.append(f"anti-clones: gta3d con los mismos modos ({' | '.join(here_gta)}) que {name}: cambia de modo, combina otro o cuéntalo en 2D")
    elif n3d > 2:
        errs.append(f"{n3d} escenas con 3D: máximo 2 por vídeo (el 3D es un acento y alarga el render; con \"style\": \"visual\", 2 o 3)")
    if errs:
        print("ERROR de colocación:\n  " + "\n  ".join(errs))
        sys.exit(2)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video", help="carpeta del vídeo, p. ej. videos/gym-es/001-proteina-30g")
    ap.add_argument("--stills", action="store_true", help="solo fotogramas clave para revisar")
    ap.add_argument("--voz", default="edge", choices=["edge", "elevenlabs"])
    ap.add_argument("--gastar", action="store_true", help="confirma el gasto de créditos de ElevenLabs")
    a = ap.parse_args()

    load_env()
    refresh_path()
    vdir = os.path.abspath(os.path.join(ROOT, a.video)) if not os.path.isabs(a.video) else a.video
    g = json.load(open(os.path.join(vdir, "guion.json"), encoding="utf-8"))
    check_layout(g, vdir)
    ch = json.load(open(os.path.join(ROOT, "channels", g["channel"] + ".json"), encoding="utf-8"))
    slug = os.path.basename(vdir.rstrip("\\/"))
    outdir = os.path.join(ROOT, "out", g["channel"], slug)
    os.makedirs(outdir, exist_ok=True)

    sync()
    build_rel = f"_build/{g['channel']}-{slug}"
    build = os.path.join(SHORT, "public", *build_rel.split("/"))
    shutil.rmtree(build, ignore_errors=True)

    # 1) voice
    texts = [s["say"] for s in g["scenes"]]
    words = speak(texts, a.voz, ch["voice"][a.voz], build, allow_spend=a.gastar)

    # 2) timing
    scenes, cur = [], 0
    for i, (s, w) in enumerate(zip(g["scenes"], words)):
        dur = LEAD + math.ceil((w[-1]["end"] + s.get("tail", TAIL)) * FPS)
        scenes.append({"say": s["say"], "show": s["show"], "words": w, "audio": f"{build_rel}/s{i}.mp3", "from": cur, "dur": dur})
        print(f"  [{i}] {dur / FPS:4.1f}s  {s['show']['type']:7} {s['say']}")
        cur += dur
    total = cur
    lo, hi = ch.get("format", {}).get("seconds", [30, 40])
    print(f"TOTAL {total / FPS:.1f} s" + ("" if lo <= total / FPS <= hi else f"   <-- fuera de {lo}-{hi} s"))

    # 3) music (original, synthesized)
    m = ch.get("music", {})
    seed = int(hashlib.md5(slug.encode()).hexdigest()[:8], 16)
    make_track(total / FPS, m.get("bpm", 110), m.get("root", 57), m.get("mood", "energetic"), seed, os.path.join(build, "music.wav"))

    props = {
        "channel": {k: ch[k] for k in ("id", "name", "lang", "colors", "mascot", "follow", "scenery") if k in ch},
        "scenes": scenes,
        "total": total,
        "music": f"{build_rel}/music.wav",
        "subs": g.get("subs", []),
        "lead": LEAD,
    }
    props_path = os.path.join(SHORT, "out", "props.json")
    os.makedirs(os.path.dirname(props_path), exist_ok=True)
    json.dump(props, open(props_path, "w", encoding="utf-8"), ensure_ascii=False)

    if a.stills:
        frames = [2] + [s["from"] + s["dur"] - 14 for s in scenes] + [total - 1]
        # also the middle of every motion scene, where the animated elements are mid-way (02/12/2026)
        frames = sorted(set(frames + [s["from"] + s["dur"] // 2 for s in scenes if s["show"]["type"] == "motion"]))
        sdir = os.path.join(SHORT, "out", "stills")
        shutil.rmtree(sdir, ignore_errors=True)
        metodo = isinstance(g.get("direccion"), dict)
        if metodo:
            # método (10/12/2026): además, hoja de contacto con un fotograma cada 0,5 s y el momento clave a 1080x1920
            hoja = list(range(2, total - 1, FPS // 2))
            m = g["direccion"].get("momento") or {}
            mf = None
            if isinstance(m.get("escena"), int) and 0 <= m["escena"] < len(scenes):
                sc_m = scenes[m["escena"]]
                w_, _, nth = str(m.get("at", "")).partition("#")
                hits = [w for w in sc_m["words"] if _plain(re.sub(r"[^\w]", "", w["text"])) == _plain(w_)]
                k = int(nth) - 1 if nth.isdigit() else 0
                if len(hits) > k:
                    mf = min(sc_m["from"] + sc_m["dur"] - 1, sc_m["from"] + LEAD + round(hits[k]["start"] * FPS) + 12)
            hdir, mdir = os.path.join(SHORT, "out", "stills_hoja"), os.path.join(SHORT, "out", "stills_momento")
            for dd in (hdir, mdir):
                shutil.rmtree(dd, ignore_errors=True)
            jobs = [{"mode": "stills", "props": props_path, "out": sdir, "frames": ",".join(map(str, frames))},
                    {"mode": "stills", "props": props_path, "out": hdir, "frames": ",".join(map(str, hoja)), "scale": 0.25}]
            if mf is not None:
                jobs.append({"mode": "stills", "props": props_path, "out": mdir, "frames": str(mf), "scale": 1})
            jobs_path = os.path.join(SHORT, "out", "stills_jobs.json")
            json.dump(jobs, open(jobs_path, "w", encoding="utf-8"))
            render_node(f'batch "{jobs_path}"')
            os.remove(jobs_path)
        else:
            render_node(f'stills "{props_path}" "{sdir}" {",".join(map(str, frames))}')
        cols = 6
        rows = math.ceil(len(frames) / cols)
        sheet = os.path.join(outdir, "fotogramas.png")
        # contact sheet with PIL: ffmpeg's tile filter dropped frames when the last row was not full (04/12/2026)
        from PIL import Image
        shots = [Image.open(os.path.join(sdir, f)).convert("RGB") for f in sorted(os.listdir(sdir)) if f.endswith(".png")]
        tw = 360
        th = round(shots[0].height * tw / shots[0].width)
        cols = min(cols, len(shots))
        board = Image.new("RGB", (cols * tw + (cols - 1) * 8, rows * th + (rows - 1) * 8), (0x22, 0x22, 0x22))
        for i, im in enumerate(shots):
            board.paste(im.resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 8), (i // cols) * (th + 8)))
        board.save(sheet)
        shutil.rmtree(sdir, ignore_errors=True)
        print(f"OK fotogramas: {sheet}")
        if metodo:
            from PIL import ImageDraw
            hs = [Image.open(os.path.join(hdir, f)).convert("RGB") for f in sorted(os.listdir(hdir)) if f.endswith(".png")]
            if hs:
                tw2, c2 = 180, 10
                th2 = round(hs[0].height * tw2 / hs[0].width)
                r2 = math.ceil(len(hs) / c2)
                hb = Image.new("RGB", (c2 * tw2 + (c2 - 1) * 4, r2 * (th2 + 22) + (r2 - 1) * 4), (0x22, 0x22, 0x22))
                dr = ImageDraw.Draw(hb)
                for i, im in enumerate(hs):
                    x0, y0 = (i % c2) * (tw2 + 4), (i // c2) * (th2 + 26)
                    hb.paste(im.resize((tw2, th2), Image.LANCZOS), (x0, y0 + 22))
                    dr.text((x0 + 4, y0 + 4), f"{hoja[i] / FPS:.1f} s", fill=(235, 235, 235))
                hpath = os.path.join(outdir, "hoja.png")
                hb.save(hpath)
                print(f"OK hoja de contacto (cada 0,5 s): {hpath}")
            ms = [f for f in sorted(os.listdir(mdir)) if f.endswith(".png")] if os.path.isdir(mdir) else []
            if ms:
                mpath = os.path.join(outdir, "momento.png")
                shutil.copy(os.path.join(mdir, ms[0]), mpath)
                print(f"OK momento clave ({mf / FPS:.1f} s): {mpath}")
            else:
                print("AVISO: no se encontró la palabra del momento clave en la locución; no hay momento.png")
            for dd in (hdir, mdir):
                shutil.rmtree(dd, ignore_errors=True)
        return

    tmp = os.path.join(SHORT, "out", "_render.mp4")
    final = os.path.join(outdir, f"{slug}.mp4")
    try:
        render_node(f'video "{props_path}" "{tmp}"')
        run(f'ffmpeg -v error -y -i "{tmp}" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 "{final}"')
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    r = subprocess.run(f'ffmpeg -hide_banner -i "{final}" -af ebur128 -vn -f null -', shell=True, capture_output=True, text=True, encoding="utf-8", errors="replace")
    lufs = [l.strip() for l in r.stderr.splitlines() if l.strip().startswith("I:")]
    print(f"OK {final} | {total / FPS:.1f} s | {lufs[-1] if lufs else '?'} | voz: {a.voz}")


if __name__ == "__main__":
    main()
