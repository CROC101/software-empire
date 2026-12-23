"""Turns Sriracha (SIL OFL 1.1, apps/versus/public/fonts) into src/lib/hand.json, the default handwriting.

Run from apps/goodnotes after changing the font: python tools/hand.py   (needs: fonttools, brotli)
Outlines are 1000 units per em, y down, baseline at 0. Marks keep the place the font draws them:
left of the pen, over the letter before them. "up" moves the marks of a letter with a tall tail
(ป ฝ ฟ) away from that tail. "ญ-" and "ฐ-" are the forms without a foot.
"""
import json
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

font = TTFont("../versus/public/fonts/Sriracha-Regular.woff2")
glyph_set, cmap = font.getGlyphSet(), font.getBestCmap()


class Pen(BasePen):
    def __init__(self):
        super().__init__(glyph_set)
        self.d, self.xy = "", []

    def _add(self, command, *points):
        points = [(round(x), round(-y)) for x, y in points]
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


def draw(name):
    pen = Pen()
    glyph_set[name].draw(pen)
    xs, ys = [x for x, _ in pen.xy] or [0], [y for _, y in pen.xy] or [0]
    return {"d": pen.d, "w": glyph_set[name].width, "box": [min(xs), min(ys), max(xs), max(ys)]}


def tails():
    """x offset of the marks above each base that has its own anchor in the font."""
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            sub = getattr(sub, "ExtSubTable", sub)
            if type(sub).__name__ != "MarkBasePos":
                continue
            mark = sub.MarkArray.MarkRecord[sub.MarkCoverage.glyphs.index(cmap[0xE34])].MarkAnchor
            for name, base in zip(sub.BaseCoverage.glyphs, sub.BaseArray.BaseRecord):
                if base.BaseAnchor[0]:
                    yield name, base.BaseAnchor[0].XCoordinate - mark.XCoordinate - glyph_set[name].width


chars = [*range(33, 127), *range(0xE01, 0xE3B), *range(0xE3F, 0xE5C), *map(ord, "–—…“”‘’•×÷°")]
hand = {chr(c): draw(cmap[c]) for c in chars if c != 0xE33}  # ำ is written as ํ + า
hand["ญ-"], hand["ฐ-"] = draw("yoYingthai.less"), draw("thoThanthai.less")
for name, up in tails():
    for char, glyph in hand.items():
        if len(char) == 1 and cmap[ord(char)] == name and abs(up) > 40:
            glyph["up"] = up
with open("src/lib/hand.json", "w", encoding="utf-8", newline="\n") as out:
    out.write("{\n" + ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v)}" for k, v in hand.items()) + "\n}\n")
print(len(hand), "letters")
