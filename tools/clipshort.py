"""Vertical Short from streamer clips (1080x1920): blurred background, the clip in the middle,
a title on top, the streamer credit under the clip and word-timed subtitles. Audio is the clip's own,
mastered to -14 LUFS.

usage:  python tools/clipshort.py videos/gta-es/007-illojuan-borra-gta6/clip.json
spec (clip.json):
  channel, title (list of lines; wrap a word in *stars* to colour it), credit, out,
  parts: [{file, from, to}]           -> cut and joined in order (paths relative to shorts_studio/)
  subs:  [{at, to, text}]             -> times on the final timeline, in seconds
  mute:  [[from, to]]                 -> optional, silences swear words (final timeline)
  comments: [{at, to, text, pose?, face?}] -> optional: the channel mascot appears under the clip and
                                       comments in speech bubbles (no voice, the clip is never covered)
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1080, 1920
CLIP_H = 608  # 1080 wide at 16:9
CLIP_Y = 640
# with the mascot the clip moves up so mascot, bubble and subtitles fit above the Shorts UI (y < 1440)
MASCOT = {"clip_y": 470, "mascotX": 165, "mascotY": 1478, "scale": 0.56, "bubble": {"x": 300, "y": 1168, "w": 620},
          "sub_v": 1372, "sub_l": 300, "sub_r": 150, "sub_size": 70}
SHORT = os.path.join(os.environ["TEMP"], "ss")



def handle(ch):
    """Channel @handle: account data lives in privado/cuentas.json (git-ignored), not in channels/*.json."""
    p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "privado", "cuentas.json")
    try:
        return (json.load(open(p, encoding="utf-8")).get(ch["id"]) or {}).get("handle", "")
    except (OSError, ValueError):
        return ""

def ass_color(hex_rgb, alpha="00"):
    h = hex_rgb.lstrip("#")
    return f"&H{alpha}{h[4:6]}{h[2:4]}{h[0:2]}".upper()


def ts(t):
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def title_ass(lines, accent):
    out = []
    for line in lines:
        parts = line.split("*")
        out.append("".join(
            (f"{{\\c{ass_color(accent)}}}{p}{{\\c&HFFFFFF&}}" if i % 2 else p) for i, p in enumerate(parts)))
    return "\\N".join(out)


def sync():
    """Copy src/, tools/ and public/ to the Remotion work folder (same as make.py)."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import make
    make.refresh_path()
    make.sync()


def build(spec_path):
    spec = json.load(open(spec_path, encoding="utf-8"))
    ch = json.load(open(os.path.join(ROOT, "channels", spec["channel"] + ".json"), encoding="utf-8"))
    col = ch["colors"]
    out = os.path.join(ROOT, spec["out"])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    tmp = os.path.join(os.path.dirname(out), "_tmp")
    os.makedirs(tmp, exist_ok=True)

    # 1) cut and join the parts (re-encoded so the cuts are frame exact)
    cuts = []
    for i, p in enumerate(spec["parts"]):
        c = os.path.join(tmp, f"part{i}.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(p["from"]), "-to", str(p["to"]),
                        "-i", os.path.join(ROOT, p["file"]), "-vf", "fps=30,scale=1920:1080,setsar=1",
                        "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-c:a", "aac", "-ar", "48000", "-ac", "2", c],
                       check=True)
        cuts.append(c)
    joined = os.path.join(tmp, "joined.mp4")
    if len(cuts) == 1:
        joined = cuts[0]
    else:
        lst = os.path.join(tmp, "list.txt")
        open(lst, "w").write("".join(f"file '{c.replace(os.sep, '/')}'\n" for c in cuts))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined],
                       check=True)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", joined],
                               capture_output=True, text=True).stdout.strip())

    comments = spec.get("comments") or []
    clip_y = MASCOT["clip_y"] if comments else CLIP_Y
    sub_v, sub_l, sub_r, sub_size = (MASCOT["sub_v"], MASCOT["sub_l"], MASCOT["sub_r"], MASCOT["sub_size"]) if comments         else (1430, 70, 70, 88)

    # 2) subtitles + title + credit as one ASS file
    accent, accent2 = col["accent"], col["accent2"]
    ass = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 0", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
        "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Title,Impact,92,&H00FFFFFF,&H00FFFFFF,{ass_color(col['bg1'])},&H96000000,0,0,0,0,100,100,1,0,1,7,4,8,60,60,250,1",
        f"Style: Credit,Arial,40,{ass_color(accent2)},&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,3,0,8,60,60,{clip_y + CLIP_H + 22},1",
        f"Style: Sub,Impact,{sub_size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,7,3,8,{sub_l},{sub_r},{sub_v},1",
        f"Style: Handle,Arial,36,{ass_color(col['dim'])},&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,2,0,2,60,60,120,1",
        "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        f"Dialogue: 1,{ts(0)},{ts(dur)},Title,,0,0,0,,{{\\fad(150,0)}}{title_ass(spec['title'], accent)}",
        f"Dialogue: 1,{ts(0)},{ts(dur)},Credit,,0,0,0,,{spec['credit']}",
        f"Dialogue: 1,{ts(0)},{ts(dur)},Handle,,0,0,0,,{handle(ch)}",
    ]
    for s in spec["subs"]:
        txt = s["text"].upper()
        pop = "{\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)}"
        if s.get("hi"):
            txt = f"{{\\c{ass_color(accent)}}}" + txt
        ass.append(f"Dialogue: 2,{ts(s['at'])},{ts(min(s['to'], dur))},Sub,,0,0,0,,{pop}{txt}")
    ass_path = os.path.join(tmp, "overlay.ass")
    open(ass_path, "w", encoding="utf-8").write("\n".join(ass) + "\n")

    # 3) mascot layer (transparent webm rendered by Remotion)
    inputs = ["-i", joined]
    if comments:
        props = {"channel": {"id": ch["id"], "name": ch["name"], "lang": ch["lang"], "colors": col, "mascot": ch["mascot"],
                             "follow": ch.get("follow", "")},
                 "total": int(round(dur * 30)), "comments": comments,
                 "layout": {k: MASCOT[k] for k in ("mascotX", "mascotY", "scale", "bubble")}}
        props_path = os.path.join(tmp, "overlay.json")
        json.dump(props, open(props_path, "w", encoding="utf-8"), ensure_ascii=False)
        webm = os.path.join(tmp, "mascot.webm")
        sync()
        import make
        make.render_node(f'overlay "{props_path}" "{webm}"')
        inputs += ["-c:v", "libvpx", "-i", webm]

    # 4) compose 1080x1920 and master the audio
    ass_arg = ass_path.replace("\\", "/").replace(":", "\\:")
    vf = (f"[0:v]split=2[a][b];"
          f"[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=28:2,eq=brightness=-0.18:saturation=1.2[bg];"
          f"[b]scale={W}:{CLIP_H}[fg];"
          f"[bg][fg]overlay=0:{clip_y},"
          f"drawbox=x=0:y={clip_y - 6}:w={W}:h=6:color={accent}:t=fill,"
          f"drawbox=x=0:y={clip_y + CLIP_H}:w={W}:h=6:color={accent}:t=fill,"
          f"subtitles='{ass_arg}'" + ("[s];[s][1:v]overlay=0:0:format=auto[v]" if comments else "[v]"))
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", vf, "-map", "[v]", "-map", "0:a",
                    "-af", "".join(f"volume=enable='between(t,{a},{b})':volume=0," for a, b in spec.get("mute", []))
                    + "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000",
                    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", "30",
                    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)
    print(f"ok {out} ({dur:.1f} s)")


if __name__ == "__main__":
    build(sys.argv[1])
