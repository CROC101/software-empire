"""Turns the two open hardware datasets into the small files in public/data.

    python -I tools/data.py <buildcores.tar.gz> <linuxhw-dmi.tar.gz> public/data

buildcores-open-db, ODC-By 1.0: use commit ef7e601b78875a931a4ad9fa1ccce7000f3e5ecf and nothing newer,
later commits are CC BY-NC-SA. linuxhw/DMI, CC BY 4.0: commit 57b21bc6fdd863380e99c228c22aafcd1509528c.
Both archives are read without being unpacked. A value that cannot be true (0 mm, year 20117) becomes null.
"""
import collections
import json
import pathlib
import re
import sys
import tarfile

Counter = collections.Counter


def get(d, path):
    for key in path.split("."):
        d = d.get(key) if isinstance(d, dict) else None
    return d


def num(v, lo, hi):
    """A number inside lo..hi, or null."""
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not lo <= v <= hi:
        return None
    return int(v) if v == int(v) else round(v, 2)


def text(v):
    v = re.sub(r"\s+", " ", str(v)).strip() if v not in (None, "", "None") else None
    return v or None


def common(values):
    """The most frequent value, null when there is none."""
    found = Counter(v for v in values if v is not None).most_common(1)
    return found[0][0] if found else None


# transfers per clock: about half of the cards list the memory clock, the rest already list the effective rate
RATE = {"GDDR7": (16, 25000, 36000), "GDDR6X": (16, 18000, 24000), "GDDR6": (8, 9000, 24000), "GDDR5X": (8, 9500, 12500),
        "GDDR5": (4, 2800, 9300), "HBM": (2, 900, 1100), "HBM2": (2, 1300, 2500), "DDR4": (2, 1800, 3300)}  # fmt: skip


def effective(kind, mhz):
    """The memory's effective rate in MT/s, null when the source value fits neither way of writing it."""
    times, lo, hi = RATE.get(kind, (1, 0, 40000))
    return next((num(mhz * t, lo, hi) for t in (1, 2, times) if mhz and lo <= mhz * t <= hi), None)


def color(d):
    return (d.get("color") or [None])[0]


def cpu(d):
    spec = lambda p: get(d, "specifications." + p)
    boost = [num(get(d, f"clocks.{k}.boost"), 0.5, 7) for k in ("performance", "efficiency")]
    return {
        "socket": text(d.get("socket")),
        "arch": text(d.get("microarchitecture")),
        "cores": num(get(d, "cores.total"), 1, 256),
        "p": num(get(d, "cores.performance"), 1, 256),
        "e": num(get(d, "cores.efficiency"), 1, 256),
        "threads": num(get(d, "cores.threads"), 1, 512),
        "base": num(get(d, "clocks.performance.base"), 0.5, 7),
        "boost": max((b for b in boost if b), default=None),
        "l3": num(get(d, "cache.l3"), 0.5, 2000),
        "tdp": num(spec("tdp"), 3, 700),
        "ppt": num(spec("ppt"), 3, 1000),
        "nm": num(float((re.search(r"\d+(?:\.\d+)?", str(spec("lithography"))) or [0])[0]), 1, 100),
        "igpu": text(spec("integratedGraphics.model")),
        "ram": sorted(spec("memory.types") or []),
        "ramMax": num(spec("memory.maxSupport"), 1, 8192),
        "cooler": bool(spec("includesCooler")),
    }


def gpu(d):
    pins = lambda *keys: sum(num(get(d, "power_connectors." + k), 0, 8) or 0 for k in keys)
    return {
        "chip": text(d.get("chipset")),
        "maker": text(d.get("chipset_manufacturer")),
        "vram": num(d.get("memory"), 0.25, 256),
        "vtype": text(d.get("memory_type")),
        "bus": num(d.get("memory_bus"), 32, 4096),
        "mclk": effective(d.get("memory_type"), num(d.get("effective_memory_clock"), 300, 40000)),
        "cores": num(d.get("core_count"), 64, 30000),
        "base": num(d.get("core_base_clock"), 100, 4000),
        "boost": num(d.get("core_boost_clock"), 100, 4000),
        "tdp": num(d.get("tdp"), 10, 800),
        "len": num(d.get("length"), 100, 420),
        "slots": num(d.get("total_slot_width"), 1, 5),
        "p8": pins("pcie_8_pin"),
        "p6": pins("pcie_6_pin"),
        "p16": pins("pcie_12VHPWR", "pcie_12V_2x6"),
        "color": color(d),
    }


def board(d):
    x16 = [s for s in d.get("pcie_slots") or [] if s.get("lanes") == 16]
    lan = [re.search(r"([\d.]+)\s*(G|M)", str(p.get("speed"))) for p in d.get("onboard_ethernet") or []]
    lan = [float(m[1]) / (1 if m[2] == "G" else 1000) for m in lan if m]
    return {
        "ff": text(d.get("form_factor")),
        "socket": text(d.get("socket")),
        "chipset": text(d.get("chipset")),
        "ram": text(get(d, "memory.ram_type")),
        "dimms": num(get(d, "memory.slots"), 1, 16),
        "ramMax": num(get(d, "memory.max"), 1, 8192),
        "m2": sum(1 for s in d.get("m2_slots") or [] if s.get("key") != "E"),
        "x16": num(sum(s.get("quantity") or 0 for s in x16), 0, 8),
        "pcie": max((float(s["gen"]) for s in x16 if re.fullmatch(r"\d(\.\d)?", str(s.get("gen")))), default=None),
        "sata": num(get(d, "storage_devices.sata_6_gb_s"), 0, 24),
        "lan": max(lan, default=None),
        "wifi": bool(d.get("wireless_networking") or re.search(r"wi-?fi", str(get(d, "metadata.name")), re.I)),
        "color": color(d),
    }


def case(d):
    mm = [num(get(d, "dimensions_mm." + k), 60, 900) for k in ("depth", "width", "height")]
    if None in mm:
        found = re.findall(r"\d+(?:\.\d+)?", str(d.get("dimensions") or ""))
        mm = [num(float(v), 60, 900) for v in found[:3]] if len(found) >= 3 else [None] * 3
    if None in mm:
        mm = [None] * 3
    elif "Tower" in str(d.get("form_factor")) and mm[1] > min(mm):
        # some sources write height or width first; a tower is always narrower than it is deep and high
        low = mm.index(min(mm))
        mm[1], mm[low] = mm[low], mm[1]
    return {
        "ff": text(d.get("form_factor")),
        "boards": [b for b in d.get("supported_motherboard_form_factors") or [] if b],
        "side": text(d.get("side_panel")),
        "gpuMax": num(d.get("max_video_card_length"), 100, 600),
        "coolMax": num(d.get("max_cpu_cooler_height"), 20, 300),
        "psuMax": num(d.get("max_psu_length"), 80, 400),
        "psuFf": [p for p in d.get("supported_power_supply_form_factors") or [] if p],
        "d": mm[0],
        "w": mm[1],
        "h": mm[2],
        "vol": num(d.get("volume"), 1, 200),
        "slots": num(d.get("expansion_slots"), 1, 14),
        "bay35": num(d.get("internal_3_5_bays"), 0, 24),
        "bay25": num(d.get("internal_2_5_bays"), 0, 24),
        "color": color(d),
    }


def psu(d):
    # every ATX supply has a CPU plug, so a list without one was never filled in
    listed = bool(get(d, "connectors.eps_8_pin"))
    plug = lambda k, hi: num(get(d, "connectors." + k), 0, hi) if listed else None
    return {
        "ff": text(d.get("form_factor")),
        "watt": num(d.get("wattage"), 100, 3000),
        "eff": text(d.get("efficiency_rating")),
        "modular": text(d.get("modular")),
        "len": num(d.get("length"), 80, 300),
        "p8": plug("pcie_6_plus_2_pin", 16),
        "p16": sum(plug(k, 4) or 0 for k in ("pcie_12vhpwr", "pcie_12v_2x6")) if listed else None,
        "eps": plug("eps_8_pin", 8),
        "sata": plug("sata", 30),
        "color": color(d),
    }


def cooler(d):
    return {
        "water": bool(d.get("water_cooled")),
        "sockets": sorted(set(d.get("cpu_sockets") or [])),
        "height": None if d.get("water_cooled") else num(d.get("height"), 15, 200),
        "rad": num(d.get("radiator_size"), 80, 480),
        "fan": num(d.get("fan_size"), 40, 200),
        "fans": num(d.get("fan_quantity"), 1, 6),
        "rpm": num(d.get("max_fan_rpm"), 200, 8000),
        "noise": num(d.get("max_noise_level"), 5, 80),
        "color": color(d),
    }


def ram(d):
    return {
        "type": text(d.get("ram_type")),
        "so": "SO-DIMM" in str(d.get("form_factor")),
        "speed": num(d.get("speed"), 200, 12000),
        "sticks": num(get(d, "modules.quantity"), 1, 8),
        "each": num(get(d, "modules.capacity_gb"), 0.5, 256),
        "gb": num(d.get("capacity"), 0.5, 2048),
        "cl": num(d.get("cas_latency"), 2, 80),
        "volt": num(d.get("voltage"), 0.9, 2.6),
        "height": num(d.get("height"), 15, 80),
        "rgb": bool(d.get("rgb")),
        "color": color(d),
    }


def ssd(d):
    return {
        "type": text(d.get("storage_type")),
        "ff": text(d.get("form_factor")),
        "bus": text(d.get("interface")),
        "gb": num(d.get("capacity"), 8, 40000),
            }


def fan(d):
    return {
        "size": num(d.get("size"), 40, 200),
        "pack": num(d.get("quantity"), 1, 10),
        # the source files a single rating under "min" and a range under both
        "air": num(d.get("max_airflow") or d.get("min_airflow"), 1, 400),
        "press": num(d.get("static_pressure"), 0.1, 30),
        "noise": num(d.get("max_noise_level") or d.get("min_noise_level"), 1, 80),
        "pwm": bool(d.get("pwm")),
        "led": text(d.get("led")),
        "color": color(d),
    }


def monitor(d):
    return {
        "inch": num(d.get("screen_size"), 5, 110),
        "x": num(get(d, "resolution.horizontalRes"), 640, 16000),
        "y": num(get(d, "resolution.verticalRes"), 480, 9000),
        "hz": num(d.get("refresh_rate"), 24, 1100),
        "panel": text(d.get("panel_type")),
        "ms": num(d.get("response_time"), 0.01, 60),
        "nits": num(d.get("max_brightness"), 50, 5000),
        "sync": text(d.get("adaptive_sync")),
    }


# desk gear: the source fills few fields, so a column stays if anything has it
def words(v):
    out = text(", ".join(x for x in v if isinstance(x, str) and x != "None") if isinstance(v, list) else v)
    return out or None


def flag(v):
    return v if isinstance(v, bool) else None


def keyboard(d):
    return {
        "size": text(d.get("size")), "layout": text(d.get("layout")), "conn": words(d.get("connectivity")),
        "switches": text(d.get("switch_type")), "swap": flag(d.get("hot_swappable")), "caps": text(d.get("keycap_material")),
        "poll": num(d.get("polling_rate"), 100, 32000), "color": color(d),
    }  # fmt: skip


def mouse(d):
    return {
        "conn": words(d.get("connectivity")), "dpi": num(d.get("max_dpi"), 400, 100000), "weight": num(d.get("weight"), 20, 400),
        "shape": text(d.get("shape")), "buttons": num(d.get("buttons"), 2, 30), "poll": num(d.get("polling_rate"), 100, 32000),
        "battery": num(d.get("battery_life"), 1, 5000), "rgb": flag(d.get("rgb")), "color": color(d),
    }  # fmt: skip


def headphones(d):
    return {
        "conn": words(d.get("connection_types")), "cup": text(d.get("ear_cup_type")), "back": text(d.get("headphone_type")),
        "mic": flag(d.get("has_microphone")), "driver": num(d.get("driver_size"), 4, 120), "weight": num(d.get("weight"), 2, 1200),
        "battery": num(d.get("battery_life"), 1, 500), "color": color(d),
    }  # fmt: skip


def speaker(d):
    return {"form": text(d.get("speaker_product_kind")), "weight": num(d.get("weight"), 50, 100000), "color": color(d)}


def webcam(d):
    return {"res": text(d.get("resolution")), "fps": text(d.get("frame_rate")), "conn": words(d.get("connectivity_type"))}


def mic(d):
    return {"conn": words(d.get("connectivity_type")), "pattern": words(d.get("polar_pattern")), "features": words(d.get("features"))}


def mousepad(d):
    return {
        "width": num(get(d, "dimensions_mm.width"), 100, 2000), "depth": num(get(d, "dimensions_mm.depth"), 100, 1200),
        "thick": num(get(d, "dimensions_mm.height"), 0.5, 40), "surface": text(d.get("surface_material")), "color": color(d),
    }  # fmt: skip


def desk(d):
    size = d.get("work_surface_dimensions_mm") or d.get("overall_dimensions_mm") or {}
    return {
        "width": num(size.get("width"), 400, 3000), "depth": num(size.get("depth"), 250, 1600),
        "low": num(get(d, "overall_dimensions_mm.height_min"), 400, 1400), "high": num(get(d, "overall_dimensions_mm.height_max"), 600, 1600),
        "lift": text(d.get("height_adjustment_type")), "load": num(d.get("max_supported_weight_kg"), 10, 500),
    }  # fmt: skip


def chair(d):
    return {
        "seat": words(d.get("seat_surface_materials")), "arms": text(d.get("armrest_adjustability")),
        "lumbar": text(d.get("lumbar_support")), "load": num(d.get("max_user_weight_kg"), 50, 400),
        "width": num(get(d, "dimensions_mm.width"), 300, 1200),
    }  # fmt: skip


GEAR = {"keyboard", "mouse", "headphones", "speaker", "webcam", "mic", "mousepad", "desk", "chair"}
PARTS = {
    "CPU": ("cpu", cpu), "GPU": ("gpu", gpu), "Motherboard": ("board", board), "PCCase": ("case", case),
    "PSU": ("psu", psu), "CPUCooler": ("cooler", cooler), "RAM": ("ram", ram), "Storage": ("ssd", ssd),
    "CaseFan": ("fan", fan), "Monitor": ("monitor", monitor),
    "Keyboard": ("keyboard", keyboard), "Mouse": ("mouse", mouse), "Headphones": ("headphones", headphones),
    "Speaker": ("speaker", speaker), "Webcam": ("webcam", webcam), "Microphone": ("mic", mic),
    "Mousepad": ("mousepad", mousepad), "Desk": ("desk", desk), "Chair": ("chair", chair),
}  # fmt: skip
# without these a part can be neither compared nor built with
NEED = {
    "cpu": ["socket", "cores"], "gpu": ["chip", "vram"], "board": ["ff", "socket", "ram", "dimms"], "case": ["ff"],
    "psu": ["watt", "ff"], "cooler": ["sockets"], "ram": ["type", "speed", "gb"], "ssd": ["type", "ff", "gb"],
    "fan": ["size"], "monitor": ["inch", "x", "hz"],
}  # fmt: skip


def parts(path):
    out = collections.defaultdict(list)
    with tarfile.open(path, "r|gz") as tar:
        for member in tar:
            where = member.name.split("/")
            if not member.isfile() or len(where) != 4 or where[1] != "open-db" or where[2] not in PARTS:
                continue
            d = json.load(tar.extractfile(member))
            kind, read = PARTS[where[2]]
            name, brand = text(get(d, "metadata.name")), text(get(d, "metadata.manufacturer"))
            row = read(d)
            if not name or not brand or any(row[k] in (None, []) for k in NEED.get(kind, [])):
                continue
            head = {"id": d["opendb_id"][:8], "brand": brand, "name": name}
            year = num(get(d, "metadata.releaseYear"), 1998, 2026)
            shops = len(get(d, "identifiers.retailer_listings") or [])
            out[kind].append((-shops, -(year or 0), name, {**head, "year": year, **row}))
    done = {}
    for kind, rows in out.items():
        rows.sort(key=lambda r: r[:3])  # sold in the most shops first, then newest
        seen, keep = set(), []
        for *_, row in rows:
            key = row["name"].lower()
            if key not in seen and row["id"] not in seen:
                seen |= {key, row["id"]}
                keep.append(row)
        done[kind] = keep
    # cards with one chip share its shader count, memory bus and memory speed: fill the gaps from the others
    chips = collections.defaultdict(list)
    for row in done["gpu"]:
        chips[row["chip"], row["vram"]].append(row)
    for group in chips.values():
        for key in ("cores", "bus", "mclk", "year"):
            usual = common(r[key] for r in group)
            for row in group:
                row[key] = row[key] or usual
    return done


VENDOR = {
    "ASUSTek Computer": "ASUS", "Hewlett-Packard": "HP", "Samsung Electronics": "Samsung", "Timi": "Xiaomi",
    "Intel Client Systems": "Intel", "HUAWEI": "Huawei", "Micro Computer (HK) Tech Limited": "Minisforum",
    "AZW": "Beelink", "BESSTAR Tech": "Minisforum", "LG Electronics": "LG", "Gigabyte Technology": "Gigabyte",
}  # fmt: skip
# these folders name the mainboard of a home-built PC, not a model that was sold as one
LOOSE = {
    "ASUSTek Computer", "Gigabyte Technology", "MSI", "ASRock", "Intel", "Others", "Biostar", "ECS", "Supermicro",
    "Foxconn", "Huanan", "Pegatron", "AMI", "Acidanthera", "Notebook", "Insyde", "GPU Company", "Fanless Mini PC", "AIO",
}  # fmt: skip
SHAPE = {
    "Notebook": ("laptop", "โน้ตบุ๊ก"), "Convertible": ("laptop", "พับจอได้"), "Desktop": ("desktop", "ตั้งโต๊ะ"),
    "All In One": ("desktop", "ออลอินวัน"), "Mini Pc": ("desktop", "มินิพีซี"),
}  # fmt: skip
JUNK = re.compile(r"filled|o\.e\.m|default|unknown|not spec|undefined|genuine|engineering|0000|1234567|^version$|^others$|^\W*$", re.I)


SERIAL = re.compile(r"\b1S\w{10,}|\d{7,}")


def chip(v):
    v = re.sub(r"\((R|TM|tm|r)\)|®|™|@.*|\bCPU\b|\bProcessor\b|with Radeon.*|w/ Radeon.*|\b\w+-Core\b|\bAPU\b", " ", v)
    v = re.sub(r"\d+th Gen|\d+(nd|rd) Gen|with AMD.*|(Radeon )?\bR\d+$|Radeon R\d.*|, \d+ .*|\d+ Compute Cores.*|[ .]+$|echnology", " ", v, flags=re.I)
    v = re.sub(r"^(?=(Pentium|Celeron|Core|Atom|Xeon)\b)", "Intel ", " ".join(v.split()))
    v = text(re.sub(r"^(?=(Athlon|Turion|Sempron|Phenom|Ryzen|Opteron)\b)", "AMD ", v))
    v = re.sub(r"( Mobile)? (processor|Technology)\b.*|(?<=[A-Z]-\d\d)\w+$| \(.*$", "", v or "", flags=re.I)
    return v if re.match(r"(Intel|AMD|Apple|VIA|Qualcomm|Snapdragon) .*\d", v) and not JUNK.search(v) else None


def gigabytes(v):
    m = re.fullmatch(r"(\d+) (MB|GB|TB)", v or "")
    return int(m[1]) * {"MB": 1 / 1024, "GB": 1, "TB": 1024}[m[2]] if m else None


def machine(report):
    """What one dmidecode report says about the computer."""
    out = {"cpu": None, "cores": None, "threads": None, "year": None, "max": None, "slots": 0, "gb": 0}
    out |= {"type": None, "speed": None}
    for block in report.split("\n\n"):
        lines = block.strip().split("\n")
        if len(lines) < 3:
            continue
        f = dict(l.split(": ", 1) for l in map(str.strip, lines[2:]) if ": " in l)
        if lines[1] == "BIOS Information":
            year = re.search(r"(\d{4})$", f.get("Release Date", ""))
            out["year"] = num(int(year[1]), 2003, 2026) if year else None
        elif lines[1] == "Processor Information" and not out["cpu"] and "Central" in f.get("Type", ""):
            out["cpu"] = chip(f.get("Version", ""))
            for key, field in (("cores", "Core Count"), ("threads", "Thread Count")):
                out[key] = num(int(f[field]), 1, 256) if f.get(field, "").isdigit() else None
        elif lines[1] == "Physical Memory Array" and f.get("Use") == "System Memory":
            out["max"] = gigabytes(f.get("Maximum Capacity"))
        elif lines[1] == "Memory Device" and "Flash" not in f.get("Type", ""):
            out["slots"] += 1
            size = gigabytes(f.get("Size"))
            if size:
                out["gb"] += size
                kind = re.match(r"(LP)?DDR\d", f.get("Type", ""))
                out["type"] = out["type"] or (kind and kind[0])
                speed = re.match(r"\d+", f.get("Speed", ""))
                out["speed"] = out["speed"] or (num(int(speed[0]), 200, 12000) if speed else None)
    return out


def machines(path):
    models, spelled = collections.defaultdict(list), {}
    with tarfile.open(path, "r|gz") as tar:
        for member in tar:
            where = member.name.split("/")
            if not member.isfile() or len(where) != 6 or where[1] not in SHAPE:
                continue
            _, shape, vendor, _, model, _ = where
            if vendor in LOOSE and (shape == "Desktop" or vendor in {"Others", "Notebook", "AMI", "Acidanthera", "AIO"}):
                continue
            if JUNK.search(model):
                continue
            found = machine(tar.extractfile(member).read().decode("utf-8", "replace"))
            if found["cpu"]:
                brand = VENDOR.get(vendor, vendor)
                name = re.sub(r"_.*$| 1S\w{8,}", "", model)
                if vendor == "Lenovo":  # ends with a machine type: the same model for a buyer
                    short = re.sub(r" (?=\d*[A-Z]*\d)[0-9A-Z&]{4,12}$", "", name)
                    name = short if re.search(r"\d", short) else name
                else:
                    name = re.sub(r"( (Notebook|Laptop))? PC.*$| (Notebook|Laptop)$", "", name)
                name = re.sub(rf"^({re.escape(brand)}|{re.escape(vendor)}) ", "", name, flags=re.I).strip(" -,")
                if len(name) > 1 and not SERIAL.search(name):
                    models[shape, brand, spelled.setdefault((brand, name.lower()), name)].append(found)
    out = {"laptop": [], "desktop": []}
    for (shape, brand, name), seen in models.items():
        kind, label = SHAPE[shape]
        cpus = Counter(s["cpu"] for s in seen).most_common(4)
        if not re.search(r"\d", name) and len({s["cpu"] for s in seen}) > 8:
            continue  # "Pavilion" or "VivoBook" alone is a whole family, not one machine
        # one report in ten may carry a wrong BIOS date, and cores belong to the threads of the same machine
        years = sorted(s["year"] for s in seen if s["year"])
        top = max(((s["cores"], s["threads"]) for s in seen if s["cores"] and (s["threads"] or 0) >= s["cores"]), default=(None, None))
        full = [s for s in seen if s["max"] and 1 <= s["max"] <= 512]
        # slots: soldered memory (LPDDR) reports every chip as a slot, and no laptop has more than four
        row = {
            "id": None, "brand": brand, "name": name, "year": years[len(years) // 10] if years else None,
            "form": label, "cpu": [c for c, _ in cpus],
            "cores": top[0], "threads": top[1],
            "ram": common(s["type"] for s in seen), "speed": max((s["speed"] for s in seen if s["speed"]), default=None),
            "gb": num(max((s["gb"] for s in seen), default=0), 0.25, 512), "ramMax": num(common(s["max"] for s in full), 1, 512),
            "slots": num(common(s["slots"] for s in seen if s["slots"] and not (s["type"] or "").startswith("LP")), 1, 4 if kind == "laptop" else 16), "seen": len(seen),
        }  # fmt: skip
        if row["ramMax"] and row["gb"] and row["gb"] > row["ramMax"]:
            row["ramMax"] = row["gb"]  # the BIOS claims less than somebody has already fitted
        out[kind].append(row)
    for rows in out.values():
        # recent models first: the most reported ones overall are over ten years old
        rows.sort(key=lambda r: ((r["year"] or 0) < 2022, -r["seen"], r["brand"], r["name"]))
        for row in rows:
            row["id"] = re.sub(r"[^a-z0-9]+", "-", f"{row['brand']} {row['name']}".lower()).strip("-")
        ids = Counter()
        for row in rows:
            ids[row["id"]] += 1
            if ids[row["id"]] > 1:
                row["id"] += f"-{ids[row['id']]}"
    return out


def check(files):
    """Stops the run rather than ship a broken list: ids are links, and a serial number would name somebody's machine."""
    for kind, rows in files.items():
        assert len(rows) > (50 if kind in GEAR else 500), f"{kind}: only {len(rows)} rows"
        assert len({r["id"] for r in rows}) == len(rows), f"{kind}: repeated id"
    for row in files["laptop"] + files["desktop"]:
        assert not SERIAL.search(row["name"]), f"looks like a serial number: {row['name']}"


def main(parts_tar, dmi_tar, target):
    sys.stdout.reconfigure(encoding="utf-8")
    target = pathlib.Path(target)
    files = {**parts(parts_tar), **machines(dmi_tar)}
    check(files)
    counts = {}
    for kind, rows in files.items():
        cols = [c for c in rows[0] if sum(r[c] is None for r in rows) < (1 if kind in GEAR else 0.95) * len(rows)]
        body = json.dumps({"cols": cols, "rows": [[r[c] for c in cols] for r in rows]}, ensure_ascii=False, separators=(",", ":"))
        (target / f"{kind}.json").write_text(body.replace("],[", "],\n[") + "\n", encoding="utf-8", newline="\n")
        counts[kind] = len(rows)
        blank = {c: round(100 * sum(r[c] is None for r in rows) / len(rows)) for c in cols}
        print(kind, len(rows), f"{len(body.encode()) // 1024} KB", {c: p for c, p in blank.items() if p > 4})
    print(json.dumps(counts))


if __name__ == "__main__":
    main(*sys.argv[1:])
