"""Channel artwork: profile picture (800x800) and banner (2560x1440) drawn with the channel's mascot.

usage (from the project folder):
  python tools/brand.py gym-es

Reads channels/<canal>.json (the "brand" block: title, tagline, env, pose) and writes
out/<canal>/marca/avatar.png and banner.png.

Channels without mascot (stories-es / stories-en, 06/12/2026): the brand block has "scenes3d" (named story3d
elements, same fields as in guion.json) and "art" ({avatar: <name>, panels: [<name>, ...], avatarY}). Those scenes
are rendered first at full size with the story3d engine (frame 90) and the banner/avatar are built from them.
"""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from make import SHORT, refresh_path, render_node, sync  # noqa: E402


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    cid = sys.argv[1]
    ch = json.load(open(os.path.join(ROOT, "channels", f"{cid}.json"), encoding="utf-8"))
    b = ch.get("brand", {})
    props = {
        "channel": {k: ch[k] for k in ("id", "name", "lang", "colors", "mascot", "follow", "scenery") if k in ch},
        "title": b.get("title", ch["name"]),
        "tagline": b.get("tagline", ""),
        "env": b.get("env"),
        "pose": b.get("pose", "flex"),
    }
    refresh_path()
    sync()
    os.makedirs(os.path.join(SHORT, "out"), exist_ok=True)
    art_dir = None
    if b.get("scenes3d") and b.get("art"):
        art_rel = f"_build/brand-{cid}"
        art_dir = os.path.join(SHORT, "public", *art_rel.split("/"))
        shutil.rmtree(art_dir, ignore_errors=True)
        os.makedirs(art_dir)
        jobs = []
        for name, el in b["scenes3d"].items():
            # a silent one-scene Short; the voice file is not needed for a still
            sc = {"say": "", "show": {"type": "motion", "bg": "dots", "cam": {"z0": 1, "z1": 1}, "els": [el]},
                  "words": [{"text": " ", "start": 0, "end": 3.5}], "audio": "", "from": 0, "dur": 130}
            sp = {**{k: props[k] for k in ("channel",)}, "scenes": [sc], "total": 130, "music": None, "subs": [], "lead": 4}
            pj = os.path.join(SHORT, "out", f"brand-{name}.json")
            json.dump(sp, open(pj, "w", encoding="utf-8"), ensure_ascii=False)
            jobs.append({"mode": "stills", "props": pj, "out": os.path.join(art_dir, name), "frames": "90", "scale": 1})
        jp = os.path.join(SHORT, "out", "brand-jobs.json")
        json.dump(jobs, open(jp, "w", encoding="utf-8"))
        render_node(f'batch "{jp}"', quiet=True)
        a = b["art"]
        props["art"] = {"avatar": f"{art_rel}/{a['avatar']}/f000.png", "panels": [f"{art_rel}/{p}/f000.png" for p in a["panels"]], "avatarY": a.get("avatarY", 260)}
    pp = os.path.join(SHORT, "out", "brand-props.json")
    json.dump(props, open(pp, "w", encoding="utf-8"), ensure_ascii=False)
    tmp = os.path.join(SHORT, "out", "brand")
    render_node(f'brand "{pp}" "{tmp}"', quiet=True)
    dest = os.path.join(ROOT, "out", cid, "marca")
    os.makedirs(dest, exist_ok=True)
    for f in ("avatar.png", "banner.png"):
        shutil.copyfile(os.path.join(tmp, f), os.path.join(dest, f))
    if art_dir:
        shutil.rmtree(art_dir, ignore_errors=True)
    print("OK marca:", dest)


if __name__ == "__main__":
    main()
