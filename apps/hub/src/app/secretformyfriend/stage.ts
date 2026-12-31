/* The night itself: sky, river, fireworks, foil balloons and lanterns on one WebGL2 canvas, no library. */
import type { Point } from "./shape";
import * as glsl from "./shaders";

export type RGB = readonly [number, number, number];
export const INK = {
  rose: [1, 0.09, 0.32],
  magenta: [1, 0.05, 0.62],
  red: [1, 0.06, 0.09],
  gold: [1, 0.58, 0.16],
  amber: [1, 0.36, 0.06],
  silver: [1, 0.84, 0.8],
} satisfies Record<string, RGB>;
export type Kind = "peony" | "willow" | "ring" | "palm" | "crackle" | "picture";

type Burst = {
  kind: Kind;
  start: number;
  rise: number;
  at: [number, number, number];
  from: [number, number, number];
  size: number;
  a: RGB;
  b: RGB;
  tilt: number;
  hold: number;
  quiet: boolean;
  dots?: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number };
  gone?: boolean;
};
export type Shell = {
  kind?: Kind;
  x?: number;
  y?: number;
  z?: number;
  size?: number;
  a?: RGB;
  b?: RGB;
  /** seconds from now until the rocket leaves */
  wait?: number;
  /** 0 = no rocket, it opens where it is */
  rise?: number;
  /** a picture made of sparks: points from -1 to 1 */
  dots?: Point[];
  hold?: number;
  /** no sound */
  quiet?: boolean;
};
export type Digit = "2" | "0" | "6" | "7";
type Balloon = {
  mesh: Digit;
  skin: 0 | 1 | 2;
  slot: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  tilt: number;
  roll: number;
  squash: number;
  sv: number;
  /** height above its place: it floats in from below and leaves upwards */
  lift: number;
  goal: number;
  alive: boolean;
};
export type Heard = {
  launch: (x: number, wait: number) => void;
  boom: (x: number, size: number, kind: Kind) => void;
};
export type Stage = Awaited<ReturnType<typeof openStage>>;

const MAX = 720;

export async function openStage(canvas: HTMLCanvasElement, heard: Heard, calm: boolean) {
  const got = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!got) throw new Error("no webgl2");
  const gl: WebGL2RenderingContext = got;
  const hdr = Boolean(
    gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"),
  );
  const FORMAT = hdr ? gl.RGBA16F : gl.RGBA8;

  const program = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type);
      if (!s) throw new Error("shader");
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    }
    gl.linkProgram(p);
    const where = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u: (n: string) => {
        let place = where.get(n);
        if (place === undefined) where.set(n, (place = gl.getUniformLocation(p, n)));
        return place;
      },
    };
  };
  const P = {
    sky: program(glsl.QUAD, glsl.SKY),
    spark: program(glsl.SPARK, glsl.SPARK_F),
    foil: program(glsl.FOIL, glsl.FOIL_F),
    shard: program(glsl.SHARD, glsl.SHARD_F),
    lantern: program(glsl.LANTERN, glsl.LANTERN_F),
    bright: program(glsl.QUAD, glsl.BRIGHT),
    final: program(glsl.QUAD, glsl.FINAL),
  };
  type Prog = (typeof P)["sky"];

  // --- fixed data: directions of the sparks, soft noise, the balloons -----------------------------
  let seed = 27;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const instanced = (data: Float32Array<ArrayBuffer>) => {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    return { vao, buffer, count: data.length / 4 };
  };
  const ball = new Float32Array(MAX * 4);
  for (let i = 0; i < MAX; i++) {
    const z = 1 - 2 * ((i * 0.754877666) % 1);
    const a = i * 2.399963;
    const r = Math.sqrt(1 - z * z);
    ball.set(
      [r * Math.cos(a) + (rnd() - 0.5) * 0.08, r * Math.sin(a) + (rnd() - 0.5) * 0.08, z, rnd()],
      i * 4,
    );
  }
  const sphere = instanced(ball);
  const LANTERNS = 620;
  const paper = Array.from({ length: LANTERNS }, (): [number, number, number, number] => [
    rnd(),
    rnd(),
    rnd(),
    rnd(),
  ]).sort((a, b) => a[2] - b[2]);
  const lanterns = instanced(new Float32Array(paper.flat()));
  const empty = gl.createVertexArray();

  const texture = (
    w: number,
    h: number,
    inner: number,
    format: number,
    type: number,
    data: ArrayBufferView | null,
    wrap: number,
  ) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  const N = 256;
  const cloud = new Float32Array(N * N);
  for (let octave = 4, gain = 0.5; octave <= 64; octave *= 2, gain *= 0.52) {
    const g = Float32Array.from({ length: octave * octave }, rnd);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const fx = (x / N) * octave,
          fy = (y / N) * octave,
          ix = Math.floor(fx),
          iy = Math.floor(fy);
        const s = (t: number) => t * t * (3 - 2 * t),
          u = s(fx - ix),
          v = s(fy - iy);
        const at = (a: number, b: number) => g[(b % octave) * octave + (a % octave)] ?? 0;
        cloud[y * N + x] =
          (cloud[y * N + x] ?? 0) +
          gain *
            ((at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) +
              (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v);
      }
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const noise = texture(
    N,
    N,
    gl.R8,
    gl.RED,
    gl.UNSIGNED_BYTE,
    Uint8Array.from(cloud, (v) => Math.max(0, Math.min(255, (v / 1.0) * 255))),
    gl.REPEAT,
  );

  const file = await (await fetch(new URL("./balloons.bin", import.meta.url))).arrayBuffer();
  const head = new DataView(file).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, head))) as Record<
    Digit,
    [number, number, number, number]
  >;
  const mesh = (name: Digit) => {
    const [at, verts, tris, count] = index[name];
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(file, 4 + head + at, verts * 14), gl.STATIC_DRAW);
    for (const [i, n, type, offset] of [
      [0, 3, gl.SHORT, 0],
      [1, 2, gl.UNSIGNED_SHORT, 6],
      [2, 3, gl.BYTE, 10],
      [3, 1, gl.UNSIGNED_BYTE, 13],
    ] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, true, 14, offset);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint8Array(file, 4 + head + tris, count * 2),
      gl.STATIC_DRAW,
    );
    return { vao, count };
  };
  const meshes = { "2": mesh("2"), "0": mesh("0"), "6": mesh("6"), "7": mesh("7") };

  // --- canvases to draw into ----------------------------------------------------------------------
  let aspect = 1,
    horizon = -0.56,
    W = 0,
    H = 0,
    sharp = 1;
  type Target = { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
  let scene: Target,
    small: Target[] = [],
    multi:
      { fbo: WebGLFramebuffer; color: WebGLRenderbuffer; depth: WebGLRenderbuffer } | undefined;
  const target = (w: number, h: number): Target => {
    const tex = texture(
      w,
      h,
      FORMAT,
      gl.RGBA,
      hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null,
      gl.CLAMP_TO_EDGE,
    );
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  };
  const drop = (t: Target) => {
    gl.deleteFramebuffer(t.fbo);
    gl.deleteTexture(t.tex);
  };
  const resize = () => {
    const box = canvas.getBoundingClientRect(),
      dpr = Math.min(window.devicePixelRatio || 1, 2) * sharp;
    const w = Math.max(2, Math.round(box.width * dpr)),
      h = Math.max(2, Math.round(box.height * dpr));
    aspect = w / h;
    horizon = aspect < 0.9 ? -0.44 : -0.56;
    if (w === W && h === H) return;
    W = canvas.width = w;
    H = canvas.height = h;
    if (multi) {
      small.concat(scene).forEach(drop);
      gl.deleteFramebuffer(multi.fbo);
      gl.deleteRenderbuffer(multi.color);
      gl.deleteRenderbuffer(multi.depth);
    }
    scene = target(w, h);
    small = [4, 4, 12, 12].map((d) =>
      target(Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d))),
    );
    const samples = Math.min(
      4,
      Math.max(
        0,
        ...(gl.getInternalformatParameter(gl.RENDERBUFFER, FORMAT, gl.SAMPLES) as Int32Array),
      ),
    );
    multi = {
      fbo: gl.createFramebuffer(),
      color: gl.createRenderbuffer(),
      depth: gl.createRenderbuffer(),
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, multi.fbo);
    for (const [buffer, format, point] of [
      [multi.color, FORMAT, gl.COLOR_ATTACHMENT0],
      [multi.depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, buffer);
    }
  };

  // --- what is in the air -------------------------------------------------------------------------
  let now = 0,
    last = 0,
    frame = 0,
    flash = 0,
    up = 0,
    upGoal = 0,
    dim = 1,
    dimGoal = 1,
    slow = 0;
  let bursts: Burst[] = [];
  let shards:
    { at: [number, number, number]; size: number; start: number; skin: number } | undefined;
  let hers: { x: number; y: number; size: number; start: number; ink: WebGLTexture } | undefined; // start 0: still in her hands
  const lights = new Float32Array(24),
    tints = new Float32Array(18);
  const balloons: Balloon[] = [];
  const place = (slot: number) => {
    const tall = aspect < 0.9;
    const size = tall ? Math.min(0.58, aspect * 1.27) : Math.min(0.92, aspect * 0.56);
    if (slot === 4) return { x: 0, y: 0.1, size: size * 0.8 };
    if (tall) return { x: (slot % 2 ? 1 : -1) * aspect * 0.47, y: slot < 2 ? 0.44 : -0.1, size };
    return { x: (slot - 1.5) * size * 0.72, y: 0.08, size };
  };
  const balloon = (m: Digit, slot: number, skin: 0 | 1 | 2, lift: number): Balloon => ({
    mesh: m,
    skin,
    slot,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    turn: (rnd() - 0.5) * 2,
    spin: 0,
    tilt: 0,
    roll: 0,
    squash: 0,
    sv: 0,
    lift,
    goal: 0,
    alive: true,
  });

  const bind = (g: Prog) => {
    gl.useProgram(g.p);
    gl.uniform2f(g.u("uR"), aspect, horizon);
    gl.uniform1f(g.u("uT"), now);
    gl.uniform4fv(g.u("uL[0]"), lights);
    gl.uniform3fv(g.u("uLC[0]"), tints);
    return g;
  };
  const plug = (g: Prog, name: string, unit: number, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(g.u(name), unit);
  };
  const quad = () => {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const RECIPE: Record<
    Kind,
    {
      n: number;
      speed: number;
      drag: number;
      g: number;
      life: number;
      tail: number;
      width: number;
      twinkle: number;
      glow: number;
    }
  > = {
    peony: {
      n: 300,
      speed: 2.5,
      drag: 2.5,
      g: 0.13,
      life: 2.3,
      tail: 0.2,
      width: 0.0036,
      twinkle: 0,
      glow: 1,
    },
    willow: {
      n: 340,
      speed: 1.75,
      drag: 1.75,
      g: 0.21,
      life: 4.4,
      tail: 0.85,
      width: 0.0028,
      twinkle: 0.35,
      glow: 0.9,
    },
    ring: {
      n: 130,
      speed: 2.7,
      drag: 2.5,
      g: 0.11,
      life: 2.2,
      tail: 0.17,
      width: 0.0042,
      twinkle: 0,
      glow: 0.8,
    },
    palm: {
      n: 34,
      speed: 2.3,
      drag: 1.9,
      g: 0.26,
      life: 3.2,
      tail: 0.6,
      width: 0.0085,
      twinkle: 0,
      glow: 1,
    },
    crackle: {
      n: 380,
      speed: 2.2,
      drag: 2.8,
      g: 0.1,
      life: 2.9,
      tail: 0.12,
      width: 0.0032,
      twinkle: 1,
      glow: 1.1,
    },
    picture: {
      n: 0,
      speed: 1,
      drag: 1,
      g: 0.16,
      life: 3,
      tail: 0.1,
      width: 0.0044,
      twinkle: 0.2,
      glow: 0.9,
    },
  };
  const sparks = (b: Burst, age: number, scale: number, n: number, a: RGB, c: RGB) => {
    const k = RECIPE[b.kind],
      g = P.spark,
      hot = 2.1;
    gl.uniform1i(g.u("uKind"), b.dots ? 1 : 0);
    gl.uniform1i(g.u("uSeg"), 8);
    gl.uniform1f(g.u("uT"), age);
    gl.uniform3f(g.u("uO"), ...b.at);
    gl.uniform4f(
      g.u("uP"),
      b.dots ? b.size : k.speed * b.size * scale,
      k.drag,
      k.g,
      b.dots ? b.hold : k.life,
    );
    gl.uniform4f(
      g.u("uQ"),
      k.tail,
      k.width * (0.8 + 0.35 * Math.min(1.4, aspect)),
      k.twinkle,
      b.kind === "ring" ? b.tilt : 0,
    );
    gl.uniform3f(g.u("uA"), a[0] * hot, a[1] * hot, a[2] * hot);
    gl.uniform3f(g.u("uB"), c[0] * hot, c[1] * hot, c[2] * hot);
    gl.bindVertexArray(b.dots ? b.dots.vao : sphere.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, b.dots ? b.dots.count : Math.min(MAX, n));
  };

  const draw = () => {
    // light of the six strongest bursts, on the clouds, the hills, the river and the foil
    lights.fill(0);
    bursts
      .map((b) => ({ b, age: now - b.start - b.rise }))
      .filter((l) => l.age > 0)
      .map((l) => ({
        ...l,
        i:
          RECIPE[l.b.kind].glow *
          Math.sqrt(l.b.size / 0.4) *
          (Math.exp(-l.age * 1.5) * 1.15 +
            (l.b.dots ? 0.35 * Math.max(0, 1 - l.age / (l.b.hold * 1.3)) : 0)),
      }))
      .sort((l, m) => m.i - l.i)
      .slice(0, 6)
      .forEach(({ b, i }, n) => {
        lights.set([b.at[0], b.at[1], i, 5.2], n * 4);
        tints.set(b.a, n * 3);
      });

    gl.bindFramebuffer(gl.FRAMEBUFFER, multi?.fbo ?? null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    plug(bind(P.sky), "uN", 0, noise);
    quad();

    gl.enable(gl.BLEND);
    if (up > 0.001) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const g = bind(P.lantern);
      gl.uniform1f(g.u("uUp"), up);
      gl.uniform4f(g.u("uOne"), 0, 0, 0, 0);
      gl.bindVertexArray(lanterns.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, calm ? LANTERNS / 2 : LANTERNS);
    }

    gl.blendFunc(gl.ONE, gl.ONE);
    const s = bind(P.spark);
    for (const b of bursts) {
      const age = now - b.start;
      if (age < 0) continue;
      if (b.rise > 0 && age < b.rise + 0.5) {
        gl.uniform1i(s.u("uKind"), 2);
        gl.uniform1i(s.u("uSeg"), 8);
        gl.uniform1f(s.u("uT"), age);
        gl.uniform3f(s.u("uO"), ...b.at);
        gl.uniform3f(s.u("uFrom"), ...b.from);
        gl.uniform4f(s.u("uP"), 0, 1, 0, b.rise);
        gl.uniform4f(s.u("uQ"), 0.05, 0.0034, 0, 0);
        gl.uniform3f(s.u("uA"), 2.6, 1.35, 0.5);
        gl.uniform3f(s.u("uB"), 2, 0.6, 0.15);
        gl.bindVertexArray(sphere.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, 70);
      }
      if (age < b.rise) continue;
      const k = RECIPE[b.kind];
      const few = Math.min(1, 0.12 + b.size * 2.6);
      sparks(b, age - b.rise, 1, Math.round(k.n * few), b.a, b.b);
      if (b.kind === "peony" || b.kind === "crackle")
        sparks(b, age - b.rise, 0.42, Math.round(110 * few), b.b, b.a);
    }

    // balloons: strings first, then the foil
    const flying = balloons.filter((b) => b.alive);
    const place3 = (b: Balloon) => {
      const p = place(b.slot),
        t = now + b.slot * 1.7,
        idle = calm ? 0.25 : 1;
      return {
        size: p.size,
        x: p.x + b.x + Math.sin(t * 0.61) * 0.012 * idle,
        y: p.y + b.y + b.lift + Math.sin(t * 0.83) * 0.016 * idle,
        z: b.z,
      };
    };
    for (const b of flying) {
      const p = place3(b);
      gl.uniform1i(s.u("uKind"), 3);
      gl.uniform1i(s.u("uSeg"), 40);
      gl.uniform1f(s.u("uT"), now);
      gl.uniform3f(s.u("uO"), p.x, p.y - p.size * 0.46, 0);
      gl.uniform4f(s.u("uP"), aspect < 0.9 ? 0.5 : 0.62, 0, 0, 1);
      gl.uniform4f(s.u("uQ"), 0, 0.0017, 0, 0);
      gl.uniform3f(s.u("uA"), 0.9, 0.42, 0.5);
      gl.bindVertexArray(sphere.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 82, 1);
    }
    gl.disable(gl.BLEND);
    if (flying.length) {
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const g = bind(P.foil);
      plug(g, "uN", 0, noise);
      for (const b of flying) {
        const p = place3(b),
          t = now + b.slot * 2.1,
          idle = calm ? 0.3 : 1;
        const yaw = b.turn * 0.12 + Math.sin(t * 0.47) * 0.2 * idle + b.spin,
          pitch = Math.sin(t * 0.39) * 0.05 * idle + b.tilt,
          roll = Math.sin(t * 0.53) * 0.035 * idle + b.roll;
        const [cy, sy, cp, sp, cr, sr] = [
          Math.cos(yaw),
          Math.sin(yaw),
          Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(roll),
          Math.sin(roll),
        ];
        const sx = 1 + b.squash * 0.5,
          sv = 1 - b.squash * 0.75,
          sz = 1 + b.squash * 0.4;
        gl.uniformMatrix3fv(g.u("uM"), false, [
          (cr * cy - sr * sp * sy) * sx,
          (sr * cy + cr * sp * sy) * sx,
          -cp * sy * sx,
          -sr * cp * sv,
          cr * cp * sv,
          sp * sv,
          (cr * sy + sr * sp * cy) * sz,
          (sr * sy - cr * sp * cy) * sz,
          cp * cy * sz,
        ]);
        gl.uniform3f(g.u("uO"), p.x, p.y, p.z);
        gl.uniform1f(g.u("uS"), p.size);
        gl.uniform1i(g.u("uSkin"), b.skin);
        gl.uniform1f(g.u("uFlash"), Math.max(0, flash - 0.5) * 0.2);
        gl.bindVertexArray(meshes[b.mesh].vao);
        gl.drawElements(gl.TRIANGLES, meshes[b.mesh].count, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.DEPTH_TEST);
    }
    if (shards && now - shards.start < 5.5) {
      const g = bind(P.shard);
      gl.uniform1f(g.u("uT"), now - shards.start);
      gl.uniform3f(g.u("uO"), ...shards.at);
      gl.uniform1f(g.u("uS"), shards.size);
      gl.uniform1i(g.u("uSkin"), shards.skin);
      gl.bindVertexArray(sphere.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 190);
    }
    if (hers) {
      const t = hers.start ? now - hers.start : 0,
        k = Math.min(1, t / 26);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const g = bind(P.lantern);
      gl.uniform4f(
        g.u("uOne"),
        hers.x + Math.sin(t * 0.5) * 0.03 + Math.sin(now * 0.9) * 0.004,
        hers.y + (1.02 - hers.y) * (k * k * 0.35 + k * 0.65),
        hers.size * (1 - 0.72 * Math.pow(k, 0.7)),
        1,
      );
      plug(g, "uInk", 1, hers.ink);
      gl.bindVertexArray(lanterns.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
      gl.disable(gl.BLEND);
    }

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, multi?.fbo ?? null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fbo);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.useProgram(P.bright.p);
    const pass = (from: Target, to: Target, mode: number, dx: number, dy: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo);
      gl.viewport(0, 0, to.w, to.h);
      plug(P.bright, "uS", 0, from.tex);
      gl.uniform2f(P.bright.u("uD"), dx / from.w, dy / from.h);
      gl.uniform1i(P.bright.u("uMode"), mode);
      quad();
    };
    const [a, b, c, d] = small as [Target, Target, Target, Target];
    pass(scene, a, 0, 1, 1);
    pass(a, b, 1, 1, 0);
    pass(b, a, 1, 0, 1);
    pass(a, c, 1, 1, 1);
    pass(c, d, 1, 1, 0);
    pass(d, c, 1, 0, 1);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const f = bind(P.final);
    plug(f, "uS", 0, scene.tex);
    plug(f, "uB1", 1, a.tex);
    plug(f, "uB2", 2, c.tex);
    plug(f, "uN", 3, noise);
    gl.uniform1f(f.u("uFlash"), calm ? 0 : flash * 0.22);
    gl.uniform1f(f.u("uDim"), dim);
    quad();
  };

  const step = (dt: number) => {
    now += dt;
    flash *= Math.exp(-dt * 5);
    up += (upGoal - up) * (1 - Math.exp(-dt * 0.32));
    dim += (dimGoal - dim) * (1 - Math.exp(-dt * 2.2));
    for (const b of bursts) {
      const age = now - b.start - b.rise;
      if (!b.gone && age >= 0) {
        b.gone = true;
        flash = Math.min(1, flash + 0.35 * b.size);
        for (const l of balloons) l.vx += Math.sign(place(l.slot).x - b.at[0] || 1) * 0.05 * b.size;
        if (!b.quiet) heard.boom(b.at[0] / aspect, b.size, b.kind);
      }
    }
    bursts = bursts.filter((b) => {
      const done =
        now - b.start - b.rise > (b.dots ? b.hold * 1.6 + 1 : RECIPE[b.kind].life * 1.25);
      if (done && b.dots) {
        gl.deleteBuffer(b.dots.buffer);
        gl.deleteVertexArray(b.dots.vao);
      }
      return !done;
    });
    for (const b of balloons) {
      const pull = (x: number, v: number, k: number, c: number) => (-x * k - v * c) * dt;
      b.vx += pull(b.x, b.vx, 26, 2.6);
      b.vy += pull(b.y, b.vy, 26, 2.6);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.sv += pull(b.squash, b.sv, 420, 9);
      b.squash += b.sv * dt;
      b.lift += (b.goal - b.lift) * (1 - Math.exp(-dt * (b.goal > 0 ? 0.9 : 2.1)));
      b.roll = b.roll * Math.exp(-dt * 1.8) - b.vx * 0.05;
      b.tilt *= Math.exp(-dt * 2.4);
      b.spin *= Math.exp(-dt * 1.3);
    }
  };

  const loop = (ms: number) => {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016);
    last = ms;
    // a phone that cannot keep up gets fewer pixels, not fewer frames
    slow = slow * 0.95 + (dt > 0.0225 ? 0.05 : 0);
    if (slow > 0.55 && sharp > 0.5) {
      sharp *= 0.82;
      slow = 0;
      resize();
    }
    for (let i = 0; i < 4; i++) step(dt / 4);
    draw();
  };
  resize();
  const seen = new ResizeObserver(resize);
  seen.observe(canvas);

  const fire = (o: Shell = {}) => {
    const kind = o.dots ? "picture" : (o.kind ?? "peony"),
      z = o.z ?? 0,
      k = (4 + z) / 4;
    const x = o.x ?? (rnd() * 2 - 1) * aspect * 0.8,
      y = o.y ?? 0.15 + rnd() * 0.6,
      rise = o.rise ?? 1.1,
      wait = o.wait ?? 0;
    const burst: Burst = {
      kind,
      start: now + wait,
      rise,
      at: [x * k, y * k, z],
      from: [(x + (rnd() - 0.5) * 0.16) * k, horizon * k, z],
      size: o.size ?? 0.4,
      a: o.a ?? INK.rose,
      b: o.b ?? INK.gold,
      tilt: 0.1 + rnd() * 2.8,
      hold: o.hold ?? 3,
      quiet: o.quiet ?? false,
    };
    if (o.dots) {
      const cloud = new Float32Array(o.dots.length * 4);
      o.dots.forEach(([a, b], i) => cloud.set([a, b, rnd() - 0.5, rnd()], i * 4));
      burst.dots = instanced(cloud);
    }
    bursts.push(burst);
    if (rise > 0 && !o.quiet) heard.launch(x / aspect, wait);
  };

  return {
    fire,
    /** width of the picture in screen units (height is 2) and where the river starts */
    room: () => ({ aspect, horizon }),
    /** screen pixel to the units the bursts use */
    where: (px: number, py: number): Point => {
      const b = canvas.getBoundingClientRect();
      return [(((px - b.left) / b.width) * 2 - 1) * aspect, 1 - ((py - b.top) / b.height) * 2];
    },
    year(digits: Digit[], skin: 0 | 1 | 2 = 0) {
      balloons.length = 0;
      digits.forEach((d, i) => balloons.push(balloon(d, i, i === 3 ? 2 : skin, -2.2 - i * 0.35)));
    },
    /** the new balloon floats up into an empty place */
    arrive(m: Digit, slot: number, skin: 0 | 1 | 2) {
      balloons[slot] = balloon(m, slot, skin, -1.9);
      balloons[slot].spin = 5.2;
    },
    /** which balloon is under this point */
    touch([x, y]: Point) {
      return balloons.findIndex((b) => {
        const p = place(b.slot);
        return (
          b.alive &&
          Math.abs(x - p.x - b.x) < p.size * 0.36 &&
          Math.abs(y - p.y - b.y - b.lift) < p.size * 0.52
        );
      });
    },
    /** a finger at this point of the balloon, or a push from below */
    poke(slot: number, at?: Point) {
      const b = balloons[slot];
      if (!b) return;
      const p = place(slot),
        [x, y] = at ?? [p.x + 0.06, p.y - 0.12];
      b.vx += (p.x - x) * 2.4;
      b.vy += 0.28 + (p.y - y) * 0.9;
      b.sv += 5.5;
      b.roll += (x - p.x) * 0.8;
      b.spin += (p.x - x) * 1.6;
    },
    pop(slot: number) {
      const b = balloons[slot];
      if (!b) return;
      const p = place(slot);
      b.alive = false;
      shards = { at: [p.x + b.x, p.y + b.y + b.lift, 0], size: p.size, start: now, skin: b.skin };
      flash = Math.max(flash, 0.7);
      for (const o of balloons)
        if (o !== b) {
          o.vx += Math.sign(place(o.slot).x - p.x) * 0.9;
          o.sv += 4;
        }
    },
    leave() {
      for (const b of balloons) b.goal = 2.6;
    },
    lanterns(on: boolean) {
      upGoal = on ? 1 : 0;
    },
    /** her lantern waits at this place; the canvas holds her words */
    hold(ink: HTMLCanvasElement, at: Point, size: number) {
      const t =
        hers?.ink ?? texture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
      hers = { x: at[0], y: at[1], size, start: 0, ink: t };
    },
    letGo() {
      if (hers) hers.start = now;
    },
    dim(v: number) {
      dimGoal = v;
    },
    clear() {
      balloons.length = 0;
      hers = undefined;
      upGoal = 0;
    },
    play() {
      cancelAnimationFrame(frame);
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    pause: () => cancelAnimationFrame(frame),
    /** moves the night forward without waiting for the screen (still pictures, tests) */
    skip(seconds: number) {
      for (let t = 0; t < seconds; t += 1 / 120) step(1 / 120);
      draw();
    },
    close() {
      cancelAnimationFrame(frame);
      seen.disconnect();
    },
  };
}
