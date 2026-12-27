"""Places on the canal of the crocodile house: one landscape for all apps, one file per place (`place_<name>.py`).
blender -b --factory-startup --python-exit-code 1 -P places.py -- --place commerce --cam wide|phone --sun night|dawn|day|dusk --width 2400 --samples 64 --out x.png --data on
`--data on` also writes x-depth.png (1 / distance), x-mask.png (red water, green leaves and cloth, blue lamps) and x.json (lamps and boats in percent of the picture)."""
import importlib, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shore import *

build = getattr(importlib.import_module("place_" + PLACE), PLACE)
landscape()
build()
haze()
rest = set(bpy.data.objects)
lights()
sky = set(bpy.data.objects) - rest
eye = camera()
if arg("boats", ""):
    boats(os.path.dirname(OUT), sky)
else:
    shoot(OUT, arg("samples", 48), arg("exposure", 0.0))
if arg("data", "off") == "on":
    data(eye, os.path.splitext(OUT)[0])
