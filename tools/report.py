# -*- coding: utf-8 -*-
"""Informe de peso real y tiempo de carga estimado.

Uso:  python tools/report.py
"""
from __future__ import print_function
import gzip
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Perfil 4G realista (mediana movil urbana): 10 Mbps de bajada, 70 ms de ida y vuelta.
MBPS = 10.0
RTT_MS = 70.0
BYTES_PER_MS = (MBPS * 1000 * 1000 / 8) / 1000.0   # bytes por milisegundo

SHELL = ["index.html", "css/app.css", "js/storage.js", "js/audio.js", "js/drill.js", "js/app.js"]


def gz(path):
    with open(path, "rb") as f:
        raw = f.read()
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", compresslevel=9, mtime=0) as g:
        g.write(raw)
    return len(raw), len(buf.getvalue())


def walk():
    out = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "tools", "__pycache__")]
        for f in sorted(files):
            p = os.path.join(base, f)
            rel = os.path.relpath(p, ROOT).replace("\\", "/")
            if rel.startswith("tools/"):
                continue
            out.append((rel, p))
    return out


# Conexion en frio: DNS + TCP + TLS ~ 4 idas y vueltas antes del primer byte.
COLD_MS = RTT_MS * 4
# Coste de analisis y ejecucion en un movil de gama media.
PARSE_MS = 120


def transfer_ms(nbytes, requests=1, parallel=6, cold=False):
    """Tiempo aproximado: handshake + rondas de peticion + transferencia."""
    rounds = max(1, (requests + parallel - 1) // parallel)
    return (COLD_MS if cold else 0) + RTT_MS * rounds + nbytes / BYTES_PER_MS


def main():
    sys.stdout.reconfigure(encoding="utf-8") if hasattr(sys.stdout, "reconfigure") else None
    files = walk()
    rows = []
    for rel, p in files:
        raw, comp = gz(p)
        rows.append((rel, raw, comp))

    print("%-34s %10s %10s" % ("archivo", "real", "gzip"))
    print("-" * 58)
    for rel, raw, comp in rows:
        text = rel.rsplit(".", 1)[-1] in ("html", "css", "js", "json", "md", "svg")
        print("%-34s %9s %10s" % (rel, fmt(raw), fmt(comp) if text else "—"))

    shell_raw = sum(r for rel, r, c in rows if rel in SHELL)
    shell_gz = sum(c for rel, r, c in rows if rel in SHELL)
    data_rows = [r for r in rows if r[0].startswith("data/") and r[0].endswith(".json")]
    bundle = [r for r in rows if r[0] == "data/bundle.js"]
    data_raw = sum(r for rel, r, c in data_rows)
    data_gz = sum(c for rel, r, c in data_rows)
    week_gz = [c for rel, r, c in data_rows if "-w" in rel]
    total_raw = sum(r for rel, r, c in rows)

    print("-" * 58)
    print("Esqueleto (HTML+CSS+JS, 6 peticiones): %s reales / %s gzip" % (fmt(shell_raw), fmt(shell_gz)))
    print("Contenido servido (%d JSON):            %s reales / %s gzip" % (len(data_rows), fmt(data_raw), fmt(data_gz)))
    if bundle:
        print("data/bundle.js (solo doble clic):      %s  — nunca se descarga por http" % fmt(bundle[0][1]))
    print("Proyecto entero en disco:              %s" % fmt(total_raw))
    print()
    avg_week = sum(week_gz) / float(len(week_gz)) if week_gz else 0
    print("Estimación en 4G (%.0f Mbps, %.0f ms RTT):" % (MBPS, RTT_MS))
    fcp = transfer_ms(rows_of(rows, "index.html"), 1, cold=True) + 60
    inter = transfer_ms(shell_gz, 6, cold=True) + PARSE_MS
    print("  First Contentful Paint (HTML + CSS crítico inline): %.0f ms" % fcp)
    print("  Interactivo (esqueleto completo, primera visita):   %.0f ms" % inter)
    print("  + primera semana de contenido en pantalla:          %.0f ms" % (inter + transfer_ms(avg_week, 1)))
    print("  Semana media: %s gzip -> %.0f ms sobre conexión ya abierta" % (fmt(int(avg_week)), transfer_ms(avg_week, 1)))
    print("  Visitas siguientes (service worker, desde caché):   < 200 ms, y sin conexión")
    print("  Cambio de día dentro de una semana ya cargada:      sin red, solo repintado")


def rows_of(rows, name):
    for rel, raw, comp in rows:
        if rel == name:
            return comp
    return 0


def fmt(n):
    if n < 1024:
        return "%d B" % n
    if n < 1024 * 1024:
        return "%.1f KB" % (n / 1024.0)
    return "%.2f MB" % (n / 1048576.0)


if __name__ == "__main__":
    main()
