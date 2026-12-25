"""Outline of a letter in, the lines a pen would draw out: rasterise, thin to one pixel, trace."""
import re
import cv2
import numpy as np

PAD = 6


def contours(d):
    out, cur = [], []
    for command, args in re.findall(r"([MLQZ])([^MLQZ]*)", d):
        p = np.array(args.split(), float).reshape(-1, 2)
        if command == "M":
            cur = [p[0]]
        elif command == "L":
            cur.append(p[0])
        elif command == "Q":
            a, (c, b) = cur[-1], p
            cur += [(1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b for t in np.linspace(0, 1, 13)[1:]]
        elif len(cur) > 2:
            out.append(np.array(cur))
    return out


def fill(d):
    """Non-zero fill at one pixel per unit, so overlapping contours do not punch holes."""
    shapes = contours(d)
    every = np.concatenate(shapes)
    origin = np.floor(every.min(0)) - PAD
    size = (np.ceil(every.max(0) - origin) + PAD).astype(int)
    winding = np.zeros(size[::-1], np.int16)
    for shape in shapes:
        mask = np.zeros(size[::-1], np.uint8)
        cv2.fillPoly(mask, [np.round(shape - origin).astype(np.int32)], 1)
        x, y = shape[:, 0], shape[:, 1]
        winding += mask.astype(np.int16) * (1 if np.dot(x, np.roll(y, -1)) > np.dot(y, np.roll(x, -1)) else -1)
    return (winding != 0).astype(np.uint8), origin


def thin(image):
    """Zhang-Suen thinning."""
    a = image.copy()
    while True:
        changed = False
        for step in (0, 1):
            p = [np.roll(np.roll(a, dy, 0), dx, 1) for dy, dx in
                 ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]
            n = sum(p)
            turns = sum((p[i] == 0) & (p[(i + 1) % 8] == 1) for i in range(8))
            first = (p[0] * p[2] * p[4], p[2] * p[4] * p[6]) if step == 0 else (p[0] * p[2] * p[6], p[0] * p[4] * p[6])
            gone = (a == 1) & (n >= 2) & (n <= 6) & (turns == 1) & (first[0] == 0) & (first[1] == 0)
            if gone.any():
                a[gone] = 0
                changed = True
        if not changed:
            return a


def graph(skeleton):
    on = {(int(x), int(y)) for y, x in zip(*np.nonzero(skeleton))}

    def near(p):
        x, y = p
        for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, 1), (-1, -1), (1, -1)):
            q = (x + dx, y + dy)
            # a diagonal step that two straight steps already cover would fake a junction
            if q in on and not (dx and dy and ((x + dx, y) in on or (x, y + dy) in on)):
                yield q

    links = {p: list(near(p)) for p in on}
    node_of, nodes = {}, []
    for p in sorted(on):
        if len(links[p]) == 2 or p in node_of:
            continue
        group, todo = [], [p]
        node_of[p] = len(nodes)
        while todo:
            q = todo.pop()
            group.append(q)
            if len(links[q]) > 2:
                for r in links[q]:
                    if len(links[r]) > 2 and r not in node_of:
                        node_of[r] = len(nodes)
                        todo.append(r)
        nodes.append(np.mean(group, 0))
    edges, used = [], set()

    def walk(start, step):
        path, before = [start, step], start
        while path[-1] not in node_of:
            ahead = [q for q in links[path[-1]] if q != before]
            before = path[-1]
            path.append(ahead[0])
        return path

    for p in sorted(node_of):
        for q in links[p]:
            if (p, q) in used or node_of.get(q) == node_of[p]:
                continue
            path = walk(p, q)
            used |= {(path[0], path[1]), (path[-1], path[-2])}
            a, b = node_of[path[0]], node_of[path[-1]]
            points = [nodes[a], *map(np.array, path[1:-1]), nodes[b]]
            edges.append({"ends": [a, b], "p": np.array(points, float)})
    # rings with no junction at all
    seen = {tuple(q) for e in edges for q in e["p"].astype(int)} | set(node_of)
    for p in sorted(on):
        if p in seen or len(links[p]) != 2:
            continue
        path, before = [p, links[p][0]], p
        while path[-1] != p:
            ahead = [q for q in links[path[-1]] if q != before]
            before = path[-1]
            path.append(ahead[0])
        seen |= set(path)
        n = len(nodes)
        nodes.append(np.array(p, float))
        edges.append({"ends": [n, n], "p": np.array(path, float)})
    return nodes, edges


def length(points):
    return float(np.linalg.norm(np.diff(points, axis=0), axis=1).sum())


def prune(edges, spur):
    """Thinning grows short hairs at corners: drop the ones that end in the air."""
    degree = {}
    for e in edges:
        for n in e["ends"]:
            degree[n] = degree.get(n, 0) + 1
    return [e for e in edges
            if not (length(e["p"]) < spur and sorted(degree[n] > 1 for n in e["ends"]) == [False, True])]


def join(edges):
    """At every junction the pen goes on the straightest way."""
    at = {}
    for i, e in enumerate(edges):
        for side, n in enumerate(e["ends"]):
            at.setdefault(n, []).append((i, side))

    def heading(i, side):
        p = edges[i]["p"] if side == 0 else edges[i]["p"][::-1]
        far = p[min(len(p) - 1, 30)] - p[0]
        return far / (np.linalg.norm(far) or 1)

    mate = {}
    for ends in at.values():
        pairs = sorted((float(np.dot(heading(*a), heading(*b))), a, b)
                       for k, a in enumerate(ends) for b in ends[k + 1:])
        for dot, a, b in pairs:
            if a not in mate and b not in mate and (dot < 0.1 or len(ends) == 2):
                mate[a], mate[b] = b, a
    done, strokes = set(), []
    starts = [(i, s) for i in range(len(edges)) for s in (0, 1) if (i, s) not in mate]
    for i, side in starts + [(i, 0) for i in range(len(edges))]:
        if i in done:
            continue
        points = []
        while i not in done:
            done.add(i)
            p = edges[i]["p"] if side == 0 else edges[i]["p"][::-1]
            points.extend(p[1 if points else 0:])
            if (i, 1 - side) not in mate:
                break
            i, side = mate[(i, 1 - side)]
        strokes.append(np.array(points))
    return strokes


def smooth(points):
    if len(points) > 12:
        padded = np.concatenate([np.repeat(points[:1], 5, 0), points, np.repeat(points[-1:], 5, 0)])
        kernel = np.ones(11) / 11
        soft = np.stack([np.convolve(padded[:, k], kernel, "valid") for k in (0, 1)], 1)
        points = np.concatenate([points[:1], soft[1:-1], points[-1:]])
    out = cv2.approxPolyDP(points.astype(np.float32), 2.5, False)[:, 0]
    # OpenCV drops the last point of a ring: put it back, or the pen stops one side short
    if np.linalg.norm(points[0] - points[-1]) < 3 and np.linalg.norm(out[0] - out[-1]) >= 3:
        out = np.concatenate([out, out[:1]])
    return out


def centre(d):
    """The pen strokes of an outline as a path, and how wide the pen has to be."""
    image, origin = fill(d)
    skeleton = thin(image)
    width = float(np.median(cv2.distanceTransform(image, cv2.DIST_L2, 5)[skeleton == 1])) * 2
    width = min(width, 60)  # a lone disc is all "line": no stroke of this font is wider
    _, edges = graph(skeleton)
    strokes = join(prune(prune(edges, width * 1.2), width * 0.8))
    # a blob too small to have a line (a full stop, the dot of an i) is one touch of the pen
    count, _, stats, middle = cv2.connectedComponentsWithStats(image)
    for i in range(1, count):
        x, y, w, h = stats[i, :4]
        inside = [((t[:, 0] >= x - 2) & (t[:, 0] <= x + w + 2) & (t[:, 1] >= y - 2) & (t[:, 1] <= y + h + 2)) for t in strokes]
        # a solid disc (a bullet) thins to a tick, which is not its shape
        solid = min(w, h) > width * 1.5 and max(w, h) < min(w, h) * 1.6 and stats[i, 4] > w * h * 0.65
        if solid:
            strokes = [t for t, at in zip(strokes, inside) if not at.all()]
        if solid or not any(at.any() and length(t) > width * 0.5 for t, at in zip(strokes, inside)):
            radius = (min(w, h) - width) / 2
            if radius < width / 4:
                strokes.append(np.array([middle[i], middle[i] + (1, 0)]))
            else:  # a bullet: fill it by going round
                turn = np.linspace(0, 2 * np.pi, 13)
                strokes.append(middle[i] + radius * np.stack([np.cos(turn), np.sin(turn)], 1))
    out = []
    for s in strokes:
        # written from the top or the left, as a hand does
        if s[0][0] + s[0][1] * 0.6 > s[-1][0] + s[-1][1] * 0.6:
            s = s[::-1]
        p = np.round(smooth(s) + origin).astype(int) if len(s) > 1 else np.round(s + origin).astype(int)
        parts = [f"M{p[0][0]} {p[0][1]}"]
        for i in range(1, len(p) - 1):
            mid = np.round((p[i] + p[i + 1]) / 2).astype(int)
            parts.append(f"Q{p[i][0]} {p[i][1]} {mid[0]} {mid[1]}")
        parts.append(f"L{p[-1][0]} {p[-1][1]}")
        out.append((float(s[:, 0].min()), "".join(parts)))
    return "".join(part for _, part in sorted(out, key=lambda o: o[0])), width
