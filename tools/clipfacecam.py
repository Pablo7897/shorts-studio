"""Vertical streamer clip (1080x1920) with the webcam on top and the gameplay below.

usage:  python tools/clipfacecam.py videos/tiktok-clips/001-tigers/clip.json
spec (clip.json):
  source, from, to          source video (relative to shorts_studio/) and the part to use, in seconds
  face: [x, y, w, h]        webcam crop in the source
  game: [x, y, w, h]        gameplay crop in the source
  title                     list of lines; wrap a word in *stars* to colour it
  link                      always on screen
  cta: {at, text}           call to action from `at` to the end (final timeline)
  subs: [{at, to, text, hi?}]  final timeline, in seconds
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FACE_H = 1080, 1920, 620
ACCENT, ACCENT2 = "#FF3D6E", "#C9A7FF"


def color(hex_rgb):
    h = hex_rgb.lstrip("#")
    return f"&H00{h[4:6]}{h[2:4]}{h[0:2]}".upper()


def ts(t):
    h, rem = divmod(max(t, 0), 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def title_text(lines):
    out = []
    for line in lines:
        parts = line.split("*")
        out.append("".join(f"{{\\c{color(ACCENT)}}}{p}{{\\c&HFFFFFF&}}" if i % 2 else p for i, p in enumerate(parts)))
    return "\\N".join(out)


def build(spec_path):
    spec = json.load(open(spec_path, encoding="utf-8"))
    out = os.path.join(ROOT, spec["out"])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    dur = spec["to"] - spec["from"]
    style = ("Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
             "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding")
    ass = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 0", "",
        "[V4+ Styles]", style,
        "Style: Title,Impact,88,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,7,3,8,60,60,70,1",
        "Style: Sub,Impact,86,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,7,3,8,60,170,1090,1",
        f"Style: Link,Arial,40,{color(ACCENT2)},&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,4,0,8,60,170,1395,1",
        "Style: Cta,Impact,62,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,5,2,8,60,170,1305,1",
        "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        f"Dialogue: 1,{ts(0)},{ts(dur)},Title,,0,0,0,,{{\\fad(120,0)}}{title_text(spec['title'])}",
        f"Dialogue: 1,{ts(0)},{ts(dur)},Link,,0,0,0,,{spec['link']}",
    ]
    if spec.get("cta"):
        ass.append(f"Dialogue: 2,{ts(spec['cta']['at'])},{ts(dur)},Cta,,0,0,0,,{{\\fad(120,0)}}{spec['cta']['text']}")
    for s in spec["subs"]:
        txt = s["text"].upper()
        if s.get("hi"):
            txt = f"{{\\c{color(ACCENT)}}}{txt}"
        ass.append(f"Dialogue: 3,{ts(s['at'])},{ts(min(s['to'], dur))},Sub,,0,0,0,,{{\\fscx82\\fscy82\\t(0,90,\\fscx100\\fscy100)}}{txt}")
    ass_path = os.path.splitext(out)[0] + "_overlay.ass"
    open(ass_path, "w", encoding="utf-8").write("\n".join(ass) + "\n")

    fx, fy, fw, fh = spec["face"]
    gx, gy, gw, gh = spec["game"]
    ass_arg = ass_path.replace("\\", "/").replace(":", "\\:")
    vf = (f"[0:v]fps=30,split=2[a][b];"
          f"[a]crop={fw}:{fh}:{fx}:{fy},scale={W}:{FACE_H}:flags=lanczos,unsharp=5:5:0.6[face];"
          f"[b]crop={gw}:{gh}:{gx}:{gy},scale={W}:{H - FACE_H}:flags=lanczos[game];"
          f"[face][game]vstack,drawbox=x=0:y={FACE_H - 4}:w={W}:h=8:color={ACCENT}:t=fill,"
          f"subtitles='{ass_arg}'[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(spec["from"]), "-to", str(spec["to"]),
                    "-i", os.path.join(ROOT, spec["source"]), "-filter_complex", vf, "-map", "[v]", "-map", "0:a",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:v", "libx264", "-crf", "19",
                    "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", out], check=True)
    print(f"ok {out} ({dur:.1f} s)")


if __name__ == "__main__":
    build(sys.argv[1])
