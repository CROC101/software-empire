// Paints the cut pieces of a garment flat, in millimetres with y down: this canvas is the cloth of the sewn 3D garment.
export function shapes(m) {
  return (m.shapes ??= m.panels.map((p) => {
    const segs = p.segs.map(([n, pts]) => [
        n,
        pts.map(([x, y]) => [x * 1000, (m.sheet[1] - y) * 1000]),
      ]),
      all = segs.flatMap((s) => s[1]),
      xs = all.map((q) => q[0]),
      ys = all.map((q) => q[1]),
      path = new Path2D();
    let area = 0;
    all.forEach((q, i) => {
      const r = all[(i + 1) % all.length];
      area += q[0] * r[1] - r[0] * q[1];
      path[i ? "lineTo" : "moveTo"](q[0], q[1]);
    });
    path.closePath();
    return {
      id: p.id,
      segs,
      path,
      turn: Math.sign(area),
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(...ys),
      y1: Math.max(...ys),
    };
  }));
}
const light = (h) => {
  const n = parseInt(h.slice(1), 16);
  return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};
const line = (c, pts) => {
  c.beginPath();
  for (const q of pts) c.lineTo(q[0], q[1]);
  c.stroke();
};
const inset = (p, pts, d) =>
  pts.map((q, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [q[0] - ((b[1] - a[1]) / l) * d * p.turn, q[1] + ((b[0] - a[0]) / l) * d * p.turn];
  });
function walk(p, pts, step, fn) {
  // fn(x, y, inward x, inward y, number) every step mm
  let left = 0,
    n = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1],
      dx = pts[i][0] - a,
      dy = pts[i][1] - b,
      l = Math.hypot(dx, dy);
    if (!l) continue;
    let s = left;
    for (; s < l; s += step)
      fn(a + (dx * s) / l, b + (dy * s) / l, (-dy / l) * p.turn, (dx / l) * p.turn, n++);
    left = s - l;
  }
}
function stitch(c, pts, col, w = 1.5) {
  c.save();
  c.lineCap = "round";
  c.setLineDash([4, 3]);
  c.lineWidth = w + 1.1;
  c.strokeStyle = "rgba(0,0,0,.36)";
  c.translate(0.6, 1);
  line(c, pts);
  c.translate(-0.6, -1);
  c.lineWidth = w;
  c.strokeStyle = col;
  line(c, pts);
  c.restore();
}
const ink = (c, col, w) => {
  c.strokeStyle = col;
  c.lineWidth = w;
};
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const TRIM = {
  rib(c, p, pts, d, th) {
    ink(c, "rgba(0,0,0,.10)", d * 2);
    line(c, pts);
    walk(p, pts, 2.3, (x, y, a, b, n) => {
      ink(c, n % 2 ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.34)", 1.3);
      line(c, [
        [x, y],
        [x + a * d, y + b * d],
      ]);
    });
    ink(c, "rgba(0,0,0,.42)", 1.8);
    line(c, inset(p, pts, d));
    stitch(c, inset(p, pts, d + 4), th);
  },
  hem(c, p, pts, d, th) {
    ink(c, "rgba(0,0,0,.18)", 2.4);
    line(c, inset(p, pts, d + 1.6));
    stitch(c, inset(p, pts, d), th);
    stitch(c, inset(p, pts, d - 7), th);
  },
  bind(c, p, pts, d, th) {
    ink(c, "rgba(0,0,0,.20)", d * 2);
    line(c, pts);
    ink(c, "rgba(0,0,0,.45)", 1.5);
    line(c, inset(p, pts, d));
    stitch(c, inset(p, pts, d - 3), th, 1.2);
  },
  band(c, p, pts, d, th) {
    ink(c, "rgba(0,0,0,.10)", d * 2);
    line(c, pts);
    ink(c, "rgba(0,0,0,.5)", 2);
    line(c, inset(p, pts, d));
    stitch(c, inset(p, pts, d - 4), th);
    stitch(c, inset(p, pts, 5), th);
  },
  gather(c, p, pts, d, th) {
    walk(p, pts, 3.1, (x, y, a, b, n) => {
      const l = d * (1 + rnd() * 1.5);
      ink(c, n % 2 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.30)", 1 + rnd() * 1.6);
      line(c, [
        [x, y],
        [x + a * l, y + b * l],
      ]);
    });
    for (const k of [0.25, 0.62, 1]) stitch(c, inset(p, pts, d * k), th, 1.2);
  },
  fringe(c, p, pts, d) {
    walk(p, pts, 2.6, (x, y, a, b, n) => {
      ink(c, n % 2 ? "rgba(20,14,8,.72)" : "rgba(255,248,230,.5)", 1.5);
      line(c, [
        [x, y],
        [x + a * d, y + b * d],
      ]);
    });
  },
};
const PRINT = {
  tape(c, p) {
    const w = 64,
      u = 22,
      L = 990;
    c.save();
    c.translate((p.x0 + p.x1) / 2, p.y0 + (p.y1 - p.y0) * 0.5);
    c.rotate(p.id === "B" ? 0.66 : -0.66);
    c.fillStyle = "rgba(0,0,0,.30)";
    c.fillRect(-L, -w / 2, L * 2, w + 7);
    c.fillStyle = "#f2bd22";
    c.fillRect(-L, -w / 2, L * 2, w);
    c.fillStyle = "#1d1c1b";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "700 17px Anuphan";
    for (let i = -45; i <= 45; i++) {
      const x = i * u,
        n = ((i + 90) % 90) + 1;
      c.fillRect(x - 0.9, -w / 2, 1.8, 14);
      c.fillRect(x - 0.9, w / 2 - 14, 1.8, 14);
      c.fillRect(x + u / 2 - 0.6, -w / 2, 1.2, 8);
      c.fillRect(x + u / 2 - 0.6, w / 2 - 8, 1.2, 8);
      c.fillStyle = n % 10 ? "#1d1c1b" : "#b3261e";
      c.fillText(n, x + u / 2, 1);
      c.fillStyle = "#1d1c1b";
    }
    c.restore();
  },
  check(c, p, k) {
    const cx = (p.x0 + p.x1) / 2,
      s = 60,
      lo = k.pale ? "rgba(150,26,20,.62)" : "rgba(12,8,6,.46)",
      hi = k.pale ? "rgba(28,40,70,.55)" : "rgba(255,246,226,.62)";
    for (let i = -14; i < 14; i++) {
      const x = cx + i * s;
      c.fillStyle = lo;
      c.fillRect(x - 14, p.y0, 28, p.y1 - p.y0);
      c.fillStyle = hi;
      c.fillRect(x + 27, p.y0, 2.6, p.y1 - p.y0);
      c.fillRect(x + 32, p.y0, 2.6, p.y1 - p.y0);
    }
    for (let y = p.y1; y > p.y0 - s; y -= s) {
      c.fillStyle = lo;
      c.fillRect(p.x0, y - 28, p.x1 - p.x0, 28);
      c.fillStyle = hi;
      c.fillRect(p.x0, y - 46, p.x1 - p.x0, 2.6);
      c.fillRect(p.x0, y - 41, p.x1 - p.x0, 2.6);
    }
  },
  stripe(c, p, k) {
    c.fillStyle = k.pale ? "#24406b" : "#efe8d8";
    for (let y = p.y1 - 60; y > p.y0; y -= 46) c.fillRect(p.x0, y, p.x1 - p.x0, 20);
  },
  chalk(c, p, k) {
    const col = k.pale ? "rgba(36,64,107,.86)" : "rgba(255,252,240,.86)",
      cx = (p.x0 + p.x1) / 2,
      w = p.x1 - p.x0,
      h = p.y1 - p.y0;
    const rough = (pts, d) => {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.globalAlpha = 0.5;
        c.translate((rnd() - 0.5) * 2, (rnd() - 0.5) * 2);
        c.setLineDash(d ?? []);
        ink(c, col, 1.7);
        line(c, pts);
        c.restore();
      }
    };
    for (const [, pts] of p.segs) rough(inset(p, pts, 17), [15, 8]);
    rough(
      [
        [cx, p.y0 + 20],
        [cx, p.y1 - 8],
      ],
      [42, 8, 8, 8],
    );
    rough([
      [p.x0 + 6, p.y0 + h * 0.44],
      [p.x1 - 6, p.y0 + h * 0.44],
    ]);
    for (const [x, y] of [
      [-0.22, 0.58],
      [0.22, 0.58],
      [-0.22, 0.8],
      [0.22, 0.8],
    ]) {
      const a = cx + x * w * 0.7,
        b = p.y0 + y * h;
      rough([
        [a - 13, b - 13],
        [a + 13, b + 13],
      ]);
      rough([
        [a + 13, b - 13],
        [a - 13, b + 13],
      ]);
    }
    c.fillStyle = col;
    c.font = "600 34px Anuphan";
    c.textAlign = "left";
    c.fillText(p.id === "B" ? "หลัง ×1" : "หน้า ×1", cx + 16, p.y0 + h * 0.44 - 12);
    c.fillText(`${Math.round(h / 10)} ซม.`, cx + 16, p.y0 + h * 0.7);
  },
  words(c, p, k, o, prod) {
    const s = (o.words || "ตัดสด").slice(0, 18),
      leg = prod.kind === "bottom" && !prod.wide,
      room = prod.id === "scarf" ? 900 : leg ? 420 : prod.wide ? 460 : 300;
    if (p.id === "B" && !prod.wide) return;
    c.save();
    c.translate(
      leg ? p.x0 + (p.x1 - p.x0) * 0.24 : (p.x0 + p.x1) / 2,
      p.y0 +
        (p.y1 - p.y0) *
          (prod.id === "scarf"
            ? 0.5
            : prod.kind === "one"
              ? 0.3
              : leg
                ? 0.62
                : prod.wide
                  ? 0.72
                  : 0.4),
    );
    if (leg) c.rotate(-Math.PI / 2);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "100px Chonburi";
    const f = Math.min(150, (100 * room) / c.measureText(s).width);
    c.font = `${f}px Chonburi`;
    c.fillStyle = k.pale ? "#b3261e" : "#efe8d8";
    c.fillText(s, 0, 0);
    c.restore();
  },
};
const EXTRA = {
  hoodie(c, p, th) {
    if (p.id !== "F") return;
    const x = (p.x0 + p.x1) / 2,
      y = p.y1 - 88,
      k = [
        [x - 165, y],
        [x - 165, y - 95],
        [x - 108, y - 215],
        [x + 108, y - 215],
        [x + 165, y - 95],
        [x + 165, y],
        [x - 165, y],
      ];
    c.fillStyle = "rgba(0,0,0,.09)";
    c.beginPath();
    for (const q of k) c.lineTo(...q);
    c.fill();
    ink(c, "rgba(0,0,0,.4)", 3);
    line(c, k);
    stitch(
      c,
      k.map(([a, b]) => [x + (a - x) * 0.96, y - 100 + (b - y + 100) * 0.95]),
      th,
    );
  },
  pants(c, p, th) {
    const x = (p.x0 + p.x1) / 2,
      t = p.y0;
    if (p.id === "B")
      for (const s of [-1, 1]) {
        const a = x + s * 105,
          k = [
            [a - 62, t + 95],
            [a + 62, t + 95],
            [a + 60, t + 205],
            [a, t + 238],
            [a - 60, t + 205],
            [a - 62, t + 95],
          ];
        c.fillStyle = "rgba(0,0,0,.10)";
        c.beginPath();
        for (const q of k) c.lineTo(...q);
        c.fill();
        ink(c, "rgba(0,0,0,.45)", 2.6);
        line(c, k);
        stitch(
          c,
          k.map(([u, v]) => [a + (u - a) * 0.93, t + 165 + (v - t - 165) * 0.94]),
          th,
          2,
        );
        stitch(
          c,
          [
            [a - 56, t + 140],
            [a, t + 162],
            [a + 56, t + 140],
          ],
          th,
          2,
        );
      }
    else {
      const f = [
        [x + 34, t + 44],
        [x + 34, t + 150],
        [x + 24, t + 182],
        [x, t + 196],
      ];
      ink(c, "rgba(0,0,0,.5)", 2.4);
      line(c, [
        [x, t + 40],
        [x, t + 230],
      ]);
      stitch(c, f, th, 2);
      stitch(
        c,
        f.map(([a, b]) => [a + 7, b + 5]),
        th,
        2,
      );
      for (const s of [-1, 1]) {
        const k = [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = ((i / 6) * Math.PI) / 2;
          return [
            x + s * (112 + 95 * Math.sin(a)),
            t + 40 + 95 * (1 - Math.cos(a)) + 20 * Math.sin(a),
          ];
        });
        ink(c, "rgba(0,0,0,.5)", 2.4);
        line(c, k);
        stitch(
          c,
          k.map(([a, b]) => [a - s * 3, b + 6]),
          th,
          2,
        );
      }
      c.fillStyle = "#c9a15a";
      c.beginPath();
      c.arc(x + 6, t + 20, 10, 0, 7);
      c.fill();
      ink(c, "rgba(0,0,0,.5)", 1.6);
      c.stroke();
    }
    for (const s of [-150, -60, 60, 150]) {
      c.fillStyle = "rgba(0,0,0,.28)";
      c.fillRect(x + s - 7, t, 16, 48);
      stitch(
        c,
        [
          [x + s - 4, t],
          [x + s - 4, t + 46],
        ],
        th,
      );
      stitch(
        c,
        [
          [x + s + 5, t],
          [x + s + 5, t + 46],
        ],
        th,
      );
    }
  },
};
const CLOTH = {
  denim(c, p) {
    for (let i = 0; i < 1500; i++) {
      const x = p.x0 + rnd() * (p.x1 - p.x0),
        y = p.y0 + rnd() * (p.y1 - p.y0);
      ink(c, rnd() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,20,.10)", 0.9);
      line(c, [
        [x, y],
        [x, y + 20 + rnd() * 90],
      ]);
    }
    for (const s of [0.24, 0.76]) {
      const x = p.x0 + (p.x1 - p.x0) * s,
        y = p.y0 + (p.y1 - p.y0) * 0.36,
        g = c.createRadialGradient(0, 0, 10, 0, 0, 100);
      g.addColorStop(0, "rgba(205,222,240,.42)");
      g.addColorStop(1, "rgba(205,222,240,0)");
      c.save();
      c.translate(x, y);
      c.scale(1, 2.7);
      c.fillStyle = g;
      c.fillRect(-100, -100, 200, 200);
      c.restore();
    }
  },
  raw(c, p) {
    for (let i = 0; i < 900; i++) {
      const x = p.x0 + rnd() * (p.x1 - p.x0),
        y = p.y0 + rnd() * (p.y1 - p.y0),
        v = rnd() > 0.5,
        l = 3 + rnd() * 26;
      ink(c, rnd() > 0.35 ? "rgba(96,68,30,.20)" : "rgba(255,255,255,.28)", 0.7 + rnd());
      line(c, [
        [x, y],
        [x + (v ? l : 0), y + (v ? 0 : l)],
      ]);
    }
  },
};

export function paint(m, prod, { dye, print, words }, px) {
  const [W, H] = m.sheet,
    cv = document.createElement("canvas"),
    k = px / (Math.max(W, H) * 1000);
  cv.width = Math.round(W * 1000 * k);
  cv.height = Math.round(H * 1000 * k);
  seed = 11;
  const c = cv.getContext("2d"),
    pale = light(dye) > 0.62,
    th = prod.thread ?? (pale ? "#b3261e" : "#f1e6cc");
  c.fillStyle = dye;
  c.fillRect(0, 0, cv.width, cv.height);
  c.scale(k, k);
  c.lineJoin = "round";
  for (const p of shapes(m)) {
    c.save();
    c.clip(p.path);
    CLOTH[prod.weave]?.(c, p);
    PRINT[print]?.(c, p, { pale }, { words }, prod);
    ink(c, "rgba(0,0,0,.26)", 7);
    c.stroke(p.path);
    EXTRA[prod.id]?.(c, p, th);
    for (const [n, pts] of p.segs) {
      const t = prod.trim[n.replace(/[RL12]$/, "")];
      if (t) TRIM[t[0]](c, p, pts, t[1], th);
    }
    if (p.id === "F" && prod.kind === "top") {
      c.fillStyle = "#efe8d8";
      const x = p.x0 + (p.x1 - p.x0) * 0.62,
        y = p.y1 - 58;
      c.fillRect(x, y, 40, 19);
      c.fillStyle = "#b3261e";
      c.font = "13px Chonburi";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("ตัดสด", x + 20, y + 10);
    }
    c.restore();
  }
  return cv;
}

// The pattern on paper: icons, the picture while a mesh loads, and the pattern view.
export function flat(m, cv, { paper = "#efe0bb", col = "#2b2a26", label = true, pad = 0.05 } = {}) {
  const [W, H] = m.sheet,
    c = cv.getContext("2d"),
    k = Math.min((cv.width * (1 - pad * 2)) / W, (cv.height * (1 - pad * 2)) / H) / 1000;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  c.translate((cv.width - W * 1000 * k) / 2, (cv.height - H * 1000 * k) / 2);
  c.scale(k, k);
  const t = Math.max(1.6, 1.3 / k);
  for (const p of shapes(m)) {
    if (paper) {
      c.fillStyle = paper;
      c.fill(p.path);
    }
    ink(c, col, t);
    c.lineJoin = "round";
    c.stroke(p.path);
    if (!label) continue;
    c.setLineDash([t * 5, t * 4]);
    for (const [, pts] of p.segs) line(c, inset(p, pts, 14));
    c.setLineDash([]);
    const x = (p.x0 + p.x1) / 2,
      a = p.y0 + (p.y1 - p.y0) * 0.3,
      b = p.y0 + (p.y1 - p.y0) * 0.78;
    line(c, [
      [x, a],
      [x, b],
    ]);
    for (const [y, s] of [
      [a, 1],
      [b, -1],
    ])
      line(c, [
        [x - 9, y + s * 16],
        [x, y],
        [x + 9, y + s * 16],
      ]);
  }
}
