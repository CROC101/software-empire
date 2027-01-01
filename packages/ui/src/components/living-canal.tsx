"use client";

/**
 * LivingCanal: everything that moves in front of the still picture of the crocodile house (the hub's
 * first screen). Water that carries the light of the lamps, light that streams out of the windows,
 * fireflies, dust in the lamp light, mist in the morning. It lives here and not in the hub because
 * only this package has the WebGL library.
 *
 * Two draws per frame on one canvas: a quad and a cloud of points. Only the water covers what is
 * below it. All the rest has alpha 0, which adds light to the page, so the picture stays as it is.
 *
 * CSS places it: the element stands exactly over the picture, the canvas covers the positioned
 * parent, and --moon says where the moon hangs (0 to 1 of the parent's width).
 */

import { Geometry, Mesh, Program, Renderer, RenderTarget, Texture, Transform, Triangle } from "ogl";
import { useEffect, useRef, useState } from "react";
import { AMBIENT_MS, ambientSkip } from "../lib/ambient";
import { built } from "../lib/gl-built";

type Rgb = [number, number, number];

interface Look {
  /** the lamps of the house: their halo, the rays from the windows, their columns on the water */
  lamps: number;
  /** what the waves throw back from the sky */
  glint: Rgb;
  /** 0: only below the moon, 1: on the whole canal */
  spread: number;
  /** mist over the canal, with its thickness */
  mist: [...Rgb, number];
  /** the ripples of light on the stones above the water */
  ripple: Rgb;
  fireflies: number;
  dust: Rgb;
}

export type CanalMood = "night" | "dusk" | "dawn" | "day";

const LOOKS: Record<CanalMood, Look> = {
  night: {
    lamps: 1,
    glint: [0.46, 0.5, 0.52],
    spread: 0.12,
    mist: [0.2, 0.25, 0.28, 0.3],
    ripple: [0.1, 0.08, 0.05],
    fireflies: 1,
    dust: [0.16, 0.13, 0.09],
  },
  dusk: {
    lamps: 0.85,
    glint: [0.75, 0.42, 0.26],
    spread: 0.45,
    mist: [0.62, 0.42, 0.4, 0.25],
    ripple: [0.12, 0.07, 0.04],
    fireflies: 0.8,
    dust: [0.2, 0.15, 0.1],
  },
  dawn: {
    lamps: 0.35,
    glint: [0.6, 0.45, 0.3],
    spread: 0.6,
    mist: [0.95, 0.9, 0.87, 0.75],
    ripple: [0.2, 0.15, 0.09],
    fireflies: 0,
    dust: [0.3, 0.25, 0.18],
  },
  day: {
    lamps: 0.12,
    glint: [0.8, 0.82, 0.76],
    spread: 1,
    mist: [1, 1, 1, 0],
    ripple: [0.26, 0.27, 0.22],
    fireflies: 0,
    dust: [0.34, 0.32, 0.24],
  },
};

/** The part of the picture that has water: its lowest fifth. The mask covers the same strip. */
const STRIP = 0.8;
const FIREFLIES = 16;
const DUST = 56;

const quadVertex = /* glsl */ `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

/*
 * Drawn once, small: rgb is the halo of every lamp in the picture, alpha the light that streams out
 * of the rooms. The map is half as big again as the picture, so that the light can run out in the
 * air around it. Here and below the top row of the picture is v = 0.
 */
const lightFragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tPicture;
in vec2 vUv;
out vec4 color;
vec4 shine(vec2 p) {
  vec3 c = textureLod(tPicture, p, 0.0).rgb;
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  // the eyes and the wet scales are bright as well, so on the roof only the window counts
  float room = step(0.34, p.y);
  float lit = max(room, step(abs(p.x - 0.435), 0.05));
  // the picture shows the lamps almost white; the light around them is warm
  vec3 warm = mix(vec3(0.8), vec3(1.15, 0.92, 0.68), room);
  return vec4(lit * c * warm * smoothstep(0.65, 0.95, l), room * smoothstep(0.3, 0.8, l));
}
void main() {
  vec2 p = (vUv - 0.5) * 1.5 + 0.5;
  vec3 halo = vec3(0.0);
  for (int i = 0; i < 400; i++) {
    float r = (float(i) + 0.5) / 400.0;
    float a = float(i) * 2.39996;
    halo += shine(p + vec2(cos(a), sin(a) * 1.308) * r * 0.1).rgb * (1.0 - r) * (1.0 - r);
  }
  // look back along the ray to the middle of the rooms
  float ray = 0.0;
  for (int i = 0; i < 64; i++) {
    float r = (float(i) + 0.5) / 64.0;
    ray += shine(mix(p, vec2(0.43, 0.52), r * 0.7)).a * (1.0 - r);
  }
  float house = textureLod(tPicture, p, 0.0).a;
  color = vec4(1.0 - exp(-halo * 0.03), ray / 32.0 * mix(1.0, 0.3, house));
}
`;

const sceneFragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tLight;
uniform sampler2D tStrip;
uniform sampler2D tWater;
uniform vec4 uBox;
uniform vec2 uSize;
uniform float uDpr;
uniform float uTime;
uniform float uMoon;
uniform float uLamps;
uniform vec3 uGlint;
uniform float uSpread;
uniform vec4 uMist;
uniform vec3 uRipple;
out vec4 color;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f *= f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec4 lightAt(vec2 q) {
  return textureLod(tLight, (q - 0.5) / 1.5 + 0.5, 0.0) * smoothstep(-0.25, -0.1, q.x);
}
void main() {
  // the place on the stage in CSS pixels from the top left, and the same place on the picture
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 q = (p - uBox.xy) / uBox.zw;
  float t = uTime;
  color = vec4(0.0);

  float near = q.y - 0.8;
  if (near > 0.03) {
    float dry = 1.0 - textureLod(tWater, vec2(q.x, near * 5.0), 0.0).r;
    vec4 still = textureLod(tStrip, vec2(q.x, near * 5.0), 0.0);
    float inside = smoothstep(0.0, 0.04, q.x) * smoothstep(1.0, 0.96, q.x);

    // the canal lies flat: the same waves are smaller and closer together towards the back
    float far = 0.1 / near;
    vec2 w = vec2((q.x - 0.45) * far, far);
    float wave =
      0.62 * noise(vec2(w.x * 24.0 + t * 0.22, w.y * 34.0 + t * 0.8)) +
      0.38 * noise(vec2(w.x * 57.0 - t * 0.37, w.y * 71.0 - t * 1.1)) - 0.5;
    float body = smoothstep(0.05, 0.11, near) * (1.0 - dry);

    // the picture's own water, pushed about by the waves; what stands in it stays dry
    vec2 push = q + vec2(0.012, 0.014) * wave * near * 7.0;
    vec2 at = vec2(push.x, (push.y - 0.8) * 5.0);
    vec4 moved = mix(still, textureLod(tStrip, at, 0.0), textureLod(tWater, at, 0.0).r);
    color = mix(color, moved, body * inside * smoothstep(0.6, 1.0, moved.a));

    // every lamp draws a column on the water, broken by the waves
    vec3 lamps = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float y = 0.14 + 0.15 * float(i);
      lamps += lightAt(vec2(q.x + wave * 0.03, y)).rgb;
    }
    float crest = smoothstep(0.05, 0.3, wave);
    color.rgb += uLamps * lamps * body * (0.12 + 0.9 * crest);

    // the moon, or the sun
    float path = (p.x - uMoon) / (uSize.y * (0.02 + near * 0.35));
    float shine = max(exp(-path * path), uSpread * (0.35 + 0.65 * noise(w * vec2(5.0, 9.0) + t * 0.1)));
    color.rgb += uGlint * shine * body * smoothstep(0.16, 0.36, wave);

    // light that the water throws up against the stones and the claws
    float web = 1.0 - abs(2.0 * noise(q * vec2(34.0, 58.0) + vec2(t * 0.35, -t * 0.5)) - 1.0);
    web *= 1.0 - abs(2.0 * noise(q * vec2(41.0, 49.0) - vec2(t * 0.3, t * 0.2)) - 1.0);
    color.rgb += uRipple * pow(web, 4.0) * dry * still.a * inside * smoothstep(0.03, 0.115, near);
  }

  // mist lies on the water and drifts
  float bank = smoothstep(0.72, 0.9, q.y) * smoothstep(1.08, 0.94, q.y);
  if (uMist.a * bank > 0.0) {
    float drift =
      0.6 * noise(vec2(q.x * 3.0 + t * 0.045, q.y * 11.0)) +
      0.4 * noise(vec2(q.x * 8.0 - t * 0.06, q.y * 26.0 + t * 0.03));
    float m = uMist.a * bank * smoothstep(0.3, 0.85, drift);
    color = mix(color, vec4(uMist.rgb, 1.0), m);
  }

  // light in the air: it lies over all the rest like a veil, so nothing burns out
  vec4 light = lightAt(q);
  vec2 way = normalize(q - vec2(0.43, 0.52));
  float beam = noise(way * 6.0 + t * 0.07) * noise(way * 17.0 - t * 0.1);
  vec3 glow = light.rgb * (0.85 + 0.3 * noise(q * 7.0 + t * 1.6));
  glow = uLamps * (glow + vec3(1.0, 0.68, 0.33) * light.a * (0.15 + 1.9 * beam));
  float veil = max(glow.r, max(glow.g, glow.b));
  color = vec4(glow, veil) + color * (1.0 - veil);

  // the picture ends in a straight line: water, mist and light end softly before it
  color *= 1.0 - smoothstep(0.92, 1.0, q.y);

  // no visible steps in the soft light
  color.rgb += (hash(gl_FragCoord.xy * 0.017 + fract(t)) - 0.5) / 255.0;
  color.rgb = max(color.rgb, 0.0);
}
`;

/* seed: a place on the picture, a number of its own (0 to 1), and 1 for a firefly or 0 for dust */
const moteVertex = /* glsl */ `#version 300 es
precision highp float;
in vec4 seed;
uniform sampler2D tLight;
uniform vec4 uBox;
uniform vec2 uSize;
uniform float uDpr;
uniform float uTime;
uniform float uLamps;
uniform float uFireflies;
uniform vec3 uDust;
out vec3 vColor;
out float vHalo;
void main() {
  float t = uTime;
  float f = seed.z * 6.2832;
  vec2 q = seed.xy;
  float size;
  if (seed.w > 0.5) {
    q += 0.03 * vec2(sin(t * 0.23 + f) + 0.5 * sin(t * 0.61 + f * 3.0), 0.7 * cos(t * 0.31 + f * 2.0) + 0.4 * sin(t * 0.83 + f));
    vColor = vec3(0.86, 1.0, 0.4) * uFireflies * smoothstep(-0.1, 0.8, sin(t * (0.7 + 0.5 * seed.z) + f * 5.0));
    vHalo = 1.0;
    size = uBox.z * 0.03;
  } else {
    float life = fract(seed.z * 7.0 + t * 0.035);
    q += vec2(0.02 * sin(t * 0.17 + f), 0.05 - 0.1 * life);
    vec4 light = textureLod(tLight, (q - 0.5) / 1.5 + 0.5, 0.0);
    vColor = (uDust + uLamps * (light.rgb * 2.4 + light.a)) * sin(3.1416 * life) * (0.4 + 0.6 * seed.z);
    vHalo = 0.0;
    size = uBox.z * (0.0024 + 0.0024 * seed.z);
  }
  vec2 p = (uBox.xy + q * uBox.zw) / uSize * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
  gl_PointSize = max(size, 2.0) * uDpr;
}
`;
const moteFragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 vColor;
in float vHalo;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float soft = 1.0 - smoothstep(0.2, 1.0, r);
  float spark = exp(-90.0 * r * r) + 0.28 * exp(-7.0 * r * r) * soft;
  color = vec4(vColor * mix(soft, spark, vHalo), 0.0);
}
`;

/** Where they fly: by the plants, over the water beside the house, around the tail. */
const seeds = () => {
  const out = new Float32Array((FIREFLIES + DUST) * 4);
  const homes = [
    [0.05, 0.72],
    [0.08, 0.63],
    [0.02, 0.86],
    [-0.12, 0.93],
    [-0.3, 0.88],
    [0.72, 0.84],
    [0.84, 0.72],
    [0.93, 0.62],
  ];
  for (let i = 0; i < FIREFLIES + DUST; i++) {
    // an even scatter without a random number
    const a = (i * 0.754877) % 1;
    const b = (i * 0.56984) % 1;
    const [x = 0, y = 0] = homes[i % homes.length] ?? [];
    out.set(
      i < FIREFLIES
        ? [x + (a - 0.5) * 0.07, y + (b - 0.5) * 0.08, a, 1]
        : [0.02 + 0.92 * a, 0.18 + 0.7 * b, (a + b) % 1, 0],
      i * 4,
    );
  }
  return out;
};

const load = async (url: string) => {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(url);
  return createImageBitmap(await answer.blob(), { premultiplyAlpha: "premultiply" });
};

/**
 * Lets the browser build a program in the background. ogl builds it again and waits for it, but by
 * then it comes out of the cache; without this the page stands still for a fifth of a second.
 */
const build = async (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  if (!gl.getExtension("KHR_parallel_shader_compile")) return;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  await built(gl, program);
};

export function LivingCanal({
  picture,
  water,
  mood,
  awake,
  className,
}: {
  /** the still picture below, transparent around the house */
  picture: string;
  /** white where the lowest fifth of the picture is water */
  water: string;
  mood: CanalMood;
  /** false holds it still and lets it fade out (data-on goes away) */
  awake: boolean;
  className?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState<((on: boolean) => void) | null>(null);

  useEffect(() => {
    const el = box.current;
    const stage = el?.offsetParent;
    if (!el || !stage) return undefined;

    // no real graphics card: the still picture is all there is
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      failIfMajorPerformanceCaveat: true,
    });
    if (!context) return undefined;
    const renderer = new Renderer({ canvas, alpha: true, depth: false, webgl: 2 });
    const { gl } = renderer;
    canvas.style.position = "absolute";
    el.append(canvas);

    const texture = (image?: ImageBitmap) =>
      new Texture(gl, {
        // ogl uploads it like any picture, only its types leave it out
        image: image as unknown as HTMLImageElement,
        generateMipmaps: false,
        flipY: false,
        minFilter: gl.LINEAR,
        magFilter: gl.LINEAR,
      });

    let gone = false;
    let raf = 0;
    let rest = 0;
    let drawn = 0;
    let time = 0;
    const watch = new ResizeObserver(() => {
      fit();
    });
    const look = LOOKS[mood];
    const uniforms = {
      tLight: { value: texture() },
      tStrip: { value: texture() },
      tWater: { value: texture() },
      uBox: { value: [0, 0, 1, 1] },
      uSize: { value: [1, 1] },
      uDpr: { value: 1 },
      uTime: { value: 0 },
      uMoon: { value: 0 },
      uLamps: { value: look.lamps },
      uGlint: { value: look.glint },
      uSpread: { value: look.spread },
      uMist: { value: look.mist },
      uRipple: { value: look.ripple },
      uFireflies: { value: look.fireflies },
      uDust: { value: look.dust },
    };
    const scene = new Transform();

    const fit = () => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const area = stage.getBoundingClientRect();
      const moon = Number(getComputedStyle(el).getPropertyValue("--moon"));
      // sharp enough for water, and never more than 1.6 million pixels
      renderer.dpr = Math.min(
        window.devicePixelRatio,
        Math.sqrt(1.6e6 / (area.width * area.height)),
      );
      renderer.setSize(area.width, area.height);
      canvas.style.left = `${String(area.left - left)}px`;
      canvas.style.top = `${String(area.top - top)}px`;
      uniforms.uBox.value = [left - area.left, top - area.top, width, height];
      uniforms.uSize.value = [area.width, area.height];
      uniforms.uDpr.value = renderer.dpr;
      uniforms.uMoon.value = moon * area.width;
      renderer.render({ scene });
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      clearTimeout(rest);
    };
    const lost = () => {
      stop();
      watch.disconnect();
      setRun(null);
    };

    // a hidden tab gets no frames, so it needs no care here
    let seen = 0;
    let busy = 0;
    let last = 0;
    const next = () => {
      raf = requestAnimationFrame(frame);
    };
    const frame = (now: number) => {
      // the first second is the test: a computer that cannot keep up gets the still picture back
      if (busy < 1000) {
        busy += Math.min(now - (last || now), 100);
        last = now;
        seen += 1;
        if (busy >= 1000 && seen < 30) {
          lost();
          return;
        }
      }
      const skip = ambientSkip(now, drawn);
      const near = skip && now - drawn < AMBIENT_MS;
      if (!skip) {
        time += Math.min(now - drawn, 100) / 1000;
        drawn = now;
        uniforms.uTime.value = time;
        renderer.render({ scene });
      }
      // a frame that is asked for makes the browser go through the whole page, even if nothing is
      // drawn: so rest until the next picture is near, also while the page scrolls
      if (busy < 1000 || near) next();
      else rest = window.setTimeout(next, AMBIENT_MS - 8);
    };

    const start = async () => {
      const [whole, mask] = await Promise.all([
        load(picture),
        load(water),
        build(context, quadVertex, lightFragment),
        build(context, quadVertex, sceneFragment),
        build(context, moteVertex, moteFragment),
      ]);
      const { width, height } = whole;
      const top = Math.round(height * STRIP);
      const [small, strip] = await Promise.all([
        createImageBitmap(whole, { resizeWidth: 320, resizeHeight: 245 }),
        createImageBitmap(whole, 0, top, width, height - top),
      ]);
      whole.close();
      if (gone) return;

      const quad = new Triangle(gl);
      const flat = { depthTest: false, depthWrite: false };
      const light = new RenderTarget(gl, { width: 320, height: 245, depth: false });
      renderer.render({
        scene: new Mesh(gl, {
          geometry: quad,
          program: new Program(gl, {
            vertex: quadVertex,
            fragment: lightFragment,
            uniforms: { tPicture: { value: texture(small) } },
            ...flat,
          }),
        }),
        target: light,
      });
      uniforms.tLight.value = light.texture;
      uniforms.tStrip.value = texture(strip);
      uniforms.tWater.value = texture(mask);

      new Mesh(gl, {
        geometry: quad,
        program: new Program(gl, {
          vertex: quadVertex,
          fragment: sceneFragment,
          uniforms,
          ...flat,
        }),
      }).setParent(scene);
      const glow = new Program(gl, {
        vertex: moteVertex,
        fragment: moteFragment,
        uniforms,
        transparent: true,
        ...flat,
      });
      glow.setBlendFunc(gl.ONE, gl.ONE);
      new Mesh(gl, {
        mode: gl.POINTS,
        geometry: new Geometry(gl, { seed: { size: 4, data: seeds() } }),
        program: glow,
      }).setParent(scene);

      watch.observe(stage);
      setRun(() => (on: boolean) => {
        stop();
        if (on) next();
      });
    };
    canvas.addEventListener("webglcontextlost", lost);
    // no picture, no layer: the still one is on the page either way
    start().catch(lost);

    return () => {
      gone = true;
      stop();
      watch.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [picture, water, mood]);

  useEffect(() => {
    run?.(awake);
  }, [run, awake]);

  return <span ref={box} aria-hidden className={className} data-on={(run && awake) || undefined} />;
}
