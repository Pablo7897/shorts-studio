"""Guardián del repositorio PÚBLICO: falla si algo confidencial va a subir.

Uso (desde la carpeta del proyecto):
    python tools/check_publico.py            # revisa lo que git subiría (trackeado + nuevo no ignorado)
    python tools/check_publico.py --staged   # solo lo que está en el índice (antes de un commit)

Comprueba cada archivo:
  1. Ruta: nada de .env*, *secret*, *token*, *credential*, chrome*, cookies*, historial.md, registro/, out/,
     node_modules/, copias .bak*, privado/ ni archivos de más de 5 MB.
  2. Contenido: rutas de usuario de Windows/macOS/Linux, correos, IDs de canal de YouTube (UC + 22), claves de
     Google (AIza…), tokens OAuth (ya29.…), tokens de GitHub, claves de ElevenLabs (sk_…), claves privadas y
     asignaciones del tipo api_key = "…".
  3. Patrones propios (nombre, usuario, handles…): una expresión regular por línea en privado/patrones.txt, que
     NO se sube (así este script público no revela qué busca).
No imprime los valores encontrados, solo archivo, línea y regla. Sale con código 1 si encuentra algo.
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_BYTES = 5 * 1024 * 1024

RUTAS_PROHIBIDAS = [
    (r"(^|/)\.env", ".env*"),
    (r"secret", "*secret*"),
    (r"token", "*token*"),
    (r"credential", "*credential*"),
    (r"(^|/)chrome", "chrome*"),
    (r"(^|/)cookies", "cookies*"),
    (r"(^|/)historial\.md$", "historial.md"),
    (r"(^|/)registro/", "registro/"),
    (r"(^|/)out/", "out/"),
    (r"(^|/)node_modules/", "node_modules/"),
    (r"\.bak", "copia .bak"),
    (r"(^|/)privado/", "privado/"),
]

CONTENIDO = [
    (r"[A-Za-z]:\\\\?Users\\\\?[^\\\s\"'`]+", "ruta de usuario de Windows"),
    (r"/(Users|home)/[a-z][\w.-]+/", "ruta de usuario de macOS/Linux"),
    (r"[\w.+-]+@(?!users\.noreply\.github\.com|anthropic\.com|example\.(com|org))[\w-]+\.[\w.]+", "correo electrónico"),
    (r"\bUC[0-9A-Za-z_-]{22}\b", "ID de canal de YouTube"),
    (r"AIza[0-9A-Za-z_-]{35}", "clave de API de Google"),
    (r"ya29\.[0-9A-Za-z_-]{20,}", "token OAuth de Google"),
    (r"\bgh[pousr]_[A-Za-z0-9]{36,}", "token de GitHub"),
    (r"\bsk_[a-f0-9]{32,}", "clave de ElevenLabs"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "clave privada"),
    (r"\"(refresh_token|access_token|client_secret)\"\s*:\s*\"[^\"]{8,}\"", "credencial OAuth en JSON"),
    (r"(?i)\b(api[_-]?key|secret|password|passwd|token)\b\s*[:=]\s*['\"][^'\"\s]{12,}['\"]", "secreto asignado en código"),
]
# líneas que contienen una de estas marcas se ignoran (p. ej. las propias reglas de arriba)
PERMITIDO = "check_publico: permitido"


def archivos(staged):
    cmd = ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"] if staged else ["git", "ls-files", "--cached", "--others", "--exclude-standard"]
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit(f"git no responde: {r.stderr.strip()}")
    return [l for l in r.stdout.splitlines() if l.strip()]


def propios():
    p = os.path.join(ROOT, "privado", "patrones.txt")
    if not os.path.exists(p):
        return []
    out = []
    for l in open(p, encoding="utf-8"):
        l = l.strip()
        if l and not l.startswith("#"):
            out.append((l, "dato personal (privado/patrones.txt)"))
    return out


def main():
    staged = "--staged" in sys.argv
    lista = archivos(staged)
    reglas = [(re.compile(p), n) for p, n in CONTENIDO] + [(re.compile(p, re.I), n) for p, n in propios()]
    fallos = []
    yo = os.path.relpath(os.path.abspath(__file__), ROOT).replace("\\", "/")
    for f in lista:
        fl = f.replace("\\", "/").lower()
        for pat, nombre in RUTAS_PROHIBIDAS:
            if re.search(pat, fl):
                fallos.append(f"{f}: ruta prohibida ({nombre})")
        path = os.path.join(ROOT, f)
        if not os.path.isfile(path):
            continue
        if os.path.getsize(path) > MAX_BYTES:
            fallos.append(f"{f}: pesa más de 5 MB")
            continue
        try:
            texto = open(path, encoding="utf-8").read()
        except (UnicodeDecodeError, OSError):
            continue  # binario: ya lo filtra .gitignore por extensión
        for n, linea in enumerate(texto.splitlines(), 1):
            if PERMITIDO in linea or (f == yo and n < 70):
                continue
            for rx, nombre in reglas:
                if rx.search(linea):
                    fallos.append(f"{f}:{n}: {nombre}")
    if fallos:
        print("NO SUBIR: hay información que no puede ir a un repositorio público:")
        for x in fallos:
            print("  -", x)
        print("Quítala (muévela a privado/ o a .env) y vuelve a comprobar. No se ha subido nada.")
        sys.exit(1)
    print(f"OK: {len(lista)} archivos revisados, nada confidencial.")


if __name__ == "__main__":
    main()
