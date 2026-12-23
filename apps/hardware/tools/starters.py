"""Writes src/lib/starters.json: whole parts, so a first visit draws a computer without loading any list.
Run from apps/hardware after tools/data.py: python -I tools/starters.py"""
import json

STARTERS = [
    ("ดำ ATX พัดลมล้วน", dict(case="abd24b5b", board="265100d3", cpu="7ab840c3", cooler="5b1076f9", ram="3a994414",
     gpu="1487a153", ssd="060a50e7", psu="11449671", fan="cdddc308")),
    ("ขาว ATX ชุดน้ำ", dict(case="407abc4e", board="c5644c26", cpu="09086e21", cooler="7ff0c85c", ram="51d14f6b",
     gpu="5a7bb041", ssd="060a50e7", psu="15681140", fan="a6cf921a")),
    ("เล็ก Micro ATX", dict(case="54d48e39", board="f24caa89", cpu="fe2cf1aa", cooler="55036bf4", ram="3400d8e0",
     gpu="7bb7bbe8", ssd="060a50e7", psu="48e491cd")),
]


def part(kind, id):
    with open(f"data/{kind}.json", encoding="utf-8") as f:
        d = json.load(f)
    return next(dict(zip(d["cols"], r)) for r in d["rows"] if r[0] == id)


out = [{"name": n, "build": {s: part(s, i) for s, i in b.items()}} for n, b in STARTERS]
with open("src/lib/starters.json", "w", encoding="utf-8", newline="\n") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write("\n")
