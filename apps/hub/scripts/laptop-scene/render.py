# Renders both lights and packs them for the web: python render.py <blender> <out dir>
import glob, os, shutil, subprocess, sys
from PIL import Image

blender, web = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(web, exist_ok=True)


def scene(theme, frames, width, samples, blur, out):
    subprocess.run([blender, "-b", "--factory-startup", "-P", "scene.py", "--", "--theme", theme, "--frames", frames, "--width", str(width), "--samples", str(samples), "--blur", str(blur), "--out", out], cwd=here, check=True, stdout=subprocess.DEVNULL)


for theme in ("night", "day"):
    scene(theme, "1,54", 2880, 220, 0, os.path.join(here, "still"))
    for frame, name in ((1, "closed"), (54, "open")):
        im = Image.open(os.path.join(here, "still", "%s-%03d.png" % (theme, frame))).convert("RGB")
        im.save(os.path.join(web, "%s-%s.webp" % (theme, name)), quality=84, method=6)
        im.resize((1440, 810), Image.LANCZOS).save(os.path.join(web, "%s-%s-1440.webp" % (theme, name)), quality=82, method=6)
    print("still", theme, flush=True)
for theme in ("night", "day"):
    move = os.path.join(here, "move")
    scene(theme, "1-54", 1920, 64, 1, move)
    order = list(range(1, 55)) + [54] * 8 + list(range(54, 0, -1))
    seq = os.path.join(here, "seq-" + theme)
    os.makedirs(seq, exist_ok=True)
    for i, f in enumerate(order):
        shutil.copy(os.path.join(move, "%s-%03d.png" % (theme, f)), os.path.join(seq, "%03d.png" % i))
    # a key frame every 9 frames keeps seeking to the closing half quick
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", os.path.join(seq, "%03d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-g", "9", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", os.path.join(web, theme + ".mp4")], check=True)
    print("move", theme, os.path.getsize(os.path.join(web, theme + ".mp4")) // 1024, "KB", flush=True)
