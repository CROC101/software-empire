"""Turns the centre lines of Playpen Sans Thai, thinned and narrowed, (SIL OFL 1.1, apps/canva/public/fonts) into src/lib/hand.json, the default handwriting.

Run from apps/crocnotes after changing the font: python tools/hand.py   (needs: fonttools, brotli,
numpy, opencv-python). Glyphs are pen strokes (see centre.py) with their width in "line", 1000 units per em, y down, baseline at 0. Marks keep the place the font draws them:
left of the pen, over the letter before them. "up" moves the marks of a letter with a tall tail
(ป ฝ ฟ) away from that tail. "ญ-" and "ฐ-" are the forms without a foot.
"""
import json
import re
from centre import centre
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

# 200 is about as thin as a fine ballpoint
font = instantiateVariableFont(TTFont("../canva/public/fonts/PlaypenSansThai-Variable.ttf"), {"wght": 200})
# quick notes run tall and narrow
NARROW = 0.82
glyph_set, cmap = font.getGlyphSet(), font.getBestCmap()


class Pen(BasePen):
    def __init__(self):
        super().__init__(glyph_set)
        self.d, self.xy = "", []

    def _add(self, command, *points):
        points = [(round(x * NARROW), round(-y)) for x, y in points]
        self.xy += points
        self.d += command + " ".join(f"{x} {y}" for x, y in points)

    def _moveTo(self, p):
        self._add("M", p)

    def _lineTo(self, p):
        self._add("L", p)

    def _qCurveToOne(self, c, p):
        self._add("Q", c, p)

    def _closePath(self):
        self.d += "Z"


def draw(name, glyphs=glyph_set):
    pen = Pen()
    glyphs[name].draw(pen)
    xs, ys = [x for x, _ in pen.xy] or [0], [y for _, y in pen.xy] or [0]
    return {"d": pen.d, "w": round(glyphs[name].width * NARROW), "box": [min(xs), min(ys), max(xs), max(ys)]}


def tails():
    """x offset of the marks above each base that has its own anchor in the font."""
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            sub = getattr(sub, "ExtSubTable", sub)
            if type(sub).__name__ != "MarkBasePos" or cmap[0xE34] not in sub.MarkCoverage.glyphs:
                continue
            mark = sub.MarkArray.MarkRecord[sub.MarkCoverage.glyphs.index(cmap[0xE34])].MarkAnchor
            for name, base in zip(sub.BaseCoverage.glyphs, sub.BaseArray.BaseRecord):
                if base.BaseAnchor[0]:
                    yield name, base.BaseAnchor[0].XCoordinate - mark.XCoordinate - glyph_set[name].width


chars = [*range(33, 127), *range(0xE01, 0xE3B), *range(0xE3F, 0xE5C), *map(ord, "–—…“”‘’•×÷°")]
hand = {chr(c): draw(cmap[c]) for c in chars if c != 0xE33 and c in cmap}  # ำ is written as ํ + า
# the few signs Playpen lacks (฿ among them) stay in Sriracha
spare = TTFont("../versus/public/fonts/Sriracha-Regular.woff2")
for c in chars:
    if c != 0xE33 and c not in cmap and c in spare.getBestCmap():
        hand[chr(c)] = draw(spare.getBestCmap()[c], spare.getGlyphSet())
# Playpen has no footless ญ and ฐ: drop the strokes that lie wholly under the baseline
for char in "ญฐ":
    strokes = [s + "Z" for s in hand[char]["d"].split("Z") if s]
    body = [s for s in strokes if min(int(y) for y in re.findall(r"-?\d+ (-?\d+)", s)) < -40]
    assert 0 < len(body) < len(strokes), char
    xy = [(int(x), int(y)) for x, y in re.findall(r"(-?\d+) (-?\d+)", "".join(body))]
    xs, ys = zip(*xy)
    hand[char + "-"] = {**hand[char], "d": "".join(body), "box": [min(xs), min(ys), max(xs), max(ys)]}
for name, up in tails():
    for char, glyph in hand.items():
        if len(char) == 1 and cmap.get(ord(char)) == name and abs(up) > 40:
            glyph["up"] = round(up * NARROW)
widths = []
for glyph in hand.values():
    if glyph["d"]:
        glyph["d"], width = centre(glyph["d"])
        widths.append(width)
# one pen for the whole hand
pen_width = round(sorted(widths)[len(widths) // 2])
for glyph in hand.values():
    glyph["line"] = pen_width
print("pen width", pen_width)
with open("src/lib/hand.json", "w", encoding="utf-8", newline="\n") as out:
    out.write("{\n" + ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v)}" for k, v in hand.items()) + "\n}\n")
print(len(hand), "letters")
