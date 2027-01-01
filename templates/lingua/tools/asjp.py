"""Build a compact Thai learning subset of Lexibank ASJP v21.1.

Run: python tools/asjp.py path/to/asjp-21.1.zip
Only reads three CSV members. No archive extraction or third-party modules.
"""
import argparse
from collections import defaultdict
import csv
import io
import json
from pathlib import Path
import re
import unicodedata
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
LIMIT = 20
MINIMUM = 4

# ASJP parameter IDs. Prefer concrete examples from the common 40-word list.
# Additional concepts let shorter source lists retain their usable examples.
CONCEPTS = {
    75: "น้ำ", 72: "ดวงอาทิตย์", 74: "ดาว", 23: "ต้นไม้", 25: "ใบไม้",
    19: "ปลา", 21: "สุนัข", 82: "ไฟ", 86: "ภูเขา", 77: "หิน",
    92: "กลางคืน", 85: "ทางเดิน", 48: "มือ", 40: "ตา", 39: "หู",
    41: "จมูก", 43: "ฟัน", 11: "หนึ่ง", 12: "สอง", 18: "คน",
    100: "ชื่อ", 54: "ดื่ม", 57: "เห็น", 58: "ได้ยิน", 66: "มา",
    96: "ใหม่", 47: "เข่า", 44: "ลิ้น", 31: "กระดูก", 28: "ผิวหนัง",
    34: "เขาสัตว์", 95: "เต็ม", 1: "ฉัน", 2: "คุณ", 3: "พวกเรา",
    20: "นก", 33: "ไข่", 24: "เมล็ด", 26: "ราก", 27: "เปลือกไม้",
    35: "หาง", 36: "ขนนก", 37: "ผม (เส้นผม)", 38: "ศีรษะ", 42: "ปาก",
    46: "เท้า", 49: "ท้อง", 50: "คอ", 52: "หัวใจ", 55: "กิน",
    59: "รู้", 60: "นอนหลับ", 63: "ว่ายน้ำ", 64: "บิน", 65: "เดิน",
    68: "นั่ง", 69: "ยืน", 70: "ให้", 71: "พูด", 73: "ดวงจันทร์",
    76: "ฝน", 78: "ทราย", 79: "ดิน", 80: "เมฆ", 81: "ควัน",
    83: "เถ้า", 87: "สีแดง", 88: "สีเขียว", 89: "สีเหลือง",
    90: "สีขาว", 91: "สีดำ", 93: "ร้อน", 94: "เย็น", 97: "ดี",
    98: "กลม", 99: "แห้ง", 13: "ใหญ่", 14: "ยาว", 15: "เล็ก",
    16: "ผู้หญิง", 17: "ผู้ชาย", 4: "นี่", 5: "นั่น", 6: "ใคร",
    7: "อะไร", 8: "ไม่", 9: "ทั้งหมด", 10: "มาก", 30: "เลือด",
}

# Prefer common modern varieties for codes with many local samples.
PREFERRED = {
    "arb": "STANDARD_ARABIC", "cmn": "MANDARIN", "ell": "MODERN_GREEK",
    "heb": "MODERN_HEBREW", "jpn": "JAPANESE", "khk": "KHALKHA_MONGOLIAN",
    "lao": "LAO", "nor": "NORWEGIAN_BOKMAAL", "pes": "PERSIAN",
    "swh": "SWAHILI", "tha": "THAI", "yue": "CANTONESE", "zsm": "MELAYU",
}
# Unsupported BIPA tokens in v21.1 TRANSCRIPTION.md.
UNSUPPORTED = {'<<~>>', '<<">>', '<<*>>', 'cʃ', 'pʃ', 'pχʼ'}


def csv_rows(archive, name):
    path = f"asjp-21.1/cldf/{name}.csv"
    with archive.open(path) as raw, io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def transcription(segments):
    parts = segments.split()
    if not parts or UNSUPPORTED.intersection(parts):
        return ""
    text = unicodedata.normalize("NFC", "".join(parts).replace("+", " ").strip())
    if re.search(r'[<>#?~*0-9]', text):
        return ""
    return " ".join(text.split())


def vocabulary(forms):
    seen = set()
    words = []
    for param, gloss in CONCEPTS.items():
        for _, form in sorted(forms.get(param, []), key=lambda item: item[0]):
            key = form.replace(" ", "")
            if key not in seen:
                seen.add(key)
                words.append([form, gloss])
                break
        if len(words) == LIMIT:
            break
    return words


def coords(row):
    try:
        lat, lon = float(row["Latitude"]), float(row["Longitude"])
    except ValueError:
        return None, None
    if -90 <= lat <= 90 and -180 <= lon <= 180:
        return lat, lon
    return None, None


def compile_dataset(archive, catalog):
    parameters = {int(row["ID"]): row["Concepticon_Gloss"] for row in csv_rows(archive, "parameters")}
    if not CONCEPTS.keys() <= parameters.keys() or parameters[75] != "WATER":
        raise ValueError("Unexpected ASJP parameter IDs")
    languages = {row["ID"]: row for row in csv_rows(archive, "languages")
                 if row["ISO639P3code"] in catalog}
    forms = defaultdict(lambda: defaultdict(list))
    for row in csv_rows(archive, "forms"):
        sample = row["Language_ID"]
        param = int(row["Parameter_ID"])
        if sample not in languages or param not in CONCEPTS:
            continue
        form = transcription(row["Segments"])
        if form:
            rank = (not row["Source"], row["Loan"] == "true")
            forms[sample][param].append((rank, form))

    best = {}
    for sample, row in languages.items():
        code = row["ISO639P3code"]
        words = vocabulary(forms[sample])
        if len(words) < MINIMUM:
            continue
        lat, lon = coords(row)
        base = re.sub(r"_\d+$", "", sample)
        name = sample.replace("_", " ").title()
        common = base == PREFERRED.get(code, catalog[code].upper().replace(" ", "_"))
        historical = row["long_extinct"] == "True" or row["recently_extinct"] == "True"
        rank = (historical, -len(words), not common, lat is None,
                -len(forms[sample]), len(name), sample)
        if code not in best or rank < best[code][0]:
            best[code] = rank, [lat, lon, name, row["Family"], words]
    return {code: best[code][1] for code in sorted(best)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Local asjp-21.1.zip")
    args = parser.parse_args()
    catalog = {c[0]: c[1] for c in json.loads((DATA / "catalog.json").read_text("utf-8"))}
    with ZipFile(args.archive) as source:
        result = compile_dataset(source, catalog)
    output = DATA / "words.json"
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n",
                      encoding="utf-8")
    print(f"{len(result):,} codes, {sum(len(v[4]) for v in result.values()):,} word pairs")
