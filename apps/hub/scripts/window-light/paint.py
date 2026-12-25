"""Repaints what the croc sees through the window: the night of scenes/hero.webp by day, dusk and dawn.

    python -I paint.py [sheet.jpg]

Writes public/scenes/window-{day,dusk,dawn}.webp and the glass matte window-glass.webp, all in the
box that RoomLife uses. Needs numpy, opencv-python and Pillow.
"""
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

HUB = Path(__file__).resolve().parents[2]
SCENES = HUB / "public" / "scenes"
SHAPES = (HUB.parents[1] / "packages/ui/src/lib/orbit/room.ts").read_text("utf-8")
X, Y, W, H = 1264, 52, 612, 624
HORIZON = 445 - Y
MOON = (1667 - X, 204 - Y)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def blur(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def step(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(stops, t):
    """Colour at t (0..1) on evenly spaced stops."""
    at = np.linspace(0, 1, len(stops))
    return np.stack([np.interp(t, at, [s[c] / 255 for s in stops]) for c in range(3)], -1).astype(np.float32)


def mix(a, b, t):
    return a + (b - a) * (t[..., None] if getattr(t, "ndim", 0) == 2 else t)


def matte():
    shapes = [[tuple(map(float, p.split(","))) for p in s.split()] for s in re.findall(r'"(-?[\d.]+,[-\d., ]+)"', SHAPES)]
    assert len(shapes) == 9, len(shapes)
    k = 4
    m = Image.new("L", (W * k, H * k))
    pen = ImageDraw.Draw(m)
    for i, s in enumerate(shapes):
        pen.polygon([((1270 + x / 2.6 - X) * k, (60 + y / 2.6 - Y) * k) for x, y in s], fill=0 if i else 255)
    return np.asarray(m.resize((W, H), Image.LANCZOS), np.float32) / 255


room = np.asarray(Image.open(SCENES / "hero.webp").convert("RGB"), np.float32) / 255
glass = matte()
night = room[Y : Y + H, X : X + W].copy()
inside = cv2.erode((glass > 0.98).astype(np.float32), np.ones((5, 5)))
# the bars and papers would bleed into the glass through every filter below: fill them from the view
filled = night * inside[..., None]
spread = sum(blur(filled, s) * w for s, w in ((6, 1.0), (24, 0.05), (70, 0.002)))
weight = sum(blur(inside, s) * w for s, w in ((6, 1.0), (24, 0.05), (70, 0.002)))
view = mix(spread / np.maximum(weight, 1e-6)[..., None], night, inside)

light = cv2.medianBlur((view * 255).astype(np.uint8), 5).astype(np.float32) / 255 @ np.array([0.3, 0.55, 0.15], np.float32)
# the moon and its halo: the brightness of the clear sky above it, ring by ring, comes off all around
far = np.hypot(xx - MOON[0], yy - MOON[1])
rings = range(0, 320, 8)
halo = np.array([np.median(light[(far >= r) & (far < r + 8) & (yy < MOON[1])]) if r < 150 else 0 for r in rings])
halo = np.clip(halo - np.median(halo[14:18]), 0, None) * (np.arange(len(halo)) < 18)
light = light - np.interp(far, np.arange(4, 324, 8), halo, right=0).astype(np.float32)
# stars are light spots smaller than any cloud
calm = cv2.morphologyEx(light, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
light = np.where(yy < HORIZON - 4, calm, light)
base = np.array([np.percentile(light[y], 22) for y in range(H)], np.float32)
base = cv2.GaussianBlur(base[:, None], (1, 0), sigmaX=0.1, sigmaY=28)[:, 0]
lift = light - base[:, None]
cloud = np.clip(lift / np.percentile(lift[40 : HORIZON - 30], 97), 0, 1)
cloud = cv2.bilateralFilter(step(0.1, 1, cloud).astype(np.float32), 9, 0.12, 6) * step(44, 62, far)
top_light = np.clip(0.5 + (cloud - blur(np.roll(cloud, 14, 0), 10)) * 1.6, 0, 1)

warm = np.clip((view[..., 0] - 0.92 * view[..., 2]) / 0.3, 0, 1)
lamps = step(0.12, 0.5, blur(warm, 1.2))
unlit = cv2.inpaint((view * 255).astype(np.uint8), (cv2.dilate(lamps, np.ones((5, 5))) > 0.2).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
tone = cv2.createCLAHE(3.0, (6, 6)).apply(cv2.cvtColor(unlit, cv2.COLOR_RGB2GRAY)).astype(np.float32) / 255
tone = cv2.bilateralFilter(tone, 7, 0.1, 5)
tone = tone + 0.6 * (tone - blur(tone, 2.5))
hue = unlit.astype(np.float32) / 255
hue = hue / np.maximum(hue.mean(-1, keepdims=True), 0.02)
hue = hue / np.median(hue[HORIZON + 10 :], (0, 1))
depth = np.clip((yy - HORIZON) / (H - HORIZON), 0, 1)
land = step(HORIZON - 16, HORIZON + 14, yy)
# roofs that stand above the horizon line are darker than the sky behind them
spires = step(0.03, 0.09, -lift) * step(HORIZON - 110, HORIZON - 30, yy)
land = np.maximum(land, blur(spires, 0.8))

HOURS = {
    "day": dict(
        sky=[(86, 152, 208), (124, 184, 226), (178, 216, 238), (226, 240, 244)],
        cloud=[(188, 208, 226), (255, 255, 252)],
        town=[(66, 88, 88), (124, 136, 118), (196, 186, 160), (246, 238, 220)],
        haze=(216, 234, 240), near=0.02, off=0.44, lamps=0.0, sun=None,
    ),
    "dusk": dict(
        sky=[(52, 62, 116), (112, 84, 140), (214, 118, 118), (255, 190, 120)],
        cloud=[(98, 74, 124), (255, 164, 128)],
        town=[(34, 34, 62), (78, 58, 84), (150, 96, 100), (238, 168, 128)],
        haze=(244, 160, 122), near=0.03, off=0.42, lamps=1.0, sun=(236, HORIZON - 26, 20, (255, 236, 190)),
    ),
    "dawn": dict(
        sky=[(110, 142, 192), (164, 178, 212), (232, 200, 204), (255, 226, 190)],
        cloud=[(168, 166, 198), (255, 232, 220)],
        town=[(66, 78, 104), (116, 122, 136), (182, 168, 164), (246, 220, 200)],
        haze=(248, 218, 200), near=0.06, off=0.54, lamps=0.18, sun=None,
    ),
}


def paint(h):
    height = np.clip(yy / HORIZON, 0, 1)
    out = ramp(h["sky"], height)
    out = mix(out, ramp(h["cloud"], top_light), cloud * (0.92 - 0.35 * height**3))
    if h["sun"]:
        x, y, r, colour = h["sun"]
        d = np.hypot(xx - x, yy - y)
        out = mix(out, np.float32(colour) / 255, np.clip(0.75 * np.exp(-((d / 95) ** 2)) + step(r + 1.5, r - 1.5, d), 0, 1))
    town = ramp(h["town"], np.clip(tone * 1.15 - 0.04, 0, 1)) * np.clip(1 + (hue - 1) * 1.1, 0.55, 1.6)
    haze = h["off"] + (h["near"] - h["off"]) * depth**0.6
    town = mix(town, np.float32(h["haze"]) / 255, haze)
    if h["lamps"]:
        town = 1 - (1 - town) * (1 - view * lamps[..., None] * h["lamps"])
    return np.clip(mix(out, town, land), 0, 1)


if __name__ == "__main__":
    Image.fromarray((np.dstack([np.ones((H, W, 3)), glass]) * 255).round().astype(np.uint8)).save(SCENES / "window-glass.webp", lossless=True)
    looks = [room]
    for name, hour in HOURS.items():
        picture = paint(hour)
        Image.fromarray((picture * 255).round().astype(np.uint8)).save(SCENES / f"window-{name}.webp", quality=84, method=6)
        look = room.copy()
        look[Y : Y + H, X : X + W] = mix(night, picture, glass)
        looks.append(look)
    if len(sys.argv) > 1:
        crops = [look[20:700, 1230:1910] for look in looks]
        sheet = Image.fromarray((np.hstack(crops) * 255).astype(np.uint8))
        sheet.resize((1920, 480), Image.LANCZOS).save(sys.argv[1], quality=88)
