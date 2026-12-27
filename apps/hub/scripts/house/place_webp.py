"""Renders of a place to what the page loads.

    python place_webp.py <folder with the PNG> <out folder> <place>

Writes <cam>-<sun>.webp (transparent sky), <cam>-data.webp (three grey pictures below each other: nearness, water, leaves and cloth) and place.json,
and from the folder "boats/<place>" (places.py --boats on) one boat-<name>-<sun>.webp per boat, whose piece of water fades out round it.
"""

import glob
import json
import os
import sys

import numpy as np
from PIL import Image

SRC, OUT, PLACE = sys.argv[1:4]
LIMIT = {"wide": 260_000, "phone": 160_000}
DATA = {"wide": (1000, 500), "phone": (540, 750)}


def save(im, path, limit, best=88):
    for q in range(best, 38, -4):
        im.save(path, quality=q, method=6, alpha_quality=80)
        if os.path.getsize(path) <= limit:
            break
    print(os.path.basename(path), im.size, f"{os.path.getsize(path) / 1000:.0f} KB, quality {q}")


os.makedirs(OUT, exist_ok=True)
info = {}
for cam in LIMIT:
    base = f"{SRC}/{PLACE}-{cam}-"
    for sun in ("night", "dawn", "day", "dusk"):
        save(Image.open(f"{base}{sun}.png").convert("RGBA"), f"{OUT}/{cam}-{sun}.webp", LIMIT[cam])
    near = np.asarray(Image.open(base + "night-depth.png"))
    near = near[..., 0] if near.ndim == 3 else near
    near = Image.fromarray((near.astype(float) * 255 / np.iinfo(near.dtype).max).round().astype(np.uint8))
    water, leaves, _ = Image.open(base + "night-mask.png").convert("RGB").split()
    w, h = DATA[cam]
    sheet = Image.new("L", (w, h * 3))
    for i, im in enumerate((near, water, leaves)):
        sheet.paste(im.resize((w, h), Image.LANCZOS), (0, h * i))
    save(sheet, f"{OUT}/{cam}-data.webp", 60_000, 80)
    info[cam] = json.load(open(base + "night.json"))
json.dump(info, open(OUT + "/place.json", "w"), indent=1)

for path in sorted(glob.glob(SRC + f"/boats/{PLACE}/boat-*-dry.png")):
    name = os.path.basename(path)[: -len("-dry.png")]
    boat = np.asarray(Image.open(path).convert("RGBA"))[..., 3]
    im = np.asarray(Image.open(path.replace("-dry", "")).convert("RGBA")).copy()
    h, w = boat.shape
    y, x = np.mgrid[:h, :w]
    k = np.clip((1 - np.hypot((x / w - 0.5) / 0.47, (y / h - 0.69) / 0.25)) / 0.6, 0, 1)
    im[..., 3] = np.maximum(boat, im[..., 3] * k * k * (3 - 2 * k)).round()
    box = (0.08 * w, 0.17 * h, 0.92 * w, 0.95 * h)
    save(Image.fromarray(im).crop([round(v) for v in box]), f"{OUT}/{name}.webp", 40_000)
