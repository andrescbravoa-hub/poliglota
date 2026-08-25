# -*- coding: utf-8 -*-
"""Genera data/bundle.js a partir de los JSON de contenido.

Ese paquete SOLO lo usa la app cuando se abre con doble clic (origen file://),
donde el navegador prohibe fetch() sobre archivos locales. Publicado en un
servidor no se descarga nunca: ahi sigue mandando la carga fragmentada por semanas.

Ejecutar cada vez que se toque cualquier data/*.json:
    python tools/make_bundle.py
"""
from __future__ import print_function
import io
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "bundle.js")

HEADER = (
    "/* GENERADO AUTOMATICAMENTE por tools/make_bundle.py - no editar a mano.\n"
    "   Copia de los data/*.json para poder abrir la app con doble clic (file://),\n"
    "   donde el navegador bloquea fetch() sobre el disco. Servido por HTTP no se usa. */\n"
)


def names():
    out = []
    for course in ("pt", "en"):
        for wk in range(1, 9):
            out.append("%s-w%d" % (course, wk))
    out.append("en-placement")
    return out


def build():
    payload = {}
    for name in names():
        path = os.path.join(DATA, name + ".json")
        if not os.path.exists(path):
            print("FALTA %s.json" % name)
            return None
        payload[name] = json.loads(io.open(path, encoding="utf-8").read())
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    return HEADER + "window.PGBUNDLE=" + body + ";\n"


def main():
    check = "--check" in sys.argv
    text = build()
    if text is None:
        sys.exit(1)
    if check:
        if not os.path.exists(OUT):
            print("bundle.js no existe; ejecuta: python tools/make_bundle.py")
            sys.exit(1)
        current = io.open(OUT, encoding="utf-8").read()
        if current != text:
            print("bundle.js NO coincide con los JSON; ejecuta: python tools/make_bundle.py")
            sys.exit(1)
        print("bundle.js al dia (%d bytes)" % len(text.encode("utf-8")))
        return
    io.open(OUT, "w", encoding="utf-8", newline="").write(text)
    print("data/bundle.js escrito: %d bytes, %d archivos" % (os.path.getsize(OUT), len(names())))


if __name__ == "__main__":
    main()
