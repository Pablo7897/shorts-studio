"""Monthly spending cap for paid services (today: ElevenLabs).

config.json -> gasto:
  tope_mensual_eur          hard cap in euros for the month (null = no paid service allowed)
  elevenlabs.plan           plan name, for the record (e.g. "Creator")
  elevenlabs.caracteres_mes characters included in the plan each month
  elevenlabs.permitir_exceso allow paying extra once the plan's characters are used up
  elevenlabs.precio_exceso_eur_1k  price per 1000 extra characters

Usage is written to registro/gasto.json per month. When the cap would be passed,
check() stops the run and leaves a note in registro/avisos.log (the daily routine reads it
and tells the user).
"""
import datetime as dt
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEDGER = os.path.join(ROOT, "registro", "gasto.json")
ALERTS = os.path.join(ROOT, "registro", "avisos.log")


def _cfg() -> dict:
    return json.load(open(os.path.join(ROOT, "config.json"), encoding="utf-8")).get("gasto", {})


def _month() -> str:
    return dt.date.today().strftime("%Y-%m")


def _ledger() -> dict:
    return json.load(open(LEDGER, encoding="utf-8")) if os.path.exists(LEDGER) else {}


def _save(led: dict):
    os.makedirs(os.path.dirname(LEDGER), exist_ok=True)
    json.dump(led, open(LEDGER, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def _alert(msg: str):
    os.makedirs(os.path.dirname(ALERTS), exist_ok=True)
    with open(ALERTS, "a", encoding="utf-8") as f:
        f.write(f"{dt.datetime.now().isoformat(timespec='seconds')} TOPE DE GASTO: {msg}\n")


def used(service: str) -> int:
    return _ledger().get(_month(), {}).get(service, 0)


def cost_eur(service: str, chars: int) -> float:
    """Extra money (beyond the plan fee) that `chars` characters this month would cost."""
    c = _cfg().get(service, {})
    over = max(0, chars - int(c.get("caracteres_mes") or 0))
    return over / 1000 * float(c.get("precio_exceso_eur_1k") or 0)


def check(service: str, chars: int):
    g = _cfg()
    c = g.get(service, {})
    cap = g.get("tope_mensual_eur")
    if cap is None:
        raise SystemExit("No hay tope de gasto mensual en config.json (gasto.tope_mensual_eur): no se gasta nada hasta que el usuario lo fije.")
    after = used(service) + chars
    plan = int(c.get("caracteres_mes") or 0)
    if after > plan and not c.get("permitir_exceso"):
        msg = f"{service}: {after} de {plan} caracteres del plan este mes. Sin exceso permitido; se para."
        _alert(msg)
        raise SystemExit(msg)
    if cost_eur(service, after) > float(cap):
        msg = f"{service}: el exceso llegaría a {cost_eur(service, after):.2f} € y el tope es {cap} €. Se para."
        _alert(msg)
        raise SystemExit(msg)


def record(service: str, chars: int):
    led = _ledger()
    m = led.setdefault(_month(), {})
    m[service] = m.get(service, 0) + chars
    _save(led)


if __name__ == "__main__":
    g = _cfg()
    for s in ("elevenlabs",):
        print(f"{s}: {used(s)} de {g.get(s, {}).get('caracteres_mes')} caracteres en {_month()} · tope {g.get('tope_mensual_eur')} €")
