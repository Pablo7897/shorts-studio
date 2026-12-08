"""Validación de CI (sin secretos): las reglas de make.py siguen funcionando.

Uso:  python tools/ci_validar.py
- Compila todos los .py de tools/.
- Pasa check_layout de make.py sobre los guiones de tools/ci_guiones/:
    ok-*.json  deben pasar;
    mal-*.json deben fallar, y el error debe contener el texto de su campo "_espera".
No renderiza, no usa voz, red ni claves. Funciona en Windows y en Linux (GitHub Actions).
"""
import contextlib
import glob
import io
import json
import os
import py_compile
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("TEMP", os.environ.get("RUNNER_TEMP") or "/tmp")
sys.path.insert(0, os.path.join(ROOT, "tools"))


def main():
    fallos = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "tools", "*.py"))):
        if os.path.basename(f).startswith("_"):
            continue
        try:
            py_compile.compile(f, doraise=True)
        except py_compile.PyCompileError as e:
            print(f"FALLA compilar {os.path.basename(f)}: {e.msg}")
            fallos += 1
    import make  # noqa: E402
    for f in sorted(glob.glob(os.path.join(ROOT, "tools", "ci_guiones", "*.json"))):
        name = os.path.basename(f)
        g = json.load(open(f, encoding="utf-8"))
        buf = io.StringIO()
        code = 0
        with contextlib.redirect_stdout(buf):
            try:
                make.check_layout(g, None)
            except SystemExit as e:
                code = e.code or 0
        out = buf.getvalue()
        if name.startswith("ok-") and code:
            print(f"FALLA {name}: debía pasar y make.py dice:\n{out}")
            fallos += 1
        elif name.startswith("mal-") and (not code or g.get("_espera", "") not in out):
            print(f"FALLA {name}: debía fallar con «{g.get('_espera')}» y make.py dice: {out.strip() or 'OK'}")
            fallos += 1
        else:
            print(f"ok   {name}")
    if fallos:
        sys.exit(1)
    print("OK: reglas de make.py verificadas")


if __name__ == "__main__":
    main()
