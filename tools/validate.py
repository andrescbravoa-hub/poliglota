# -*- coding: utf-8 -*-
"""Valida los JSON de contenido de Poliglota Clinico.

Uso:
    python tools/validate.py            -> valida todo lo que exista en data/
    python tools/validate.py pt-w3      -> valida solo ese archivo
"""
from __future__ import print_function
import io
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

TYPES = ("mc", "fix", "tr", "listen")
PROD = ("fix", "tr", "listen")


def norm(s):
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = s.lower()
    s = re.sub(r"[^a-z0-9'\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def check_ex(ex, where, errs, warns):
    t = ex.get("t")
    if t not in TYPES:
        errs.append("%s: tipo invalido %r" % (where, t))
        return
    q = ex.get("q")
    if not isinstance(q, str) or not q.strip():
        errs.append("%s: falta 'q'" % where)
    why = ex.get("why")
    if not isinstance(why, str) or not why.strip():
        errs.append("%s: falta 'why'" % where)
    elif len(why) > 200:
        warns.append("%s: 'why' demasiado largo (%d car.)" % (where, len(why)))
    elif why.count(".") > 1:
        warns.append("%s: 'why' parece tener mas de una frase" % where)

    if t == "mc":
        opts = ex.get("opts")
        if not isinstance(opts, list) or len(opts) < 3:
            errs.append("%s: 'opts' necesita 3 opciones o mas" % where)
            return
        if len(set(str(o).strip() for o in opts)) != len(opts):
            errs.append("%s: opciones repetidas" % where)
        a = ex.get("a")
        if not isinstance(a, int) or a < 0 or a >= len(opts):
            errs.append("%s: 'a' fuera de rango (%r)" % (where, a))
        if "___" not in q and "__" not in q and not q.rstrip().endswith(("?", "...", ":")):
            warns.append("%s: mc sin hueco ni pregunta" % where)
    else:
        a = ex.get("a")
        if not isinstance(a, list) or not a:
            errs.append("%s: 'a' debe ser lista de respuestas aceptadas" % where)
            return
        for v in a:
            if not isinstance(v, str) or not v.strip():
                errs.append("%s: respuesta aceptada vacia" % where)
        if len(set(norm(v) for v in a)) != len(a):
            warns.append("%s: variantes equivalentes tras normalizar (redundantes)" % where)
        if t == "fix" and norm(q) == norm(a[0]):
            errs.append("%s: la frase a corregir ya es la solucion" % where)


def check_day(day, wk, expected_d, errs, warns):
    where = "dia %s" % day.get("d")
    if day.get("d") != expected_d:
        errs.append("%s: 'd' deberia ser %d" % (where, expected_d))
    if day.get("w") != wk:
        errs.append("%s: 'w' deberia ser %d" % (where, wk))
    if not isinstance(day.get("title"), str) or not day["title"].strip():
        errs.append("%s: falta 'title'" % where)

    rule = day.get("rule")
    if not isinstance(rule, dict):
        errs.append("%s: falta 'rule'" % where)
    else:
        for k in ("h", "body"):
            if not isinstance(rule.get(k), str) or not rule[k].strip():
                errs.append("%s: rule.%s vacio" % (where, k))
        pairs = rule.get("pairs")
        if not isinstance(pairs, list) or len(pairs) != 3:
            errs.append("%s: rule.pairs debe tener exactamente 3 pares" % where)
        else:
            for i, p in enumerate(pairs):
                if not isinstance(p, list) or len(p) != 2 or not all(isinstance(x, str) and x.strip() for x in p):
                    errs.append("%s: rule.pairs[%d] mal formado" % (where, i))
                elif norm(p[0]) == norm(p[1]):
                    errs.append("%s: rule.pairs[%d] incorrecto == correcto" % (where, i))

    ex = day.get("ex")
    if not isinstance(ex, list) or len(ex) != 10:
        errs.append("%s: 'ex' debe tener 10 ejercicios (tiene %s)" % (where, len(ex) if isinstance(ex, list) else "?"))
        ex = ex if isinstance(ex, list) else []
    for i, e in enumerate(ex):
        check_ex(e, "%s ej %d" % (where, i + 1), errs, warns)
    prod = sum(1 for e in ex if isinstance(e, dict) and e.get("t") in PROD)
    if prod < 4:
        errs.append("%s: solo %d ejercicios de produccion activa (minimo 4)" % (where, prod))
    qs = [norm(e.get("q", "")) for e in ex if isinstance(e, dict)]
    dup = set(x for x in qs if qs.count(x) > 1)
    if dup:
        errs.append("%s: enunciados repetidos: %s" % (where, list(dup)[:2]))

    vocab = day.get("vocab")
    if not isinstance(vocab, list) or len(vocab) != 6:
        errs.append("%s: 'vocab' debe tener 6 entradas (tiene %s)" % (where, len(vocab) if isinstance(vocab, list) else "?"))
    else:
        for i, v in enumerate(vocab):
            if not isinstance(v, list) or len(v) != 2 or not all(isinstance(x, str) and x.strip() for x in v):
                errs.append("%s: vocab[%d] mal formado" % (where, i))
        if len(set(norm(v[0]) for v in vocab if isinstance(v, list) and len(v) == 2)) != len(vocab):
            errs.append("%s: vocab con entradas repetidas" % where)

    m = day.get("mission")
    if not isinstance(m, str) or len(m.strip()) < 25:
        errs.append("%s: 'mission' ausente o demasiado corta" % where)


def check_file(path):
    errs, warns = [], []
    name = os.path.basename(path)
    m = re.match(r"^(pt|en)-w([1-8])\.json$", name)
    if not m:
        return ["%s: nombre de archivo inesperado" % name], []
    course, wk = m.group(1), int(m.group(2))

    try:
        raw = io.open(path, encoding="utf-8").read()
        data = json.loads(raw)
    except Exception as e:
        return ["%s: JSON invalido -> %s" % (name, e)], []

    if data.get("course") != course or data.get("w") != wk:
        errs.append("%s: cabecera course/w incorrecta" % name)
    days = data.get("days")
    if not isinstance(days, list) or len(days) != 6:
        errs.append("%s: 'days' debe tener 6 dias (tiene %s)" % (name, len(days) if isinstance(days, list) else "?"))
        days = days if isinstance(days, list) else []
    for i, d in enumerate(days):
        check_day(d, wk, (wk - 1) * 6 + i + 1, errs, warns)

    if "�" in raw:
        errs.append("%s: contiene caracteres corruptos (U+FFFD)" % name)
    return errs, warns


def check_placement(path):
    errs, warns = [], []
    try:
        data = json.loads(io.open(path, encoding="utf-8").read())
    except Exception as e:
        return ["en-placement.json: JSON invalido -> %s" % e], []
    items = data.get("items")
    if not isinstance(items, list) or len(items) != 25:
        errs.append("en-placement.json: se esperan 25 items (hay %s)" % (len(items) if isinstance(items, list) else "?"))
        items = items if isinstance(items, list) else []
    for i, e in enumerate(items):
        check_ex(e, "placement %d" % (i + 1), errs, warns)
    return errs, warns


def main():
    targets = sys.argv[1:]
    files = []
    if targets:
        for t in targets:
            t = t if t.endswith(".json") else t + ".json"
            files.append(os.path.join(DATA, t))
    else:
        files = [os.path.join(DATA, f) for f in sorted(os.listdir(DATA)) if f.endswith(".json")]

    total_e = total_w = 0
    for f in files:
        base = os.path.basename(f)
        if base == "en-placement.json":
            e, wn = check_placement(f)
        else:
            e, wn = check_file(f)
        total_e += len(e)
        total_w += len(wn)
        size = os.path.getsize(f)
        flag = "OK  " if not e else "FAIL"
        print("%s %-18s %6d bytes  %d error(es) %d aviso(s)" % (flag, base, size, len(e), len(wn)))
        for x in e:
            print("     ERROR  " + x)
        for x in wn:
            print("     aviso  " + x)

    # Comprobacion global entre archivos: nada repetido en los 48 dias de un curso.
    if not targets:
        total_e += cross_check()
        total_e += bundle_check()

    print("-" * 60)
    print("%d archivo(s), %d error(es), %d aviso(s)" % (len(files), total_e, total_w))
    sys.exit(1 if total_e else 0)


def bundle_check():
    """data/bundle.js (copia para abrir con doble clic) debe coincidir con los JSON."""
    import subprocess
    script = os.path.join(ROOT, "tools", "make_bundle.py")
    try:
        r = subprocess.run([sys.executable, script, "--check"], capture_output=True, text=True)
    except Exception as e:
        print("     aviso  no pude comprobar bundle.js (%s)" % e)
        return 0
    if r.returncode != 0:
        print("     ERROR  " + (r.stdout.strip() or "bundle.js desfasado"))
        return 1
    return 0


def cross_check():
    """Busca enunciados, vocabulario y misiones repetidos entre semanas del mismo curso."""
    problems = 0
    for course in ("pt", "en"):
        seen_q, seen_m, seen_v = {}, {}, {}
        for wk in range(1, 9):
            path = os.path.join(DATA, "%s-w%d.json" % (course, wk))
            if not os.path.exists(path):
                continue
            data = json.loads(io.open(path, encoding="utf-8").read())
            for day in data.get("days", []):
                d = day.get("d")
                for e in day.get("ex", []):
                    k = norm(e.get("q", ""))
                    if k in seen_q:
                        print("     ERROR  %s: enunciado repetido en dias %s y %s -> %.60s" % (course, seen_q[k], d, e.get("q")))
                        problems += 1
                    else:
                        seen_q[k] = d
                k = norm(day.get("mission", ""))
                if k in seen_m:
                    print("     ERROR  %s: mision repetida en dias %s y %s" % (course, seen_m[k], d))
                    problems += 1
                else:
                    seen_m[k] = d
                for v in day.get("vocab", []):
                    if not isinstance(v, list) or len(v) != 2:
                        continue
                    k = norm(v[0])
                    seen_v.setdefault(k, []).append(d)
        rep = {k: v for k, v in seen_v.items() if len(v) > 2}
        if rep:
            for k, v in list(rep.items())[:5]:
                print("     aviso  %s: '%s' aparece en %d dias (%s)" % (course, k, len(v), v))
    return problems


if __name__ == "__main__":
    main()
