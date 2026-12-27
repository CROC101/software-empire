"""From the frames of the opening film to the files that the site serves. world-film.mjs calls the first command by itself.
  python film-encode.py master <master.mkv> <width> <height> <frames per second>     raw frames on stdin
  python film-encode.py quick <master.mkv> <film.mp4>                                one file to look at
  python film-encode.py deliver <master.mkv> <night|dawn|day|dusk> <wide|tall> <folder>
  python film-encode.py check                                                        do the colours survive?
`deliver` looks for the smallest file that nobody can tell from the master, or else for the best one within the limit."""

import io
import sys
import tempfile
from fractions import Fraction
from itertools import islice
from pathlib import Path

import av
import cv2
import numpy as np
from PIL import Image

# After the mood in the name: codec, width, height, frames per second, at most so many MB.
FILES = {
    "wide": [("", "h264", 1920, 1080, 30, 4.5), ("-hd", "av1", 1920, 1080, 60, 4.5), ("-lite", "h264", 1280, 720, 30, 1.6)],
    "tall": [("-tall", "h264", 864, 1872, 30, 2.6), ("-tall-hd", "av1", 1080, 2340, 60, 3.4)],
}
FIRST_SECOND = 500_000
GOOD = 0.985  # SSIM of the brightness in the worst second
CODECS = {
    # One key frame: the film starts at its start, and nobody seeks. The quick ways between the
    # stations (path.ts: TIMES, here in frames, 30 a second) are streaks anyway: their bits go to the stations.
    "h264": ("libx264", "yuv420p", range(16, 41), {"preset": "veryslow", "profile": "high", "level": "4.0", "g": "900", "x264-params": "ref=4:zones=42,71,b=0.7/111,148,b=0.5/189,218,b=0.6"}),
    "av1": ("libsvtav1", "yuv420p10le", range(20, 61), {"preset": "4", "g": "900", "svtav1-params": "tune=0"}),
}

R, B = 0.2126, 0.0722
YUV = np.float32([[R, 1 - R - B, B], [-R / 2 / (1 - B), -(1 - R - B) / 2 / (1 - B), 0.5], [0.5, -(1 - R - B) / 2 / (1 - R), -B / 2 / (1 - R)]])
RGB = np.linalg.inv(YUV)
SPAN, BASE = np.float32([876, 896, 896]), np.float32([64, 512, 512])


def plane(p, h, w):
    return np.frombuffer(p, np.uint16).reshape(h, -1)[:, :w]


def to_frame(rgb):
    """Colours from 0 to 1 as a frame of 4:4:4 with ten bits, bt709."""
    h, w = rgb.shape[:2]
    frame = av.VideoFrame(w, h, "yuv444p10le")
    for p, x in zip(frame.planes, np.moveaxis(np.rint(rgb @ YUV.T * SPAN + BASE).astype(np.uint16), 2, 0)):
        plane(p, h, w)[:] = x
    return frame


def to_rgb(frame):
    yuv = np.stack([plane(p, frame.height, frame.width) for p in frame.planes], -1).astype(np.float32)
    return np.clip((yuv - BASE) / SPAN @ RGB.T, 0, 1)


def frames(path):
    with av.open(str(path)) as box:
        box.streams.video[0].codec_context.thread_type = "AUTO"
        yield from box.decode(video=0)


def write(path, pictures, fps, codec, pixels, options):
    with av.open(str(path), "w", options={"movflags": "+faststart"} if str(path).endswith(".mp4") else {}) as box:
        stream = None
        for i, frame in enumerate(pictures):
            if not stream:
                stream = box.add_stream(codec, rate=fps, options=options)
                c = stream.codec_context
                c.width, c.height, c.pix_fmt = frame.width, frame.height, pixels
                c.color_primaries = c.color_trc = c.colorspace = c.color_range = 1
            frame = frame.reformat(format=pixels)
            frame.pts, frame.time_base = i, Fraction(1) / fps
            box.mux(stream.encode(frame))
        box.mux(stream.encode(None))


def master(raw, out, w, h, fps):
    def pictures():
        while data := raw.read(w * h * 4):
            px = np.frombuffer(data, "<u4").reshape(h, w)
            yield to_frame(np.stack([px >> s & 1023 for s in (0, 10, 20)], -1) / np.float32(1023))

    write(out, pictures(), fps, "libx264", "yuv444p10le", {"preset": "veryfast", "crf": "6"})


def fitted(path, w, h, fps):
    """The master at another size and speed: every second frame for 30 a second, because the mean of two shows each lamp twice."""
    for frame in islice(frames(path), 0, None, 60 // fps):
        if (frame.width, frame.height) == (w, h):
            yield frame
            continue
        # Scaled as light, so that lamps keep their strength. This filter has no negative part, so no lamp gets a ring.
        light = to_rgb(frame) ** 2.2
        light = np.stack([np.asarray(Image.fromarray(x).resize((w, h), Image.Resampling.HAMMING)) for x in np.moveaxis(light, 2, 0)], -1)
        yield to_frame(light ** (1 / 2.2))


def ssim(a, b):
    def blur(x):
        return cv2.GaussianBlur(x, (11, 11), 1.5)

    ma, mb = blur(a), blur(b)
    va, vb, ab = blur(a * a) - ma * ma, blur(b * b) - mb * mb, blur(a * b) - ma * mb
    return float(((2 * ma * mb + 1e-4) * (2 * ab + 9e-4) / ((ma * ma + mb * mb + 1e-4) * (va + vb + 9e-4))).mean())


def judge(source, film, fps):
    """SSIM of the brightness: mean and worst second (every third frame)."""

    def light(frame):
        deep = frame.format.components[0].bits > 8
        y = np.frombuffer(frame.planes[0], np.uint16 if deep else np.uint8).reshape(frame.height, -1)[:, : frame.width]
        return y.astype(np.float32) / (1023 if deep else 255)

    marks = [ssim(light(a), light(b)) for i, (a, b) in enumerate(zip(frames(source), frames(film), strict=True)) if i % 3 == 0]
    second = fps // 3
    return np.mean(marks), min(np.mean(marks[i : i + second]) for i in range(0, len(marks) - second // 2, second))


def weigh(path):
    """Bytes of the whole file, and of what must arrive before the first second can be seen."""
    size = Path(path).stat().st_size
    with av.open(str(path)) as box:
        packets = [(p.pts * p.time_base, p.size) for p in box.demux(video=0) if p.size]
    return size, size - sum(n for t, n in packets if t >= 1)


def deliver(path, mood, shape, folder):
    for name, kind, w, h, fps, limit in FILES[shape]:
        codec, pixels, crfs, options = CODECS[kind]
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            source, tries = Path(tmp) / "source.mkv", {}
            write(source, fitted(path, w, h, fps), fps, "libx264", pixels, {"preset": "ultrafast", "qp": "0"})
            low, high = crfs[0], crfs[-1]
            while low <= high:
                crf = (low + high) // 2
                film = Path(tmp) / f"{crf}.mp4"
                write(film, frames(source), fps, codec, pixels, {**options, "crf": str(crf)})
                size, first = weigh(film)
                fits = size <= limit * 1e6 and first <= FIRST_SECOND
                mean, worst = judge(source, film, fps) if fits else (0, 0)
                tries[crf] = fits and (worst, mean, size, first)
                if fits and worst < GOOD:
                    high = crf - 1
                else:
                    low = crf + 1
            fit = [c for c in tries if tries[c]]
            if not fit:
                raise SystemExit(f"{name or 'wide'}: no setting stays within {limit} MB and {FIRST_SECOND} bytes for the first second")
            crf = max([c for c in fit if tries[c][0] >= GOOD], default=min(fit))
            worst, mean, size, first = tries[crf]
            out = (Path(tmp) / f"{crf}.mp4").replace(Path(folder) / f"world-{mood}{name}.mp4")
            print(f"{out.name}: {codec} crf {crf}, {size / 1e6:.2f} MB, first second {first / 1e3:.0f} KB, SSIM {mean:.4f}, worst second {worst:.4f}", flush=True)


def quick(path, out):
    with av.open(str(path)) as box:
        fps = box.streams.video[0].average_rate
    write(out, frames(path), fps, "libx264", "yuv420p", {"preset": "medium", "crf": "18"})


def check():
    """Eight colours go in as raw frames and must come out of the last file the same, with the right tags."""
    colours = np.float32([[0, 0, 0], [1, 1, 1], [0.5, 0.5, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1], [0.9, 0.6, 0.2], [0.05, 0.06, 0.1]])
    picture = np.repeat(np.repeat(colours[None], 64, 1), 64, 0)
    r, g, b = np.moveaxis(np.rint(picture * 1023).astype(np.uint32), 2, 0)
    with tempfile.TemporaryDirectory() as tmp:
        big, small, half = (Path(tmp) / n for n in ("master.mkv", "film.mp4", "half.mkv"))
        master(io.BytesIO((r | g << 10 | b << 20 | 3 << 30).astype("<u4").tobytes() * 4), big, 512, 64, 60)
        quick(big, small)
        write(half, fitted(big, 256, 32, 30), 30, "libx264", "yuv444p10le", {"qp": "0"})
        for path, step, count in ((big, 64, 4), (small, 64, 4), (half, 32, 2)):
            seen = [f.reformat(format="yuv444p10le") for f in frames(path)]
            assert len(seen) == count, (path.name, len(seen))
            worst = np.abs(to_rgb(seen[-1])[step // 2, step // 2 :: step] - colours).max()
            assert worst < 0.012, (path.name, worst)
        with av.open(str(small)) as box:
            c = box.streams.video[0].codec_context
            tags = [int(x) for x in (c.color_primaries, c.color_trc, c.colorspace, c.color_range)]
            assert tags == [1, 1, 1, 1], tags
        assert weigh(small)[1] == weigh(small)[0]
    same = np.random.default_rng(1).random((64, 64), np.float32)
    assert ssim(same, same) > 0.9999 > ssim(same, same * 0.9)
    print("colours, tags, sizes and SSIM are right")


if __name__ == "__main__":
    what, *args = sys.argv[1:] or ["help"]
    if what == "master":
        master(sys.stdin.buffer, args[0], *map(int, args[1:]))
    elif what in ("quick", "deliver", "check"):
        {"quick": quick, "deliver": deliver, "check": check}[what](*args)
    else:
        raise SystemExit(__doc__)
