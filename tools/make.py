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



THREE_D = ("bars3d", "spin3d", "map3d", "muscle3d", "gta3d", "story3d", "flow3d", "scale3d", "layers3d", "gauge3d")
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
# story3d kit (src/scenes3d/StoryProps.tsx, 05/12/2026)
STORY_TYPES = {"person", "block", "deck", "pier", "joint", "arrow", "balance", "ruler", "sun", "thermo", "car", "train", "plane", "model"}
STORY_GEAR = {"none", "helmet", "coat", "pilot"}
STORY_FACES = {"happy", "surprised", "worried", "focused"}
STORY_POSES = {"idle", "point", "raise", "cheer", "think", "shrug", "hold", "neutral", "pensando", "sorprendido", "senalando", "caminando"}
# story3d v2 (08/12/2026): escenarios, planos y roles (src/scenes3d/storyV2.ts, StorySets.tsx, StoryProps.tsx)
STORY_ESCENARIOS = {"exterior", "interior", "blueprint", "macro"}
STORY_PLANOS = {"general", "detalle", "contrapicado", "travelling"}
STORY_ROLES = {"ingeniero", "cientifico", "piloto", "civil"}
STORY_FALLBACK = {"block", "pier", "car", "train", "plane", "none"}
MIN_ESCENARIOS, MIN_PLANOS = 2, 3  # por vídeo de stories
STORY_ATMOS = {"day-sky", "sunset-warm", "night-sky", "lab-clean", "studio-dark"}  # 05/12 v2: atmósferas oficiales
STORY_TEXTURES = {"concrete", "stone", "metal", "skin", "asphalt", "soil", "lead", "grass", "paving", "sand", "water", "none"}  # 05/12: texturas procedurales
STORY_SURFACES = {"grid", "grass", "paving", "sand", "concrete"}
STORY_SKIES = {"night", "day", "warm", "cold", "sunset"} | STORY_ATMOS  # `sky` (v1) sigue aceptando los nombres viejos
SUN_OK = {"day-sky", "sunset-warm", "day", "warm", "sunset"}  # con `sun` solo cielos de día o atardecer
# huella de cada pieza móvil en el plano XZ a escala 1: (medio largo, medio ancho, alto)
STORY_FOOT = {"car": (0.85, 0.43, 1.0), "train": (1.6, 0.5, 1.4), "plane": (1.7, 1.7, 0.9)}
PERSON_R, PERSON_H, CLEAR = 0.32, 1.95, 0.25  # radio y alto del muñeco cápsula, holgura mínima
MODELS_DIR = os.path.join(ROOT, "public", "models")
MODELS_FUENTES = os.path.join(MODELS_DIR, "_fuentes.txt")  # archivo | autor | licencia | URL (fuera de git)


def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0


def story_model_foot(o):
    """08/12: huella (medio largo, medio ancho, alto) de un `model` .glb a escala 1. El lado largo va en x (StoryModel.tsx
    lo gira así). Orden: `foot` [largo, ancho, alto] → `length` (ancho ≈ 0,35 del largo) → la del `fallback` → por `height`."""
    f = o.get("foot")
    if isinstance(f, list) and len(f) == 3 and all(_num(v) for v in f):
        return f[0] / 2, f[1] / 2, f[2]
    L = o.get("length")
    if _num(L):
        h = o.get("height")
        return L / 2, L * 0.175, h if _num(h) else L * 0.4
    fb = o.get("fallback", "block")
    if fb in STORY_FOOT:
        return STORY_FOOT[fb]
    if fb == "block":
        w, h, d = o.get("size") or [2, 0.6, 1]
        return w / 2, d / 2, h
    h = o.get("height") if _num(o.get("height")) else 1.6
    return max(0.3, h * 0.3), max(0.3, h * 0.3), h


def _static_gap(p, c, hl, hw, rot):
    """distancias (a lo largo, de lado) del punto p al rectángulo de una pieza quieta en c, girada `rot` grados en y
    (mismo giro que three.js)"""
    r = math.radians(rot or 0)
    dx, dz = p[0] - c[0], p[2] - c[2]
    lx = dx * math.cos(r) - dz * math.sin(r)
    lz = dx * math.sin(r) + dz * math.cos(r)
    return max(0.0, abs(lx) - hl), max(0.0, abs(lz) - hw)


def model_fuentes():
    """{archivo: (autor, licencia, url)} de public/models/_fuentes.txt"""
    out = {}
    if not os.path.exists(MODELS_FUENTES):
        return out
    for l in open(MODELS_FUENTES, encoding="utf-8"):
        l = l.strip()
        if not l or l.startswith("#"):
            continue
        p = [x.strip() for x in l.split("|")]
        if len(p) >= 3 and p[0]:
            out[p[0]] = (p[1], p[2], p[3] if len(p) > 3 else "")
    return out


def check_model_src(src, vdir):
    """08/12: licencia y crédito de un .glb que existe. Devuelve (avisos, errores)."""
    avisos, errs = [], []
    name = src.split("/", 1)[1]
    info = model_fuentes().get(name)
    if not info:
        avisos.append(f"{src} no está en public/models/_fuentes.txt: apunta archivo | autor | licencia | URL antes de publicar")
        return avisos, errs
    autor, lic, _url = info
    L = re.sub(r"[\s_]+", "-", lic.strip().upper())
    if L in ("CC0", "CC0-1.0", "PUBLIC-DOMAIN", "DOMINIO-PUBLICO"):
        return avisos, errs
    if not L.startswith("CC-BY") or re.search(r"-(NC|ND)\b", L):
        errs.append(f"{src}: licencia «{lic}» no permitida (solo CC0 o CC-BY, sin NC ni ND): quita el modelo o cámbialo")
        return avisos, errs
    post = os.path.join(vdir, "post.md") if vdir else None
    if not post or not os.path.exists(post):
        avisos.append(f"{src} es {lic}: el post.md tiene que llevar el crédito «Modelo 3D: {autor} ({lic})»")
    elif autor and autor.lower() not in open(post, encoding="utf-8").read().lower():
        avisos.append(f"{src} es {lic} y el post.md no nombra a «{autor}»: añade «Modelo 3D: {autor} ({lic})»")
    return avisos, errs


def _path(o):
    """puntos de la trayectoria de un objeto: pos y cada `move`"""
    pts = [o.get("pos", [0, 0, 0])]
    for k in o.get("move", []) or []:
        if isinstance(k.get("v"), list) and len(k["v"]) == 3:
            pts.append(k["v"])
    return pts


def _swept(p, a, b, hl, hw):
    """distancias (a lo largo, de lado) del punto p a la franja que barre una pieza de medio largo hl y medio ancho hw
    al ir de a a b (plano XZ). Quieta (a == b): se toma un círculo de radio max(hl, hw)."""
    dx, dz = b[0] - a[0], b[2] - a[2]
    L = math.hypot(dx, dz)
    if L < 1e-6:
        r = math.hypot(p[0] - a[0], p[2] - a[2]) - max(hl, hw)
        return max(0.0, r), max(0.0, r)
    ux, uz = dx / L, dz / L
    s_ = (p[0] - a[0]) * ux + (p[2] - a[2]) * uz          # posición a lo largo del recorrido
    lat = abs(-(p[0] - a[0]) * uz + (p[2] - a[2]) * ux)    # separación lateral
    along = max(0.0, -s_ - hl, s_ - L - hl)                # cuánto queda fuera de la franja por delante o por detrás
    return along, max(0.0, lat - hw)


def _light(c):
    """luminosidad 0..1 de un color #RRGGBB (los nombres accent/accent2/text cuentan como medios)"""
    if not (isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c)):
        return 0.5
    r, g, b = (int(c[k:k + 2], 16) / 255 for k in (1, 3, 5))
    return (max(r, g, b) + min(r, g, b)) / 2


def story_collisions(e):
    """05/12 v2: un vehículo (car, train, plane) o un bloque con `move` no puede cruzar ni quedar a menos de CLEAR de un
    muñeco. Se mira la franja completa que barre la pieza (sin tener en cuenta el tiempo: si la franja pasa por donde está
    el muñeco en algún momento, es choque)."""
    out = []
    objs = e.get("objs", [])
    people = [(j, o) for j, o in enumerate(objs) if o.get("type") == "person"]
    for j, o in enumerate(objs):
        t = o.get("type")
        if t not in STORY_FOOT and t != "model" and not (t == "block" and o.get("move")):
            continue
        sc = o.get("scale", 1)
        if t == "model":
            hl, hw, hh = (v * sc for v in story_model_foot(o))
        elif t == "block":
            w, h, d = (o.get("size") or [2, 0.6, 1])
            hl, hw, hh = w / 2 * sc, d / 2 * sc, h * sc
        else:
            hl, hw, hh = (v * sc for v in STORY_FOOT[t])
        pts = _path(o)
        segs = list(zip(pts, pts[1:])) or [(pts[0], pts[0])]
        y0, y1 = min(a[1] for a in pts), max(a[1] for a in pts) + hh
        for pj, pe in people:
            ps = pe.get("scale", 1)
            r = PERSON_R * ps + CLEAR
            for pp in _path(pe):
                if pp[1] + PERSON_H * ps < y0 or y1 < pp[1]:
                    continue  # a distinta altura (un avión que pasa por encima)
                hitd = None
                for a, b in segs:
                    if t == "model" and len(pts) == 1:  # modelo quieto: su rectángulo girado, no un círculo
                        along, lat = _static_gap(pp, a, hl, hw, o.get("rot", 0))
                    else:
                        along, lat = _swept(pp, a, b, hl, hw)
                    if along < r and lat < r:
                        hitd = round(max(along, lat) - PERSON_R * ps, 2)  # hueco borde a borde (negativo = se atraviesan)
                        break
                if hitd is not None:
                    out.append((j, t, pj, hitd))
                    break
    return out
# 06/12/2026 (usuario): ningún personaje cápsula medio cortado por los bordes del encuadre vertical. Se proyecta el
# muñeco con la misma cámara que el kit (cam: target, dist, yaw, pitch, fov) en cada fotograma clave de cámara y de
# movimiento, ordenados por la palabra de su `at`.
EDGE_NDC = 0.84  # |x| en coordenadas de pantalla (-1..1): más allá, el muñeco toca el margen o los botones de YouTube


def _word_idx(say_words, at):
    """posición aproximada (en palabras) de un `at`: palabra del guion (con #n) o fotograma"""
    if at is None:
        return 0
    if isinstance(at, (int, float)):
        return at / 30 * 2.6
    w, _, nth = str(at).partition("#")
    w, n, c = _plain(w), int(nth) if nth.isdigit() else 1, 0
    for k, t in enumerate(say_words):
        if t == w:
            c += 1
            if c == n:
                return k
    return 0


def _ndc_x(cam, p, aspect):
    """x de pantalla (-1..1) del punto p y si queda delante de la cámara"""
    yaw, pitch = math.radians(cam["yaw"]), math.radians(cam["pitch"])
    t = cam["target"]
    eye = [t[0] + cam["dist"] * math.sin(yaw) * math.cos(pitch), t[1] + cam["dist"] * math.sin(pitch), t[2] + cam["dist"] * math.cos(yaw) * math.cos(pitch)]
    f = [t[k] - eye[k] for k in range(3)]
    fl = math.sqrt(sum(v * v for v in f)) or 1
    f = [v / fl for v in f]
    r = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]  # f × up(0,1,0)
    rl = math.sqrt(sum(v * v for v in r)) or 1
    r = [v / rl for v in r]
    d = [p[k] - eye[k] for k in range(3)]
    z = sum(d[k] * f[k] for k in range(3))
    if z <= 0.05:
        return 0.0, False
    tan_h = math.tan(math.radians(cam["fov"]) / 2) * aspect
    return sum(d[k] * r[k] for k in range(3)) / (z * tan_h), True


def _low_shot(c, eye, lift, dist_k, max_up):
    t = [c["target"][0], c["target"][1] + lift, c["target"][2]]
    d = c["dist"] * dist_k
    s_ = max(-0.95, min(0.95, (eye - t[1]) / d))
    return {**c, "target": t, "dist": d, "pitch": max(-max_up, math.degrees(math.asin(s_)))}


def story_plano_cam(c, plano, escenario, p):
    """misma cámara que planoCam() de src/scenes3d/storyV2.ts (cambia las dos a la vez)"""
    c = {**c, "target": list(c["target"])}
    if escenario == "macro":
        c = _low_shot({**c, "fov": c["fov"] + 8}, 0.18, 0.5, 0.8, 22)
    if plano == "general":
        c = {**c, "dist": c["dist"] * 1.3, "pitch": c["pitch"] + 6}
    elif plano == "detalle":
        c = {**c, "dist": c["dist"] * 0.62, "fov": max(24, c["fov"] - 6)}
    elif plano == "contrapicado" and escenario != "macro":
        c = _low_shot(c, 0.45, 0.8, 0.9, 18)
    elif plano == "travelling":
        q = max(0.0, min(1.0, p))
        sm = q * q * (3 - 2 * q)
        c = {**c, "target": [c["target"][0] - 0.8 + 1.6 * sm, c["target"][1], c["target"][2]], "yaw": c["yaw"] - 14 + 28 * sm}
    if c["target"][1] + c["dist"] * math.sin(math.radians(c["pitch"])) < 0.12:
        c = _low_shot(c, 0.12, 0, 1, 25)
    return c


def story_edge_people(e, say):
    """[(objeto, motivo)] de los muñecos que quedan cortados por un borde lateral o que nunca entran en cuadro"""
    words = re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", _plain(say))
    ck = e.get("cam") or [{}]
    first = ck[0] or {}
    base = {"target": first.get("target", [0, 1, 0]), "dist": first.get("dist", 12), "yaw": first.get("yaw", 20), "pitch": first.get("pitch", 18), "fov": first.get("fov", 38)}
    cams = [(0, dict(base))]
    cur = dict(base)
    for k in sorted(ck[1:], key=lambda k: _word_idx(words, k.get("at"))):
        cur = {**cur, **{f: k[f] for f in ("target", "dist", "yaw", "pitch", "fov") if f in k}}
        cams.append((_word_idx(words, k.get("at")), dict(cur)))
    # v2 (08/12): el plano y el escenario cambian la cámara; travelling se mira al principio y al final de la escena
    nw = max(1, len(words))
    cams = [(ti, story_plano_cam(c, e.get("plano"), e.get("escenario"), ti / nw)) for ti, c in cams]
    if e.get("plano") == "travelling":
        cams += [(ti + 0.001, story_plano_cam(c0, "travelling", e.get("escenario"), 1.0)) for ti, c0 in [(nw - 1, cur)]]
    aspect = 1080 / (e.get("h") or 1920)
    out = []
    for j, o in enumerate(e.get("objs", [])):
        if o.get("type") != "person":
            continue
        sc = o.get("scale", 1)
        ia = _word_idx(words, o.get("at"))
        io = _word_idx(words, o.get("out")) if o.get("out") is not None else 1e9
        moves = sorted(((_word_idx(words, k.get("at")), k["v"]) for k in o.get("move", []) or [] if isinstance(k.get("v"), list) and len(k["v"]) == 3), key=lambda m: m[0])
        times = sorted({ia} | {t for t, _ in cams if ia <= t < io} | {t for t, _ in moves if ia <= t < io})
        cut, seen = None, False
        for t in times:
            cam = [c for ti, c in cams if ti <= t][-1]
            pos = o.get("pos", [0, 0, 0])
            for tm, v in moves:
                if tm <= t:
                    pos = v
            R, H = PERSON_R * sc, PERSON_H * sc
            xs = []
            for dx in (-R, R):
                for dz in (-R, R):
                    for dy in (0, H):
                        nx, front = _ndc_x(cam, [pos[0] + dx, pos[1] + dy, pos[2] + dz], aspect)
                        if front:
                            xs.append(nx)
            if len(xs) < 8:
                continue
            lo, hi = min(xs), max(xs)
            if lo >= -EDGE_NDC and hi <= EDGE_NDC:
                seen = True
            elif hi > -1 and lo < 1:  # en parte dentro y en parte fuera (o pegado al margen)
                cut = cut or (t, lo, hi)
        if cut:
            t, lo, hi = cut
            lado = "derecho" if hi > EDGE_NDC else "izquierdo"
            out.append((j, f"queda cortado por el borde {lado} (x de pantalla {lo:.2f}..{hi:.2f}; máx. ±{EDGE_NDC})" + (f" hacia la palabra {int(t) + 1} de la locución" if t else " al empezar la escena")))
        elif not seen:
            out.append((j, "nunca entra entero en cuadro (fuera del cono visible de la cámara)"))
    return out


STORY_SFX = {"whoosh", "boom", "tick", "pop"}  # public/sfx/*.wav (sintetizados, sin derechos de terceros)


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
            if not g["channel"].startswith("stories") and g.get("style") == "visual":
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
    stories = g["channel"].startswith("stories")
    if stories:
        # micro-story channels (05/12/2026): the WHOLE video happens inside cel-shaded 3D (ToonStage)
        scenes = g["scenes"]
        if not (4 <= len(scenes) <= 6):
            errs.append(f"stories: {len(scenes)} escenas: pon de 4 a 6 (escenas 3D largas y continuas)")
        for i, sc in enumerate(scenes):
            sh = sc.get("show", {})
            els = [e for e in sh.get("els", []) if isinstance(e, dict)]
            d3 = [e for e in els if e.get("k") in THREE_D]
            if sh.get("type") != "motion" or len(d3) != 1:
                errs.append(f"escena {i}: en stories cada escena es una `motion` con UN elemento 3D (story3d)")
            for e in d3:
                if e["k"] != "story3d" and e["k"] not in DATA3D and e.get("look") != "toon":
                    errs.append(f"escena {i}: {e['k']} en stories necesita \"look\": \"toon\" (todo el canal es cel-shaded)")
                if e.get("actor"):
                    errs.append(f"escena {i}: en stories no hay mascota 2D: usa un `person` 3D dentro de story3d")
            for e in els:
                if e.get("k") not in THREE_D and e.get("k") not in ("title",):
                    errs.append(f"escena {i}: {e.get('k')} no se usa en stories (solo story3d y, si hace falta, un `title`)")
    for i, sc in enumerate(g["scenes"]):
        for e in sc.get("show", {}).get("els", []):
            if not (isinstance(e, dict) and e.get("k") == "story3d"):
                continue
            if not stories:
                errs.append(f"escena {i}: story3d solo en los canales stories-*")
            for j, o in enumerate(e.get("objs", [])):
                t = o.get("type")
                if t not in STORY_TYPES:
                    errs.append(f"escena {i}: story3d objeto {j} \"type\": \"{t}\" no existe (usa {', '.join(sorted(STORY_TYPES))})")
                if t == "person":
                    if o.get("gear", "none") not in STORY_GEAR:
                        errs.append(f"escena {i}: person \"gear\" \"{o.get('gear')}\" no existe (usa {', '.join(sorted(STORY_GEAR))})")
                    for f in [o.get("face", "happy")] + [k.get("v") for k in o.get("faces", [])]:
                        if f not in STORY_FACES:
                            errs.append(f"escena {i}: person cara \"{f}\" no existe (usa {', '.join(sorted(STORY_FACES))})")
                    for p in [o.get("pose", "idle")] + [k.get("v") for k in o.get("poses", [])]:
                        if p not in STORY_POSES:
                            errs.append(f"escena {i}: person pose \"{p}\" no existe (usa {', '.join(sorted(STORY_POSES))})")
                    if o.get("rol") is not None and o.get("rol") not in STORY_ROLES:
                        errs.append(f"escena {i}: person \"rol\" \"{o.get('rol')}\" no existe (usa {', '.join(sorted(STORY_ROLES))})")
                if t == "model":
                    src = o.get("src")
                    if not (isinstance(src, str) and re.fullmatch(r"models/[\w.-]+\.glb", src)):
                        errs.append(f"escena {i}: model (objeto {j}) necesita \"src\": \"models/<nombre>.glb\" (archivo en public/models/)")
                    elif not os.path.exists(os.path.join(ROOT, "public", *src.split("/"))):
                        print(f"  aviso: escena {i}: {src} no existe; se dibuja el respaldo \"{o.get('fallback', 'block')}\"")
                    elif src not in models_seen:
                        models_seen.add(src)
                        avisos, merrs = check_model_src(src, vdir)
                        for a_ in avisos:
                            print(f"  aviso: escena {i}: {a_}")
                        errs.extend(f"escena {i}: {m_}" for m_ in merrs)
                    for fld in ("length", "height"):
                        if o.get(fld) is not None and not _num(o.get(fld)):
                            errs.append(f"escena {i}: model (objeto {j}) \"{fld}\" tiene que ser un número > 0")
                    ft = o.get("foot")
                    if ft is not None and not (isinstance(ft, list) and len(ft) == 3 and all(_num(v) for v in ft)):
                        errs.append(f"escena {i}: model (objeto {j}) \"foot\" tiene que ser [largo, ancho, alto] en unidades > 0")
                    if o.get("fallback", "block") not in STORY_FALLBACK:
                        errs.append(f"escena {i}: model \"fallback\" \"{o.get('fallback')}\" no existe (usa {', '.join(sorted(STORY_FALLBACK))})")
                if o.get("texture") is not None and o.get("texture") not in STORY_TEXTURES:
                    errs.append(f"escena {i}: story3d objeto {j} \"texture\": \"{o.get('texture')}\" no existe (usa {', '.join(sorted(STORY_TEXTURES))})")
                pos = o.get("pos", [0, 0, 0])
                if not (isinstance(pos, list) and len(pos) == 3):
                    errs.append(f"escena {i}: story3d objeto {j}: \"pos\" tiene que ser [x, y, z]")
            say_words = set(re.findall(r"[a-z]+", _plain(sc.get("say", ""))))
            for l in e.get("labels", []):
                if not l.get("text") or not (isinstance(l.get("pos"), list) and len(l["pos"]) == 3):
                    errs.append(f"escena {i}: story3d etiqueta sin \"text\" o sin \"pos\" [x, y, z]")
                    continue
                # 05/12: las etiquetas son cifras, unidades o conceptos clave; nunca repiten lo que ya dicen los subtítulos
                txt = str(l["text"])
                words = [w for w in re.findall(r"[a-z]+", _plain(txt)) if len(w) >= 3]
                if not re.search(r"[0-9°%×=+±]", txt) and words and all(w in say_words or w + "s" in say_words or w + "es" in say_words for w in words):
                    errs.append(f"escena {i}: etiqueta \"{txt}\" repite palabras de la locución (ya salen en los subtítulos): usa una cifra, una unidad o un concepto que no se diga")
            if e.get("surface") is not None and e.get("surface") not in STORY_SURFACES:
                errs.append(f"escena {i}: story3d \"surface\": \"{e.get('surface')}\" no existe (usa {', '.join(sorted(STORY_SURFACES))})")
            if e.get("atmosphere") is not None and e.get("sky") is not None:
                errs.append(f"escena {i}: story3d con \"atmosphere\" y \"sky\" a la vez: usa solo \"atmosphere\"")
            field = "atmosphere" if e.get("atmosphere") is not None else "sky"
            sky = e.get(field)
            vals = [sky] if isinstance(sky, str) else [k.get("v") for k in sky] if isinstance(sky, list) else []
            for v in vals:
                if v not in (STORY_ATMOS if field == "atmosphere" else STORY_SKIES):
                    errs.append(f"escena {i}: story3d \"{field}\" \"{v}\" no existe (usa {', '.join(sorted(STORY_ATMOS))})")
            has_sun = any(o.get("type") == "sun" for o in e.get("objs", []))
            # 05/12 v2: un sol solo con cielo de día o de atardecer (sin atmósfera, el kit ya pone day-sky)
            if has_sun and vals and any(v not in SUN_OK for v in vals):
                errs.append(f"escena {i}: story3d con `sun` y {field} {', '.join(v for v in vals if v not in SUN_OK)}: un sol va con \"day-sky\" o \"sunset-warm\"")
            for j, why in story_edge_people(e, sc.get("say", "")):
                errs.append(f"escena {i}: story3d person (objeto {j}) {why}: acércalo al centro (|x| ≤ 1.2 respecto al objetivo de la cámara), abre la cámara (`dist`) o quítalo (personajes cortados en los bordes)")
            for j, t, pj, dd in story_collisions(e):
                que = "atraviesa al" if dd <= 0 else f"pasa a {dd:.2f} del"
                errs.append(f"escena {i}: story3d {t} (objeto {j}) {que} muñeco (objeto {pj}; hueco mínimo {CLEAR}): llévalo por otro carril o páralo antes (choque personaje-vehículo)")
            # 05/12 (usuario): contraste. Un objeto principal claro (avión blanco, piedra o chapa pálida) no va sobre el
            # fondo blanco de lab-clean: usa studio-dark (estudio oscuro) o una atmósfera de cielo
            if "lab-clean" in vals:
                for j, o in enumerate(e.get("objs", [])):
                    t = o.get("type")
                    size = max(o.get("size", [0])) if t == "block" else 3 if t in ("plane", "train") else 0
                    c = o.get("color", "#E9EEF5" if t == "plane" else "#C9D2DF")
                    if size >= 1.5 and _light(c) > 0.7:
                        errs.append(f"escena {i}: story3d {t} (objeto {j}) claro ({c}) sobre lab-clean: falta contraste, usa \"atmosphere\": \"studio-dark\" (fondo oscuro) o una pieza más oscura")
            for f in e.get("sfx", []):
                if f.get("kind", "pop") not in STORY_SFX:
                    errs.append(f"escena {i}: story3d sfx \"{f.get('kind')}\" no existe (usa {', '.join(sorted(STORY_SFX))})")
                if f.get("vol", 0.2) > 0.35:
                    errs.append(f"escena {i}: story3d sfx con \"vol\" > 0.35: los efectos van por debajo de la voz")
            if not e.get("cam"):
                errs.append(f"escena {i}: story3d sin \"cam\" (pon al menos el encuadre inicial)")
            if e.get("escenario") not in STORY_ESCENARIOS:
                errs.append(f"escena {i}: story3d \"escenario\" {e.get('escenario')!r}: pon uno de {', '.join(sorted(STORY_ESCENARIOS))} (v2, 08/12/2026)")
            if e.get("plano") not in STORY_PLANOS:
                errs.append(f"escena {i}: story3d \"plano\" {e.get('plano')!r}: pon uno de {', '.join(sorted(STORY_PLANOS))} (v2, 08/12/2026)")
    if stories:
        # v2 (08/12/2026): variedad real: al menos 2 escenarios y 3 tipos de plano distintos por vídeo
        s3 = [e for sc in g["scenes"] for e in sc.get("show", {}).get("els", []) if isinstance(e, dict) and e.get("k") == "story3d"]
        escs = {e.get("escenario") for e in s3} & STORY_ESCENARIOS
        plns = {e.get("plano") for e in s3} & STORY_PLANOS
        if len(escs) < MIN_ESCENARIOS:
            errs.append(f"stories: {len(escs)} escenario(s) ({', '.join(sorted(escs)) or 'ninguno'}): combina al menos {MIN_ESCENARIOS} (exterior, interior, blueprint, macro)")
        if len(plns) < MIN_PLANOS:
            errs.append(f"stories: {len(plns)} tipo(s) de plano ({', '.join(sorted(plns)) or 'ninguno'}): usa al menos {MIN_PLANOS} distintos (general, detalle, contrapicado, travelling)")
    elif g.get("style") == "visual":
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
    lo, hi = ch.get("format", {}).get("seconds", [30, 40])  # stories-*: 45-55 s (05/12/2026)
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
