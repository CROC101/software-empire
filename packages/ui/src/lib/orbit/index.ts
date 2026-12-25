/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { bakeCity, type City } from "./city";
import { clamp, gauss, mix, normalize, random, smooth, unit, type Vec3 } from "./geo";
import { SCREEN_VS, createGl, type Program, type Target, type Texture, type Uniform } from "./gl";
import { LIGHT_LAYOUT, Lights, worldLights } from "./lights";
import { handOver, openMaps, realGround, realLights } from "./maps";
import { ROOM_AT, cameraAt } from "./path";
import { LENGTH } from "./scale";
import { DOWN_FS, FINAL_FS, GLOW_FS, LIGHT_VS, PLANET_FS, STAR_VS, UP_FS } from "./planet";
import { sunPoint } from "./sun";
import { buildTown, type Town } from "./town";
import { EYE, FOCAL, HORIZON, ROOM, ROOM_WIDTH, glassMask } from "./room";
import type { EarthMaps } from "./types";
import { airglow, bakeWorld, type Patch, type World } from "./world";

export interface OrbitOptions {
  /** The room picture the flight ends in, and where it will lie in the canvas, in CSS pixels. */
  room: HTMLImageElement;
  place(): { x: number; y: number; w: number; h: number; fade: number };
  /** Colour above the picture, 0..1; the picture's top goes over into it on `fade` of its height. */
  wall: readonly number[];
  /** Photographed maps that take the place of the drawn Earth as soon as they are there. */
  earth?: EarthMaps;
  /** Phones: smaller maps, fewer lanterns, fewer pixels. */
  small?: boolean;
  /** Day and night on the globe are those of this moment. */
  now?: Date;
  /** After every drawn frame. */
  onFrame?(t: number): void;
  onEnd?(): void;
  /** The GPU gave up: show the first screen instead. */
  onFail?(): void;
}

type Vals = Record<string, Uniform>;
const BLOOM = 5;
/** Where the sun is overhead at half past eight in the evening at home. */
const EVENING = -22;
/** High above the city: neither the film nor the ruler goes on from here before the city is built. */
const WAIT_AT = 6.2;

function starField(count: number): Float32Array {
  const rnd = random(7);
  const pole = normalize([0.35, 0.75, -0.55]);
  const out: number[] = [];
  while (out.length < count * 5) {
    const d = normalize([gauss(rnd), gauss(rnd), gauss(rnd)] as Vec3);
    // Denser towards the band of the Milky Way.
    const off = d[0] * pole[0] + d[1] * pole[1] + d[2] * pole[2];
    if (rnd() > 0.35 + 0.65 * Math.exp(-off * off * 14)) continue;
    out.push(...d, Math.min(7, 0.04 * (1 - rnd()) ** -0.78), rnd());
  }
  return new Float32Array(out);
}

export function createOrbit(canvas: HTMLCanvasElement, options: OrbitOptions) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });
  if (!context) throw new Error("orbit: no WebGL2");
  const g = createGl(context);
  const { gl } = g;
  const small = options.small ?? false;

  const defines = (extra = "") => `#define STEPS ${small ? 10 : 16}\n${extra}`;
  const programs = {
    star: g.program(STAR_VS, GLOW_FS),
    final: g.program(SCREEN_VS, FINAL_FS),
    down: g.program(SCREEN_VS, DOWN_FS),
    up: g.program(SCREEN_VS, UP_FS),
    space: g.program(SCREEN_VS, defines() + PLANET_FS),
    light: g.program(LIGHT_VS, GLOW_FS),
    low: g.program(SCREEN_VS, defines("#define LOW\n") + PLANET_FS),
    cars: g.program("#define MOVE\n" + LIGHT_VS, GLOW_FS),
  };

  const starCount = small ? 9000 : 22000;
  const stars = g.buffer(starField(starCount), [3, 2], 1);
  const glow = g.texture("rgba16f", 256, 1, { data: airglow() });

  let scene: Target | null = null;
  let bloom: Target[] = [];
  /** Below a few kilometres: a picture with depth and smooth edges, and the town upside down for the river. */
  let crisp: { fbo: WebGLFramebuffer; parts: WebGLRenderbuffer[] } | null = null;
  let mirror: Target | null = null;
  let quality = 1;
  let world: World | null = null;
  let lights: { vao: WebGLVertexArrayObject; count: number } | null = null;
  /** The photographed Earth: its lights, its ground until that has faded in, and how far the change is. */
  let real: { vao: WebGLVertexArrayObject; count: number; edge: [number, number] } | null = null;
  let fresh: Texture[] | null = null;
  let changed = 0;
  let city: City | null = null;
  let town: Town | null = null;
  /** The light of home in the far view, so the streets can take over at the same brightness. */
  let homeFlux = 0;
  let room: Texture | null = null;
  let glass: Texture | null = null;
  let shown = 0;
  /** The same for the towns of the drawn Earth, which are ready a little later than its ground. */
  let lit = 0;
  let t = 0;
  let playing = false;
  let raf = 0;
  let last = 0;
  let dead = false;
  const look = { x: 0, y: 0, toX: 0, toY: 0 };

  const sun = sunPoint(options.now ?? new Date());
  // The flight lands at night. If it is not dark at home yet, the rest of the day passes on the way down.
  const daylight = unit(sun.lon, sun.lat)[2] > -0.2 ? (sun.lon - EVENING + 360) % 360 : 0;

  const picture = (source: ImageBitmap | HTMLCanvasElement, w: number, h: number) => {
    const tex = g.texture("rgba8", w, h, { mips: true });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    // The strip above the picture, behind the page's header, goes on with the same beams.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    g.mips(tex);
    return tex;
  };

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    const k = Math.min(dpr, Math.sqrt((small ? 1.4e6 : 3.8e6) / (w * h))) * quality;
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    for (const old of [scene, mirror, ...bloom]) {
      if (!old) continue;
      gl.deleteTexture(old.tex.tex);
      gl.deleteFramebuffer(old.fbo);
      if (old.depth) gl.deleteRenderbuffer(old.depth);
    }
    if (crisp) {
      gl.deleteFramebuffer(crisp.fbo);
      crisp.parts.forEach((part) => gl.deleteRenderbuffer(part));
      crisp = null;
    }
    scene = g.target(g.texture("rgba16f", canvas.width, canvas.height));
    mirror = g.target(g.texture("rgba16f", canvas.width >> 1, canvas.height >> 1), true);
    bloom = Array.from({ length: BLOOM }, (_, i) =>
      g.target(
        g.texture(
          "r11g11b10f",
          Math.max(2, canvas.width >> (i + 1)),
          Math.max(2, canvas.height >> (i + 1)),
        ),
      ),
    );
  }

  function crispTarget() {
    if (crisp) return crisp;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const parts = (
      [
        [gl.COLOR_ATTACHMENT0, gl.RGBA16F],
        [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24],
      ] as const
    ).map(([at, format]) => {
      const part = gl.createRenderbuffer();
      const samples = Math.min(
        small ? 2 : 4,
        (gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) as Int32Array)[0] ?? 0,
      );
      gl.bindRenderbuffer(gl.RENDERBUFFER, part);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        samples,
        format,
        canvas.width,
        canvas.height,
      );
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, part);
      return part;
    });
    return (crisp = { fbo, parts });
  }

  /** Counts the steps that were nothing but a wait. */
  let waits = 0;

  /** Waits without blocking until something is there. */
  function* until(there: () => unknown): Generator<void> {
    while (!there()) {
      waits++;
      yield;
    }
  }
  const compiled = (p: Program) => until(p.ready);

  /** Waits for a promise the same way; its error becomes an error of the bake. */
  function* settled<T>(promise: Promise<T>): Generator<void, T> {
    const got: T[] = [];
    let failed = "";
    promise.then(
      (value) => got.push(value),
      (error: unknown) => (failed = String(error)),
    );
    yield* until(() => got.length || failed);
    if (failed) throw new Error(failed);
    return got[0]!;
  }

  function* load(): Generator<void> {
    // Read once more from the cache: only a file is decoded off the main thread, an image element would hold a frame.
    const painted = fetch(options.room.currentSrc || options.room.src)
      .then((file) => file.blob())
      .then((file) => createImageBitmap(file, { imageOrientation: "flipY" }));
    yield* compiled(programs.star);
    yield* compiled(programs.final);
    const built = yield* bakeWorld(g, small ? 2048 : 4096, compiled);
    yield* compiled(programs.space);
    world = built;
    const set = new Lights(small ? 0.45 : 1);
    yield* worldLights(set);
    yield* compiled(programs.light);
    lights = { vao: g.buffer(set.take(), LIGHT_LAYOUT, 1), count: set.count };
    const { data } = set;
    for (let i = 0; i < set.count * 5; i += 5)
      if (data[i]! ** 2 + data[i + 1]! ** 2 < 150) homeFlux += data[i + 2]!;
    const bitmap = yield* settled(painted);
    room = picture(bitmap, ROOM.w, ROOM.h);
    bitmap.close();
    yield;
    glass = picture(glassMask(960), 960, 540);
    yield;
    const streets = yield* bakeCity(g, built.noise, small, compiled);
    const houses = yield* buildTown(g, streets, small, compiled);
    yield* compiled(programs.low);
    yield* compiled(programs.cars);
    city = streets;
    town = houses;
  }

  /** The photographed Earth, beside `load` so that neither waits for the other. */
  function* chart(maps: EarthMaps): Generator<void> {
    // The first picture comes first, then the download.
    yield* compiled(programs.final);
    yield;
    const sheets = yield* settled(openMaps(maps));
    const set = new Lights(small ? 0.45 : 1);
    counting = realLights(set, sheets);
    yield* until(() => world);
    const ground = yield* realGround(g, world!, sheets, compiled);
    yield* until(() => !counting);
    yield* compiled(programs.light);
    real = {
      vao: g.buffer(set.take(), LIGHT_LAYOUT, 1),
      count: set.count,
      edge: handOver(sheets),
    };
    fresh = ground;
  }

  /** Turns the night pictures into lamps. Needs no GPU, so it goes on while that is busy. */
  let counting: Generator<void> | null = null;
  const loading = load();
  const charting = options.earth && chart(options.earth);
  let charted = !charting;
  let loaded = false;
  let resolve: () => void;
  const ready = new Promise<void>((r) => (resolve = r));
  let fence: WebGLSync | null = null;
  let steps = 1;

  /** Bake as much as the GPU can take: if it has not finished what it got a frame ago, it gets nothing new. */
  function bake(gap: number) {
    if (loaded && charted) return;
    const start = performance.now();
    try {
      while (counting && performance.now() < start + 4) if (counting.next().done) counting = null;
    } catch {
      charted = true;
    }
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        steps = 1;
        return;
      }
      gl.deleteSync(fence);
      // While the film runs, a late frame is a sign of too much work, whatever the fence says.
      steps = world && gap > 20 ? 1 : Math.min(12, steps + 1);
    }
    for (let i = 0; i < steps && performance.now() < start + 7 && !(loaded && charted); i++) {
      const before = waits;
      try {
        if (!charted && charting?.next().done) charted = true;
      } catch {
        // No picture, no harm: the drawn Earth stays.
        charted = true;
      }
      // Once there is an Earth, the photographs go first: the film opens on them, the city below has seconds more.
      if (!loaded && (charted || waits > before || !world) && loading.next().done) loaded = true;
    }
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (loaded && charted) resolve();
  }

  const rect = (p: Patch) => [...p.at, p.half];

  /** Camera, lens and place of the room picture at a moment of the flight. */
  function optics(time: number) {
    const w = canvas.width;
    const h = canvas.height;
    const css = w / (canvas.clientWidth || 1);
    // The town has to lie still on the painted one, so the pointer lets go at the window.
    const free = 1 - smooth(ROOM_AT, ROOM_AT + 1.2, time);
    const cam = cameraAt(time, look.x * free, look.y * free, Math.min(1, w / h));

    // The room: `e` runs 0..1 while the camera backs away from the window.
    const at = options.place();
    const s = (at.w / ROOM.w) * css;
    const e = smooth(0, 1, clamp((time - ROOM_AT) / (LENGTH - 0.3 - ROOM_AT)));
    const zoom = Math.exp(Math.log(Math.max(w, h * 1.6) / s / 142) * (1 - e));
    const eye = [
      mix(w / 2, at.x * css + EYE.x * s, e),
      mix(h / 2, at.y * css + EYE.y * s, e),
    ] as const;
    const placed = (z: number) => {
      const pw = ROOM.w * s * z;
      const ph = at.h * css * z;
      return [(eye[0] - EYE.x * s * z) / w, 1 - (eye[1] - EYE.y * s * z + ph) / h, w / pw, h / ph];
    };

    // Lens: the view narrows or widens to the scale of the painting, and its axis slides to the painted horizon.
    const land = smooth(10, ROOM_AT, time);
    const tan = mix(cam.tan * Math.max(1, Math.min(1.5, h / w)), h / (2 * FOCAL * s), land);
    const lens = [
      (tan * w) / h,
      tan,
      (land * 2 * (eye[0] - w / 2 + (HORIZON.x - EYE.x) * s)) / w,
      (land * -2 * (eye[1] - h / 2 + (HORIZON.y - EYE.y) * s)) / h,
    ];
    const focal = h / 2 / tan;

    // What one CSS pixel covers, in metres: first out there where the camera looks, then in the room.
    const down = cam.view[6]! * cam.up[0] + cam.view[7]! * cam.up[1] + cam.view[8]! * cam.up[2];
    const far = Math.min(cam.h / Math.max(0.02, down), Math.max(3 * cam.h, 0.42));
    const near = (ROOM_WIDTH / ROOM.w / (s * zoom)) * css;
    const metres = Math.exp(
      mix(Math.log((far * 1000 * css) / focal), Math.log(near), smooth(0, 0.6, e)),
    );
    return { w, h, at, cam, e, zoom, placed, lens, focal, metres };
  }

  function draw() {
    const { w, h, at, cam, e, zoom, placed, lens, focal } = optics(t);
    const rays = unit(sun.lon - daylight * smooth(1, 4.6, t), sun.lat);
    const noon = cam.up[0] * rays[0] + cam.up[1] * rays[1] + cam.up[2] * rays[2];
    const view: Vals = {
      uCam: cam.pos,
      uUp: cam.up,
      uSun: rays,
      uMoon: cam.moon,
      uView: cam.view,
      uLens: lens,
      uH: cam.h,
      uRes: [w, h],
      uFocal: focal,
      uPx: 1 / focal,
      uTime: t,
      // The photographs carry their own relief.
      uBump: mix(0.75, 0.35, changed),
    };

    // Two ways to draw the ground: the planet, and from 150 km down the land around home with its streets.
    const near = town && city && cam.h < 150 ? { town, city } : null;
    const solid = near && cam.h < 7.5;
    Object.assign(view, {
      uStory: smooth(Math.log(2.4), Math.log(0.12), Math.log(cam.h)),
      // Houses take over from their pictures on the map one after the other, while they are a few pixels wide.
      uFade: smooth(7.5, 4.5, cam.h),
      uGlowK: smooth(4.4, 2.2, cam.h),
      // Lanterns right in front of the eye make way once the camera is indoors.
      uNear: 0.0012 + 0.014 * smooth(ROOM_AT + 0.8, ROOM_AT + 1.8, t),
      uMirrorK: solid ? smooth(3, 1.2, cam.h) : 0,
      uFlip: 1,
    });
    const maps: Vals = world
      ? {
          uFarG: world.far.ground,
          uFarS: world.far.sky,
          uNearG: world.near.ground,
          uNearS: world.near.sky,
          uFarR: rect(world.far),
          uNearR: rect(world.near),
          uRnd: world.noise,
          ...near?.city.maps,
        }
      : {};
    // The eye adapts a little slower than the lights come closer; over the roofs it has caught up.
    const gain = 3 * (cam.h / 8000) ** (1 - 0.15 * smooth(0.4, 3, Math.log(cam.h))) * shown;
    const dot = 0.72 * Math.max(1, h / 1080);
    // From 330 km down the town at home is no longer a handful of points but its real streets.
    const hole = town && city ? smooth(330, 200, cam.h) : 0;
    /** Street lamps, windows and cars of the city. */
    const lamps = (flip: number) => {
      if (!city || !hole) return;
      const u = {
        ...view,
        ...maps,
        ...city.maps,
        uFlip: flip,
        uGain: ((hole * gain * homeFlux) / city.flux) * smoothGain(cam.h),
        uDot: dot,
        uRise: 1,
        uCheck: 0,
        uHole: 0,
        uReal: [0, 0, 0],
      };
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      for (const [program, set] of [
        [programs.light, city.lamps],
        [programs.cars, city.cars],
      ] as const) {
        program.use(u);
        gl.bindVertexArray(set.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
      }
      gl.disable(gl.BLEND);
    };

    if (near && solid && cam.h < 3) {
      g.bind(mirror);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = { ...view, uFlip: -1 };
      gl.enable(gl.DEPTH_TEST);
      near.town.solid({ ...u, uRnd: world!.noise });
      gl.depthMask(false);
      lamps(-1);
      near.town.lanterns(u);
      gl.depthMask(true);
      gl.disable(gl.DEPTH_TEST);
    }

    g.bind(scene);
    if (solid) gl.bindFramebuffer(gl.FRAMEBUFFER, crispTarget().fbo);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (programs.star.ready()) {
      programs.star.use(view);
      gl.bindVertexArray(stars);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, starCount);
    }
    if (world) {
      gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
      (near ? programs.low : programs.space).use({
        ...view,
        ...maps,
        uAir: world.air,
        uGlow: glow,
        uShow: shown,
        ...(near ? { uMirror: mirror!.tex } : {}),
        ...(fresh ? { uFarN: fresh[0]!, uNearN: fresh[1]!, uNew: changed } : { uNew: 0 }),
      });
      g.screen();
      if (near && solid) {
        gl.enable(gl.DEPTH_TEST);
        near.town.solid({ ...view, uRnd: world.noise });
        gl.depthMask(false);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const far = gain * mix(0.35, 1, smooth(60, 260, cam.h));
      const towns = { ...view, ...maps, uDot: dot, uRise: 0, uHole: hole };
      if (lights) {
        programs.light.use({
          ...towns,
          uGain: far * lit,
          uCheck: 1,
          uReal: real ? [changed, ...real.edge] : [0, 0, 0],
        });
        gl.bindVertexArray(lights.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lights.count);
      }
      if (real && changed) {
        programs.light.use({ ...towns, uGain: far * changed, uCheck: 0, uReal: [0, 0, 0] });
        gl.bindVertexArray(real.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, real.count);
      }
      lamps(1);
      if (near && solid) {
        near.town.lanterns(view);
        gl.depthMask(true);
        gl.disable(gl.DEPTH_TEST);
      }
    }
    if (solid) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, crisp!.fbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene!.fbo);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.disable(gl.BLEND);

    if (!programs.final.ready() || !programs.down.ready() || !programs.up.ready()) return;
    bloom.forEach((b, i) => {
      g.bind(b);
      programs.down.use({ uSrc: i ? bloom[i - 1]!.tex : scene!.tex, uFirst: i ? 0 : 1 });
      g.screen();
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = BLOOM - 1; i > 0; i--) {
      g.bind(bloom[i - 1]!);
      programs.up.use({ uSrc: bloom[i]!.tex, uK: 0.8 });
      g.screen();
    }
    gl.disable(gl.BLEND);

    const inRoom = room && glass && t > ROOM_AT ? 1 : 0;
    g.bind(null);
    programs.final.use({
      uScene: scene!.tex,
      uBloom: bloom[0]!.tex,
      uSeed: (t * 7.3) % 1,
      uGrain: 1 - e,
      // By day a camera closes its aperture. `noon` = height of the sun over the ground below, as a sine.
      uOpen: mix(1, 0.46, smooth(-0.15, 0.5, noon)),
      uRoomK: inRoom,
      uMelt: smooth(LENGTH - 0.6, LENGTH - 0.1, t),
      uSoft: 0.03 * (1 - e) ** 1.5 * Number(e < 0.98),
      uRoomAt: placed(zoom),
      uPaintAt: placed(1),
      uWall: [...options.wall, at.fade],
      ...(inRoom ? { uRoom: room!, uGlass: glass! } : {}),
    });
    g.screen();

    options.onFrame?.(t);
  }

  let slow = 0;
  /** Half a second below 45 pictures a second: draw fewer pixels. With the fewest, below 22 a second: give up. */
  function pace(now: number) {
    const ms = now - last;
    if (!loaded || ms > 400) return;
    const least = quality < 0.5;
    // A phone that saves power shows 30 a second whatever it has to draw; that is still a film.
    slow = clamp(slow + (ms > (least ? 45 : 22) ? ms : -2 * ms), 0, 500);
    if (slow < 500) return;
    slow = 0;
    if (least) throw new Error("orbit: too slow here");
    quality *= 0.8;
    resize();
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    try {
      bake(now - last);
      pace(now);
      draw();
    } catch (error) {
      cancelAnimationFrame(raf);
      if (!dead) options.onFail?.();
      throw error;
    }
    last = now;
    // The photographed Earth clears up out of the drawn one, unless the camera is already too low to care.
    if (world && fresh && (changed || t < 5.4)) {
      changed = shown < 0.1 ? 1 : Math.min(1, changed + dt / 0.9);
      if (changed === 1) {
        [world.far, world.near].forEach((patch, i) => {
          gl.deleteTexture(patch.ground.tex);
          patch.ground = fresh![i]!;
        });
        fresh = null;
      }
    }
    if (world) shown = Math.min(1, shown + dt / 0.7);
    if (lights) lit = Math.min(1, lit + dt / 0.6);
    // If the streets are not built yet, time slows down high above them instead of running into nothing.
    if (playing && world) t = Math.min(LENGTH, t + dt * (loaded ? 1 : clamp((WAIT_AT - t) / 1.4)));
    look.x += (look.toX - look.x) * Math.min(1, dt * 4);
    look.y += (look.toY - look.y) * Math.min(1, dt * 4);
    if (t >= LENGTH && playing) {
      playing = false;
      options.onEnd?.();
    }
  }

  canvas.addEventListener("webglcontextlost", () => {
    if (!dead) options.onFail?.();
  });
  resize();
  raf = requestAnimationFrame(frame);

  return {
    ready,
    play: () => void (playing = true),
    pause: () => void (playing = false),
    seek(to: number) {
      t = clamp(to, 0, loaded ? LENGTH : WAIT_AT);
    },
    /** Metres under one CSS pixel at a moment of the flight. */
    scale: (time: number) => optics(time).metres,
    /** Turn the view a little, -1..1 in both directions. */
    lean(x: number, y: number) {
      look.toX = x * 0.7;
      look.toY = y * 0.4;
    },
    resize,
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** The eye opens up on the way down: from far the streets shine as bright as the city's one light did. */
const smoothGain = (h: number) => {
  // Open for the small town far below, half closed while its lights fill the picture, wide open in the lanes.
  const k = Math.log(h);
  return Math.exp(1.86 * smooth(5, 4, k) - 1.14 * smooth(4, 2.5, k) + 2.28 * smooth(1.6, -0.2, k));
};
