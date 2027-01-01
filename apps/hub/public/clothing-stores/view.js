// Every place that shows cloth. One loop draws only what is on the screen and changing.
import { cv as board, ok, mesh, sewing, sheetTexture, paint, mode, soft as cpu } from "./gl.js";
import { paint as cut, flat } from "./sheet.js";
import { DYES } from "./data.js";

export const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2,
  REST = -0.35;
const small = matchMedia("(max-width: 700px)");
const fonts = Promise.all([
  document.fonts.load("700 20px Anuphan", "ก"),
  document.fonts.load("20px Chonburi", "ก"),
]);
const mix = (a, b, k) => a + (b - a) * k,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  soft = (x) => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x));
const near = (dt, speed) => (calm.matches ? 1 : 1 - Math.exp(-dt * speed));

// ---- cloth: painted one after the other so that the page never stops for all nine
let line = Promise.resolve();
function inTurn(job) {
  const r = line.then(() => new Promise((go) => setTimeout(go))).then(job);
  line = r.catch(() => {});
  return r;
}
async function dress(p, look, px, use) {
  const [m] = await Promise.all([mesh(p.id), fonts]);
  return inTurn(() => use(m, () => cut(m, p, { ...look, dye: DYES[look.dye][1] }, px)));
}
const bases = new Map();
export const standard = (p) => ({ dye: p.dye, print: p.print, words: "" });
export function base(p) {
  if (!bases.has(p.id))
    bases.set(
      p.id,
      dress(p, standard(p), small.matches ? 768 : 1024, (m, sheet) => ({
        m,
        tex: ok ? sheetTexture(sheet()) : null,
      })),
    );
  return bases.get(p.id);
}
const same = (p, l) => l.dye === p.dye && l.print === p.print && !l.words;

// ---- the loop
const views = new Map();
const seen = new IntersectionObserver(
  (es) => {
    for (const e of es) {
      const v = views.get(e.target);
      if (v && v.on !== e.isIntersecting) {
        v.on = e.isIntersecting;
        if (v.on) wake(v);
      }
    }
  },
  { rootMargin: "60px" },
);
const sized = new ResizeObserver((es) => {
  for (const e of es) {
    const v = views.get(e.target);
    if (v) {
      v.w = e.contentRect.width;
      v.h = e.contentRect.height;
      wake(v);
    }
  }
});
let raf = 0,
  last = 0,
  chained = false,
  slow = 0,
  fast = 0;
export const speed = { quality: cpu ? 0.5 : 1, frames: 0, need: 150 };
export function wake(v) {
  if (v) {
    v.dirty = true;
    v.woke = performance.now();
  }
  raf ||= requestAnimationFrame(tick);
}
function tick(now) {
  raf = 0;
  const gap = now - last,
    dt = chained ? Math.min(gap, 50) / 1000 : 1 / 60;
  last = now;
  speed.frames++;
  if (chained && gap > 24) {
    if (++slow > 5) {
      speed.quality = Math.max(cpu ? 0.45 : 0.5, speed.quality * 0.85);
      speed.need *= 2;
      slow = fast = 0;
    }
  } else if (chained && ((slow = Math.max(0, slow - 0.2)), ++fast > speed.need)) {
    speed.quality = Math.min(1, speed.quality / 0.85);
    slow = fast = 0;
  }
  let more = false,
    sharp = false;
  for (const [cv, v] of views) {
    if (!v.on || !v.w || !(v.dirty || v.moving || v.draft)) continue;
    // the processor draws the sharp picture only after a short rest, and only one in each frame
    const rest = !v.moving && (!cpu || (now - v.woke > 120 && !sharp)),
      full = Math.min(devicePixelRatio, 2),
      k = full * (rest ? 1 : speed.quality),
      w = Math.round(v.w * k),
      h = Math.round(v.h * k);
    if (v.draft && !v.dirty && !v.moving && !rest) {
      more = true;
      continue;
    }
    v.dirty = false;
    sharp ||= rest;
    mode.rough = cpu && !rest;
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    v.moving = !!v.draw(v.ctx, w, h, dt);
    v.draft = !rest && (cpu || k < full); // drawn fast: a sharp picture follows
    more ||= v.moving || v.draft;
  }
  mode.rough = false;
  chained = more;
  if (more) raf = requestAnimationFrame(tick);
}
function view(cv, draw, own) {
  const v = {
    cv,
    ctx: cv.getContext("2d"),
    on: false,
    dirty: true,
    moving: false,
    w: 0,
    h: 0,
    draw,
    ...own,
  };
  views.set(cv, v);
  seen.observe(cv);
  sized.observe(cv);
  return v;
}
const fit = (m, w, h, air = 1.1) =>
  Math.max(m.size[2] / 2, (Math.hypot(m.size[0], m.size[1]) / 2) * (h / w)) * air;

// ---- a garment that rests, turns while the mouse is on it, and turns once when its colour changes
export function card(cv, p, area = cv) {
  let g,
    own,
    job = 0;
  const v = view(
    cv,
    (ctx, w, h, dt) => {
      if (!g) return false;
      if (!ok) return void flat(g.m, cv, {});
      if (v.spin && !calm.matches) v.to += dt * 1.25;
      v.yaw = mix(v.yaw, v.to, near(dt, 7));
      paint(ctx, w, h, [{ ...g, look: p.look, yaw: v.yaw, pitch: -0.05 }], {
        half: fit(g.m, w, h),
      });
      return (v.spin && !calm.matches) || Math.abs(v.to - v.yaw) > 0.003;
    },
    { yaw: REST, to: REST, spin: false },
  );
  v.turn = (on) => {
    v.spin = on;
    if (!on) v.to = REST + Math.ceil((v.to - REST) / TAU - 0.15) * TAU;
    wake(v);
  };
  v.wear = async (look) => {
    const n = ++job;
    const next = same(p, look)
      ? await base(p)
      : await dress(p, look, small.matches ? 768 : 1024, (m, sheet) =>
          n === job && ok ? { m, tex: (own = sheetTexture(sheet(), own)) } : null,
        );
    if (n !== job || !next) return;
    if (g) v.to += TAU;
    g = next;
    wake(v);
  };
  area.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") v.turn(true);
  });
  area.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") v.turn(false);
  });
  base(p).then((b) => {
    if (!g) {
      g = b;
      wake(v);
    }
  });
  return v;
}

// ---- small still pictures for the bag
const thumbs = new Map();
let scratch;
export async function thumb(cv, p, look) {
  const key = [p.id, look.dye, look.print, look.words].join("|"),
    n = 176;
  if (!thumbs.has(key))
    thumbs.set(
      key,
      dress(p, look, 512, (m, sheet) => {
        const c = document.createElement("canvas");
        c.width = c.height = n;
        if (!ok) {
          flat(m, c, {});
          return c;
        }
        scratch = sheetTexture(sheet(), scratch);
        paint(
          c.getContext("2d"),
          n,
          n,
          [{ m, tex: scratch, look: p.look, yaw: REST, pitch: -0.05 }],
          { half: fit(m, 1, 1) },
        );
        return c;
      }),
    );
  const c = await thumbs.get(key);
  cv.width = cv.height = n;
  cv.getContext("2d").drawImage(c, 0, 0);
}

// ---- the round rack: a real ring, the nearest garment is the chosen one
export function ring(cv, list, { onFront, onOpen }) {
  const n = list.length,
    step = TAU / n,
    R = 1.45,
    dist = 3.4,
    top = 0.5,
    g = [];
  let front = -1,
    drag = null,
    swing = 0,
    touched = false;
  const half = () => (v.w < 700 ? 1.16 : 1.04),
    scale = () => ((v.h / 2) * (dist / half())) / (dist - R);
  const v = view(
    cv,
    (ctx, w, h, dt) => {
      if (!drag) v.a = mix(v.a, v.to, near(dt, 4.2));
      swing = mix(swing, clamp((v.to - v.a) * 0.5, -0.55, 0.55), near(dt, 5));
      const k = (h / 2) * (dist / half()),
        at = (x, y, z) => [w / 2 + (x * k) / (y + dist), h / 2 - (z * k) / (y + dist)],
        all = [];
      for (let i = 0; i < n; i++)
        if (g[i]) {
          const a = v.a + i * step;
          all.push({
            ...g[i],
            a,
            look: list[i].look,
            yaw: a + swing,
            off: [Math.sin(a) * R, -Math.cos(a) * R, top - g[i].m.size[2] / 2],
          });
        }
      paint(null, w, h, all, { half: half(), dist });
      ctx.clearRect(0, 0, w, h);
      const u = h / 640,
        bar = (from, to, wide, col) => {
          ctx.beginPath();
          for (let j = 0; j <= 40; j++) {
            const a = mix(from, to, j / 40);
            ctx.lineTo(...at(Math.sin(a) * R, -Math.cos(a) * R, top + 0.07));
          }
          ctx.lineWidth = wide * u;
          ctx.strokeStyle = col;
          ctx.stroke();
        };
      bar(Math.PI / 2, Math.PI * 1.5, 5, "#5d5a50");
      bar(Math.PI / 2, Math.PI * 1.5, 1.5, "#b9b4a4");
      for (const e of all)
        for (const side of [-1, 1]) {
          const d = side * e.m.size[0] * 0.17,
            x = Math.sin(e.a) * R + Math.cos(e.a) * d,
            y = -Math.cos(e.a) * R + Math.sin(e.a) * d;
          ctx.beginPath();
          ctx.moveTo(...at(Math.sin(e.a) * R, -Math.cos(e.a) * R, top + 0.07));
          ctx.lineTo(...at(x, y, top - 0.09));
          ctx.lineWidth = 1.6 * u;
          ctx.strokeStyle = "#b3261e";
          ctx.stroke();
        }
      if (ok) ctx.drawImage(board, 0, 0, w, h, 0, 0, w, h);
      bar(-Math.PI / 2, Math.PI / 2, 9, "#6d695d");
      bar(-Math.PI / 2, Math.PI / 2, 2.5, "#e4dfcf");
      const f = ((Math.round(-v.a / step) % n) + n) % n;
      if (f !== front) {
        front = f;
        onFront(f);
      }
      return !drag && (Math.abs(v.to - v.a) > 0.0015 || Math.abs(swing) > 0.004);
    },
    { a: 0, to: 0 },
  );
  list.forEach((p, i) =>
    base(p).then((b) => {
      g[i] = b;
      wake(v);
    }),
  );
  v.go = (d, own = true) => {
    touched ||= own;
    v.to = Math.round(v.to / step) * step - d * step;
    wake(v);
  };
  v.pick = (i) => {
    const now = ((Math.round(-v.to / step) % n) + n) % n;
    let d = i - now;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    v.go(d);
  };
  cv.addEventListener("pointerdown", (e) => {
    touched = true;
    drag = { x: e.clientX, a: v.a, far: 0, vx: 0, t: e.timeStamp, last: e.clientX };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dt = Math.max(1, e.timeStamp - drag.t);
    drag.vx = mix(drag.vx, (e.clientX - drag.last) / dt, 0.4);
    drag.last = e.clientX;
    drag.t = e.timeStamp;
    drag.far = Math.max(drag.far, Math.abs(dx));
    v.a = drag.a + dx / (scale() * R);
    v.to = v.a + (drag.vx * 260) / (scale() * R);
    wake(v);
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (e.type === "pointerup" && d.far < 6) {
      const x = (e.clientX - cv.getBoundingClientRect().left - v.w / 2) / scale();
      if (Math.abs(x) < 0.4) onOpen(front);
      else v.go(Math.sign(x) * (Math.abs(x) > 1.05 ? 2 : 1));
    } else {
      v.to = Math.round(v.to / step) * step;
      wake(v);
    }
  };
  cv.addEventListener("pointerup", end);
  cv.addEventListener("pointercancel", end);
  cv.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") v.go(1);
    else if (e.key === "ArrowLeft") v.go(-1);
    else if (e.key === "Enter") onOpen(front);
    else return;
    e.preventDefault();
  });
  setInterval(() => {
    if (!touched && v.on && !document.hidden && !calm.matches) v.go(1, false);
  }, 4200);
  return v;
}

// ---- the sewing table: 0 = pieces on the mat, 1 = worn and turned once
export function table(cv, p, look) {
  let g,
    job = 0;
  const v = view(
    cv,
    (ctx, w, h, dt) => {
      if (!g) return false;
      if (!ok) return void flat(g.m, cv, {});
      v.t = mix(v.t, v.to, near(dt, 9));
      if (Math.abs(v.to - v.t) < 0.0006) v.t = v.to;
      const t = Math.min(1, v.t / 0.84),
        k = soft((t - 0.1) / 0.5);
      const far = Math.max(g.m.reach[1], (g.m.reach[0] * h) / w) * 1.12; // room for the largest picture of the sewing, a raised hood included
      paint(
        ctx,
        w,
        h,
        [{ ...g, look: p.look, t, yaw: soft((v.t - 0.8) / 0.2) * (TAU + REST), pitch: -0.05 * k }],
        {
          half: mix(
            mix(Math.max(0.5, (0.64 * h) / w, far), far, k),
            fit(g.m, w, h, 1.2),
            soft((v.t - 0.84) / 0.16),
          ),
        },
      );
      return v.t !== v.to;
    },
    { t: 0, to: 0 },
  );
  v.at = (t) => {
    v.to = clamp(t, 0, 1);
    wake(v);
  };
  v.cut = (next, look) => {
    const id = ++job;
    (look && ok
      ? dress(next, look, 1024, (m, sheet) => ({ m, tex: sheetTexture(sheet()) }))
      : base(next)
    ).then(async (b) => {
      if (ok) await sewing(b.m);
      if (id === job) {
        p = next;
        g = b;
        wake(v);
      }
    });
  };
  v.cut(p, look);
  return v;
}

// ---- the product page: turn, tilt, zoom, take apart
export function viewer(cv) {
  let g,
    own,
    p,
    job = 0,
    wide = 0,
    pinch = 0;
  const hands = new Map();
  const v = view(
    cv,
    (ctx, w, h, dt) => {
      if (!g) return false;
      if (!ok) return void flat(g.m, cv, {});
      const k = near(dt, 10);
      let rest = 0;
      for (const [a, b] of [
        ["yaw", "toYaw"],
        ["pitch", "toPitch"],
        ["zoom", "toZoom"],
        ["t", "toT"],
      ]) {
        v[a] = mix(v[a], v[b], k);
        if (Math.abs(v[b] - v[a]) < 0.0008) v[a] = v[b];
        else rest = 1;
      }
      const open = soft((1 - v.t) / 0.7);
      paint(
        ctx,
        w,
        h,
        [{ ...g, look: p.look, t: v.t, yaw: v.yaw * (1 - open), pitch: v.pitch * (1 - open) }],
        { half: mix(fit(g.m, w, h, 1.12), Math.max(0.52, (0.66 * h) / w), open) / v.zoom },
      );
      return rest;
    },
    { yaw: REST, toYaw: REST, pitch: -0.05, toPitch: -0.05, zoom: 1, toZoom: 1, t: 1, toT: 1 },
  );
  v.show = async (next, look, fresh) => {
    const n = ++job;
    if (fresh) {
      g = null;
      v.ctx.clearRect(0, 0, cv.width, cv.height);
      Object.assign(v, {
        yaw: -2.2,
        toYaw: REST,
        pitch: -0.05,
        toPitch: -0.05,
        zoom: 1,
        toZoom: 1,
        t: 1,
        toT: 1,
      });
    }
    const done = await dress(next, look, small.matches ? 1536 : 2048, (m, sheet) =>
      n === job ? { m, tex: ok ? (own = sheetTexture(sheet(), own)) : null } : null,
    );
    if (n !== job || !done) return;
    p = next;
    g = done;
    wake(v);
  };
  v.apart = async (x) => {
    if (!g || !ok) return;
    const m = g.m;
    if (x > 0 && !m.sew) await sewing(m);
    v.toT = 1 - clamp(x, 0, 1);
    wake(v);
  };
  v.near = (f) => {
    v.toZoom = clamp(v.toZoom * f, 1, 3.4);
    wake(v);
  };
  v.turn = (a) => {
    v.toYaw += a;
    wake(v);
  };
  const gapOf = () => {
    const [a, b] = [...hands.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  cv.addEventListener("pointerdown", (e) => {
    cv.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (hands.size === 2) {
      pinch = gapOf();
      wide = v.toZoom;
    }
  });
  cv.addEventListener("pointermove", (e) => {
    const o = hands.get(e.pointerId);
    if (!o) return;
    if (hands.size === 1) {
      v.toYaw += ((e.clientX - o.x) / v.w) * 5;
      v.toPitch = clamp(v.toPitch - ((e.clientY - o.y) / v.h) * 1.6, -0.7, 0.55);
    }
    o.x = e.clientX;
    o.y = e.clientY;
    if (hands.size === 2) v.toZoom = clamp((wide * gapOf()) / pinch, 1, 3.4);
    wake(v);
  });
  for (const n of ["pointerup", "pointercancel"])
    cv.addEventListener(n, (e) => hands.delete(e.pointerId));
  cv.addEventListener("dblclick", () => {
    v.toZoom = v.toZoom > 1.2 ? 1 : 2.2;
    wake(v);
  });
  cv.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        v.near(Math.exp(-e.deltaY * 0.01));
      }
    },
    { passive: false },
  );
  cv.addEventListener("keydown", (e) => {
    const k = {
      ArrowLeft: () => v.turn(-0.5),
      ArrowRight: () => v.turn(0.5),
      "+": () => v.near(1.3),
      "=": () => v.near(1.3),
      "-": () => v.near(1 / 1.3),
    }[e.key];
    if (k) {
      e.preventDefault();
      k();
    }
  });
  return v;
}

// ---- pattern outlines as pictures for the shelves
export async function outline(cv, id, opt) {
  flat(await mesh(id), cv, opt);
}
