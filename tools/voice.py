"""Voice generation with word timestamps.

Two providers:
- edge: free Microsoft Edge voices (for drafts and tests).
- elevenlabs: paid; only runs when the caller passes allow_spend=True.

Each clip is cached by (provider, voice, settings, text) in %LOCALAPPDATA%\\shorts_studio\\voice,
outside the project and OneDrive, so re-rendering never pays twice for the same sentence.
"""
import asyncio, base64, hashlib, json, os, re, shutil, urllib.request, urllib.error

import budget

CACHE = os.path.join(os.environ.get("LOCALAPPDATA", os.path.expanduser("~")), "shorts_studio", "voice")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_env():
    path = os.path.join(ROOT, ".env")
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def _key(provider, cfg, text, context):
    blob = json.dumps([provider, cfg, text, context], ensure_ascii=False, sort_keys=True)
    return hashlib.sha1(blob.encode("utf-8")).hexdigest()[:16]


# ---------- edge ----------
async def _edge(text, cfg, mp3):
    import edge_tts
    voice = cfg["voice"]
    # Si la voz Multilingual falla (NoAudioReceived), usa la misma voz sin "Multilingual" (28/11/2026)
    voices = [voice] + ([voice.replace("MultilingualNeural", "Neural")] if "MultilingualNeural" in voice else [])
    for i, v in enumerate(voices):
        words = []
        try:
            with open(mp3, "wb") as f:
                comm = edge_tts.Communicate(text, v, rate=cfg.get("rate", "+0%"), boundary="WordBoundary")
                async for ch in comm.stream():
                    if ch["type"] == "audio":
                        f.write(ch["data"])
                    elif ch["type"] == "WordBoundary":
                        s = ch["offset"] / 1e7
                        words.append({"text": ch["text"], "start": round(s, 3), "end": round(s + ch["duration"] / 1e7, 3)})
            return words
        except edge_tts.exceptions.NoAudioReceived:
            if i == len(voices) - 1:
                raise
    return words


# ---------- elevenlabs ----------
def _eleven(text, cfg, mp3, prev_text, next_text):
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        raise SystemExit("Falta ELEVENLABS_API_KEY en .env")
    if not cfg.get("voice_id"):
        raise SystemExit("El canal no tiene voice_id de ElevenLabs configurado")
    body = {"text": text, "model_id": cfg.get("model", "eleven_multilingual_v2")}
    if cfg.get("settings"):
        body["voice_settings"] = cfg["settings"]
    if prev_text:
        body["previous_text"] = prev_text
    if next_text:
        body["next_text"] = next_text
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voice_id']}/with-timestamps?output_format=mp3_44100_128"
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"),
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    try:
        res = json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as e:
        raise SystemExit(f"ElevenLabs error {e.code}: {e.read().decode('utf-8', 'replace')[:300]}")
    open(mp3, "wb").write(base64.b64decode(res["audio_base64"]))
    al = res.get("normalized_alignment") or res["alignment"]
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    words, cur = [], None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            cur = None
            continue
        if cur is None:
            cur = {"text": "", "start": s, "end": e}
            words.append(cur)
        cur["text"] += c
        cur["end"] = e
    out = []
    for w in words:
        t = re.sub(r"^[^\w]+|[^\w]+$", "", w["text"])  # strip punctuation, keep accents
        if t:
            out.append({"text": t, "start": round(w["start"], 3), "end": round(w["end"], 3)})
    return out


def speak(texts, provider, cfg, outdir, allow_spend=False):
    """Generate one clip per text into outdir/s<i>.mp3. Returns list of word lists."""
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(outdir, exist_ok=True)
    plan = []
    for i, t in enumerate(texts):
        ctx = [texts[i - 1] if i else "", texts[i + 1] if i + 1 < len(texts) else ""] if provider == "elevenlabs" else []
        plan.append((i, t, ctx, _key(provider, cfg, t, ctx)))
    missing = [p for p in plan if not os.path.exists(os.path.join(CACHE, p[3] + ".json"))]
    if provider == "elevenlabs" and missing:
        chars = sum(len(p[1]) for p in missing)
        if not allow_spend:
            raise SystemExit(f"ElevenLabs: hay que generar {len(missing)} frases ({chars} caracteres, aprox. {chars} créditos). "
                             f"No se ha gastado nada. Repite con --gastar para confirmarlo.")
        budget.check("elevenlabs", chars)  # stops here if the monthly cap would be passed
        print(f"ElevenLabs: generando {len(missing)} frases, {chars} caracteres")
    result = []
    for i, t, ctx, k in plan:
        mp3c, jsc = os.path.join(CACHE, k + ".mp3"), os.path.join(CACHE, k + ".json")
        if not os.path.exists(jsc):
            if provider == "edge":
                # the free Edge service fails now and then: retry a few times
                for attempt in range(5):
                    try:
                        words = asyncio.run(_edge(t, cfg, mp3c))
                        if words:
                            break
                    except Exception as e:
                        if attempt == 4:
                            raise
                        print(f"  voz edge: reintento {attempt + 1} ({type(e).__name__})")
                    import time
                    time.sleep(3 + attempt * 4)
            elif provider == "elevenlabs":
                words = _eleven(t, cfg, mp3c, *ctx)
                budget.record("elevenlabs", len(t))
            else:
                raise SystemExit(f"Proveedor de voz desconocido: {provider}")
            if not words:
                raise SystemExit(f"La voz no devolvió tiempos para: {t}")
            json.dump(words, open(jsc, "w", encoding="utf-8"), ensure_ascii=False)
        shutil.copyfile(mp3c, os.path.join(outdir, f"s{i}.mp3"))
        result.append(json.load(open(jsc, encoding="utf-8")))
    return result
