"""Turn the rendered frames of story.py into the webp frames the /crocbyte page draws.

python story-encode.py <dir with wide/ and tall/> <apps/hub/public/crocbyte/story>
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

SHAPES = {"wide": (1920, 1080), "tall": (810, 1620)}


def encode(job):
    source, target, size = job
    picture = Image.open(source).convert("RGB")
    picture.resize(size, Image.LANCZOS).save(target, "WEBP", quality=62, method=5)
    return target.stat().st_size


if __name__ == "__main__":
    source, target = Path(sys.argv[1]), Path(sys.argv[2])
    for shape, size in SHAPES.items():
        out = target / shape
        out.mkdir(parents=True, exist_ok=True)
        # numbered 0, 1, 2 … whatever step the render used
        frames = sorted((source / shape).glob("*.png"))
        jobs = [(f, out / f"{i:03}.webp", size) for i, f in enumerate(frames)]
        with ThreadPoolExecutor(6) as pool:
            total = sum(pool.map(encode, jobs))
        print(shape, len(jobs), "frames", total // 2**20, "MB")
