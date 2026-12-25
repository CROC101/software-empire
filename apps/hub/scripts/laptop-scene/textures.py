# Pictures the Blender scene needs: key legends, the start screen, the stickers on the lid.
import os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import keys as K

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(HERE, "../../../..")).replace("\\", "/") + "/"
OUT = os.path.join(HERE, "tex")
os.makedirs(OUT, exist_ok=True)
F = "C:/Windows/Fonts/LeelawUI.ttf"


def centred(d, x, y, text, font, fill):
    """Draw with the ink box centred on x, y, so lone Thai marks sit in the middle of a key."""
    b = d.textbbox((0, 0), text, font=font)
    d.text((x - (b[0] + b[2]) / 2, y - (b[1] + b[3]) / 2), text, font=font, fill=fill)


def legends():
    s = 4096 / K.W
    im = Image.new("RGBA", (4096, round(K.H * s)), (255, 255, 255, 0))
    d = ImageDraw.Draw(im)
    big, small = ImageFont.truetype(F, 84), ImageFont.truetype(F, 58)
    ink = (255, 255, 255, 255)
    for x, y, w, h, latin, thai in K.keys():
        cx, cy = (x + w / 2) * s, (y + h / 2) * s
        if thai:
            centred(d, cx - 0.2 * K.U * s, cy - 0.2 * K.RH * s, latin, big, ink)
            centred(d, cx + 0.2 * K.U * s, cy + 0.2 * K.RH * s, thai, big, ink)
        elif latin:
            centred(d, cx, cy, latin, small, ink)
    im.save(OUT + "/legends.png")


def sticker(src, name, edge):
    """Die-cut sticker: the drawing on a white rim that follows its outline."""
    a = Image.open(R + src).convert("RGBA")
    pad = edge * 3
    big = Image.new("RGBA", (a.width + pad * 2, a.height + pad * 2), (0, 0, 0, 0))
    big.paste(a, (pad, pad), a)
    alpha = big.getchannel("A").point(lambda v: 255 if v > 60 else 0)
    rim = alpha
    for _ in range(edge // 4):
        rim = rim.filter(ImageFilter.MaxFilter(9))
    rim = rim.filter(ImageFilter.GaussianBlur(3)).point(lambda v: max(0, min(255, (v - 100) * 5)))
    out = Image.new("RGBA", big.size, (250, 250, 248, 255))
    out.alpha_composite(big)
    out.putalpha(ImageChops.lighter(rim, big.getchannel("A")))
    out = out.crop(out.getchannel("A").getbbox())
    out.save(OUT + "/" + name + ".png")
    return out.size


def pill():
    """A printed label for the lid: our own name, black on white."""
    f = ImageFont.truetype("C:/Windows/Fonts/LeelaUIb.ttf", 120)
    im = Image.new("RGBA", (900, 220), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 4, 896, 216), 106, fill=(250, 250, 248, 255))
    d.rounded_rectangle((18, 18, 882, 202), 92, fill=(17, 17, 17, 255))
    centred(d, 450, 108, "crocwork studio", ImageFont.truetype("C:/Windows/Fonts/LeelaUIb.ttf", 96), (250, 250, 248, 255))
    im.save(OUT + "/pill.png")


def boot():
    logo = Image.open(R + "apps/hub/public/crocwork-logo.webp").convert("RGBA")
    im = Image.new("RGB", (1600, 1000), (244, 244, 242))
    logo.thumbnail((250, 290))
    im.paste(logo, ((1600 - logo.width) // 2, (1000 - logo.height) // 2), logo)
    im.save(OUT + "/boot.png")


legends()
print("sticker logo", sticker("apps/hub/public/crocwork-logo.webp", "logo", 16))
print("sticker umbrella", sticker("apps/versus/src/assets/croc-umbrella.webp", "umbrella", 12))
print("sticker byte", sticker("apps/hub/public/crocbyte/mascot.webp", "byte", 16))
pill()
boot()


# The view from the window: Doi Suthep over the city, once by day, once by night. The card is 8 x 11 m, its horizon at 0.495 from the bottom.
def view(night):
    import numpy as np
    w, h = 1600, 2200
    y, x = np.mgrid[0:h, 0:w].astype("float32")
    up, u = 1 - y / h, x / w
    hor = 0.495
    mixc = lambda a, b, k: np.asarray(a, "float32") + (np.asarray(b, "float32") - np.asarray(a, "float32")) * k[..., None]
    k = np.clip((up - hor) / 0.16, 0, 1) ** 0.7
    img = mixc((0.075, 0.066, 0.075), (0.012, 0.018, 0.042), k) if night else mixc((0.96, 0.935, 0.885), (0.66, 0.79, 0.90), k)
    def ridge(base, amp, seed):
        r, out = np.random.default_rng(seed), np.zeros(w, "float32")
        for i in range(1, 9):
            out += np.sin(u[0] * 6.283 * i * 1.15 + r.uniform(0, 6.283)) / i ** 1.25
        out = (out - out.min()) / (out.max() - out.min())
        return base + amp * out
    dome = 0.034 * np.exp(-((u[0] - 0.355) / 0.13) ** 2)  # the summit stands where the last frame looks
    for base, amp, seed, extra, day, dark in ((0.496, 0.030, 3, 0.6, (0.76, 0.81, 0.84), (0.030, 0.035, 0.055)), (0.494, 0.020, 8, 1.0, (0.55, 0.64, 0.66), (0.014, 0.018, 0.031)), (0.488, 0.014, 5, 0.0, (0.40, 0.50, 0.44), (0.008, 0.011, 0.018))):
        top = ridge(base, amp, seed) + dome * extra
        m = np.clip((top[None, :] - up) * h / 2, 0, 1)
        haze = np.clip((top[None, :] - up) / 0.045, 0, 1)
        body = mixc(dark, np.asarray(dark) * 1.7, haze) if night else mixc(day, np.asarray(day) * 0.55 + np.asarray((0.93, 0.91, 0.87)) * 0.45, haze)
        img = img * (1 - m[..., None]) + body * m[..., None]
    r = np.random.default_rng(11)
    cells = Image.fromarray((r.random((160, 120)) * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
    n = np.asarray(cells, "float32") / 255
    g = np.clip((hor - 0.004 - up) / 0.02, 0, 1)
    near = np.clip((hor - up) / 0.3, 0, 1)
    if night:
        ground = mixc((0.030, 0.026, 0.030), (0.006, 0.008, 0.013), near) * (0.7 + 0.6 * n[..., None])
    else:
        ground = mixc((0.80, 0.80, 0.74), (0.40, 0.49, 0.36), near ** 0.6) * (0.86 + 0.28 * n[..., None])
    if not night:  # roofs between the trees, paler with distance
        from PIL import ImageDraw
        roofs = Image.fromarray((np.clip(ground, 0, 1) * 255).astype("uint8"))
        d = ImageDraw.Draw(roofs)
        for v in np.sort(r.random(2600) ** 1.9):
            cy = h * (1 - hor + 0.006 + v * 0.42)
            size, cx = 3 + v * 34, r.uniform(0, w)
            tone = [(238, 234, 226), (214, 205, 192), (186, 122, 96), (150, 156, 158)][int(r.integers(0, 4))]
            far = 1 - min(1, v * 2.2)
            tone = tuple(int(c * (1 - 0.55 * far) + p * 0.55 * far) for c, p in zip(tone, (222, 220, 208)))
            d.rectangle((cx - size, cy - size * 0.45, cx + size * r.uniform(0.4, 1), cy + size * 0.4), fill=tone)
        ground = np.asarray(roofs, "float32") / 255
    img = img * (1 - g[..., None]) + ground * g[..., None]
    out = np.clip(img, 0, 1) ** (1 / 2.2) if night else np.clip(img, 0, 1)
    Image.fromarray((out * 255).astype("uint8")).save("tex/view-%s.png" % ("night" if night else "day"))


view(True), view(False)
print("views ok")
