# The keyboard of the crocwork laptop, shared by textures.py (legends) and scene.py (keycaps).
# Units: one key pitch across, one row down. Kedmanee legends, as on a Thai keyboard.
U, RH, GAP = 0.0188, 0.0186, 0.0024


def rows():
    top = "`1234567890-="
    top_th = "_ๅ/-ภถุึคตจขช"
    r2, r2_th = "QWERTYUIOP[]", "ๆไำพะัีรนยบล"
    r3, r3_th = "ASDFGHJKL;'", "ฟหกดเ้่าสวง"
    r4, r4_th = "ZXCVBNM,./", "ผปแอิืทมใฝ"
    one = lambda a, b: [(x, y, 1) for x, y in zip(a, b)]
    return [
        [("esc", "", 1.5)] + [("F%d" % i, "", 1) for i in range(1, 13)] + [("", "", 1)],
        one(top, top_th) + [("delete", "", 1.5)],
        [("tab", "", 1.5)] + one(r2, r2_th) + [("\\", "ฃ", 1)],
        [("caps", "", 1.75)] + one(r3, r3_th) + [("enter", "", 1.75)],
        [("shift", "", 2.25)] + one(r4, r4_th) + [("shift", "", 2.25)],
        [("fn", "", 1), ("ctrl", "", 1), ("alt", "", 1), ("croc", "", 1.25), ("", "", 5), ("ไทย", "", 1.25), ("alt", "", 1)],
    ]


def keys():
    """(x, y, w, h, latin, thai) in metres from the top left corner of the keyboard, y down."""
    out = []
    for j, row in enumerate(rows()):
        x = 0.0
        for latin, thai, w in row:
            out.append((x * U, j * RH, w * U, RH, latin, thai))
            x += w
        if j == 5:
            half = RH / 2
            out.append((x * U, j * RH + half, U, half, "‹", ""))
            out.append(((x + 1) * U, j * RH, U, half, "^", ""))
            out.append(((x + 1) * U, j * RH + half, U, half, "v", ""))
            out.append(((x + 2) * U, j * RH + half, U, half, "›", ""))
    return out


W, H = 14.5 * U, 6 * RH

if __name__ == "__main__":
    for row in rows()[:5]:
        assert abs(sum(k[2] for k in row) - 14.5) < 1e-9, row
    assert len(keys()) == 14 + 14 + 14 + 13 + 12 + 7 + 4
    print("keys ok", len(keys()))
