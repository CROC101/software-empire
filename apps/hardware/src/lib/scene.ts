import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { missing, mm, SLOTS, type Build, type Slot } from "./build";
import { createKit, type Kit } from "./kit";
import { layout, type Layout } from "./layout";
import { APART, draw } from "./models";
import starters from "./starters.json";

export interface View {
  /** side panel taken off */
  open: boolean;
  apart: boolean;
  on: boolean;
  /** part shown with a frame around it */
  focus: Slot | null;
}

const ACCENT = "#4a8cff";
const SAMPLE = starters[0]?.build as unknown as Build;
const ease = (t: number) => 1 - (1 - Math.max(0, t)) ** 3;

/** Draws the machine into `canvas`. Throws when the browser has no WebGL. */
export function createScene(
  canvas: HTMLCanvasElement,
  onPick: (hit: Slot | "power") => void,
  calm: boolean,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = room.texture;
  scene.environmentIntensity = 1.1;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 20, 8000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !calm;
  controls.enablePan = false;
  controls.autoRotateSpeed = 9;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;

  const sun = new THREE.DirectionalLight("#fff", 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.2;
  scene.add(sun, sun.target);
  // the inside of a black case is dark in life too; this is the lamp on the bench
  const lamp = new THREE.PointLight("#fff", 620000, 1800, 2);
  // light the coloured LEDs throw on the parts around them
  const glow = new THREE.PointLight("#fff", 0, 1200, 2);
  scene.add(lamp, glow);
  const floorShape = new THREE.PlaneGeometry(6000, 6000);
  const floorPaint = new THREE.ShadowMaterial({ opacity: 0.28 });
  const floor = new THREE.Mesh(floorShape, floorPaint);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -11;
  floor.receiveShadow = true;
  scene.add(floor);

  const frame = new THREE.Box3Helper(new THREE.Box3(), ACCENT);
  scene.add(frame);

  let kit: Kit = createKit();
  let machine = new THREE.Group();
  let parts = new Map<Slot, THREE.Group>();
  let rotors: THREE.Object3D[] = [];
  let build: Build = {};
  let place: Layout = layout(build);
  let view: View = { open: false, apart: false, on: false, focus: null };
  let hover: Slot | null = null;
  const enter = new Map<Slot, number>();
  let open = 0;
  let apart = 0;
  let spin = 0;
  let hue = 0;
  let queued = 0;
  let last = 0;
  let ended = false;
  let framed = "";
  /** the show: parts spiral in from all round, with a flash each time one lands */
  let showing = false;
  let flash = 0;

  const invalidate = () => {
    if (!queued && !ended) queued = requestAnimationFrame(tick);
  };

  function toward(value: number, goal: number, step: number) {
    if (calm) return goal;
    return value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);
  }

  function pose() {
    const pulled = ease(apart);
    for (const [slot, group] of parts) {
      const t = enter.get(slot) ?? 1;
      const [x, y, z] = APART[slot];
      const far = 1 - ease(t);
      const turn = SLOTS.findIndex((s) => s.slot === slot);
      const angle = turn * 2.4;
      const swirl = showing ? far : 0;
      group.visible = t > 0;
      group.rotation.y = swirl * Math.PI * (turn % 2 ? 2 : -2);
      group.position.set(
        x * pulled + swirl * Math.cos(angle) * 900,
        y * pulled + far * 60 + swirl * (400 + Math.sin(angle) * 300),
        z * pulled + far * 420,
      );
    }
    const side = parts.get("case")?.getObjectByName("side");
    if (side) {
      side.position.set(0, 0, ease(open) * 260);
      side.visible = open < 1;
    }
    const target = hover ?? view.focus;
    const group = target && target !== "case" ? parts.get(target) : undefined;
    frame.visible = Boolean(group) && !view.on;
    if (group) frame.box.setFromObject(group).expandByScalar(4);
  }

  function lights() {
    kit.leds.forEach((led, i) => {
      led.emissive.setHSL((hue + i * 0.12) % 1, 0.75, 0.55);
      led.emissiveIntensity = view.on ? 1.8 : 0;
    });
    glow.color.setHSL(hue, 0.7, 0.7);
    glow.intensity = view.on ? 150000 : flash * 500000;
    kit.screen.emissive.set("#2a5a9a");
    kit.screen.emissiveIntensity = view.on ? 0.9 : 0;
  }

  const roomy = () => 1 + apart * 0.35;

  function tick(now: number) {
    queued = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    open = toward(open, view.open || view.apart ? 1 : 0, dt * 2.2);
    const was = roomy();
    apart = toward(apart, view.apart ? 1 : 0, dt * 1.6);
    // step back as the parts spread out, and return with them
    camera.position
      .sub(controls.target)
      .multiplyScalar(roomy() / was)
      .add(controls.target);
    spin = calm ? 0 : toward(spin, view.on ? 1 : 0, dt * 0.7);
    let moving = open % 1 !== 0 || apart % 1 !== 0 || spin > 0 || (view.on && !calm);
    for (const [slot, t] of enter) {
      if (t >= 1) enter.delete(slot);
      else {
        const next = toward(t, 1, dt * (showing ? 1.1 : 1.7));
        if (showing && next >= 1) flash = 1;
        enter.set(slot, next);
        moving = true;
      }
    }
    if (showing && !enter.size) {
      showing = false;
      // the spin leaves the camera anywhere: end on the usual view
      home();
    }
    controls.autoRotate = showing;
    flash = Math.max(0, flash - dt * 3);
    moving ||= showing || flash > 0;
    if (spin > 0) {
      hue = (hue + dt * 0.05) % 1;
      for (const rotor of rotors) rotor.rotation.z -= dt * spin * 16;
    }
    lights();
    pose();
    // fires "change", which asks for the next frame while the camera is still gliding
    controls.update();
    renderer.render(scene, camera);
    if (moving) invalidate();
  }
  controls.addEventListener("change", invalidate);
  canvas.addEventListener("webglcontextrestored", invalidate);

  function clear() {
    machine.traverse((thing) => {
      if (thing instanceof THREE.InstancedMesh) thing.dispose();
    });
    scene.remove(machine);
    kit.dispose();
  }

  /** The distance line between the end of the card and the first thing it would hit. */
  function gauge(group: THREE.Group) {
    const { gpu, case: box } = build;
    if (!gpu?.len || !box?.gpuMax || place.sandwich) return;
    const gap = mm(box.gpuMax - gpu.len);
    const color = gap < 0 ? "#e5484d" : ACCENT;
    const line = kit.keep("gauge", () => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    const from = -place.d / 2 + 4 + gpu.len;
    const to = from + gap;
    const y = place.board.top - 163 - 24;
    const z = place.board.z + 12 + 126;
    for (const x of [from, to]) kit.box(group, [1.4, 30, 1.4], [x, y, z], line).castShadow = false;
    kit.box(
      group,
      [Math.max(1, Math.abs(gap)), 1.4, 1.4],
      [(from + to) / 2, y, z],
      line,
    ).castShadow = false;
    const text = gap < 0 ? `ยาวเกิน ${-gap} มม.` : `เหลือ ${gap} มม.`;
    kit.print(
      group,
      text,
      [86, 15],
      [Math.min((from + to) / 2, place.d / 2 - 48), y - 24, z],
      color,
    );
  }

  function redraw() {
    clear();
    kit = createKit();
    machine = new THREE.Group();
    parts = new Map();
    rotors = [];
    place = layout(build);
    const absent = new Set(missing(build).map((s) => s.slot));
    for (const { slot } of SLOTS) {
      const group = draw(slot, build, place, kit);
      if (group) {
        if (slot === "gpu") gauge(group);
        parts.set(slot, group);
        machine.add(group);
        continue;
      }
      // an empty place is an outline of a common part, and can be clicked like the part
      if (!absent.has(slot) || slot === "case" || !build.case) continue;
      const shape = draw(slot, { ...build, [slot]: SAMPLE[slot] }, place, kit);
      const solid = slot === "psu" ? shape?.children[0] : shape;
      if (!solid) continue;
      const bounds = new THREE.Box3().setFromObject(solid);
      const size = bounds.getSize(new THREE.Vector3());
      const ghost = new THREE.Group();
      ghost.userData.slot = slot;
      const paint = kit.keep(
        "ghost",
        () =>
          new THREE.MeshBasicMaterial({
            color: ACCENT,
            transparent: true,
            opacity: 0.12,
            depthWrite: false,
          }),
      );
      const lines = kit.keep("ghost line", () => new THREE.LineBasicMaterial({ color: ACCENT }));
      const block = kit.box(
        ghost,
        [size.x, size.y, size.z],
        bounds.getCenter(new THREE.Vector3()).toArray(),
        paint,
      );
      block.receiveShadow = false;
      const edges = new THREE.LineSegments(
        kit.keep(`edge ${slot}`, () => new THREE.EdgesGeometry(block.geometry)),
        lines,
      );
      edges.position.copy(block.position);
      ghost.add(edges);
      parts.set(slot, ghost);
      machine.add(ghost);
    }
    machine.traverse((thing) => {
      if (thing.name === "rotor") rotors.push(thing);
    });
    scene.add(machine);

    const { d, w, h } = place;
    sun.position.set(d * 0.9, h * 2.2, w + 700);
    sun.target.position.set(0, h / 2, 0);
    const reach = Math.max(d, h) * (build.monitor ? 2 : 1.1);
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 50,
      far: 4000,
    });
    sun.shadow.camera.updateProjectionMatrix();
    lamp.position.set(d * 0.12, h * 0.62, w / 2 + 260);
    glow.position.set(d * 0.2, h * 0.7, w * 0.45);
    const size = `${d} ${w} ${h} ${Boolean(build.monitor)}`;
    if (size !== framed) {
      framed = size;
      home();
    }
    invalidate();
  }

  function home() {
    const { d, w, h } = place;
    const wide = build.monitor ? d + 700 : d;
    const radius = Math.hypot(wide, h, w) / 2;
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const fit = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
    const far = (radius / Math.sin(fit)) * 1.04 * roomy();
    controls.target.set(build.monitor ? -340 : 0, h * 0.46, 0);
    controls.minDistance = radius * 0.7;
    controls.maxDistance = far * 3;
    camera.position
      .copy(controls.target)
      .add(new THREE.Vector3(0.44, 0.2, 1).normalize().multiplyScalar(far));
    invalidate();
  }

  const ray = new THREE.Raycaster();
  function under(event: PointerEvent): Slot | "power" | null {
    const at = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - at.left) / at.width) * 2 - 1,
        1 - ((event.clientY - at.top) / at.height) * 2,
      ),
      camera,
    );
    let found: Slot | null = null;
    for (const { object } of ray.intersectObject(machine)) {
      if (object.name === "button") return "power";
      let up: THREE.Object3D | null = object;
      let glass = false;
      while (up && !up.userData.slot) {
        glass ||= up.name === "side";
        up = up.parent;
      }
      const slot = up?.userData.slot as Slot | undefined;
      if (!slot) continue;
      if (slot !== "case") return slot;
      found = "case";
      // look through the window, stop at metal
      if (!glass && (object as THREE.Mesh).material !== kit.glass) return found;
    }
    return found;
  }

  let down: [number, number] | null = null;
  const press = (e: PointerEvent) => (down = [e.clientX, e.clientY]);
  const release = (e: PointerEvent) => {
    const still = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6;
    down = null;
    const hit = still ? under(e) : null;
    if (hit) onPick(hit);
  };
  let looked = 0;
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.buttons || e.timeStamp - looked < 60) return;
    looked = e.timeStamp;
    const hit = under(e);
    canvas.style.cursor = hit ? "pointer" : "grab";
    const slot = hit === "power" ? null : hit;
    if (slot === hover) return;
    hover = slot;
    invalidate();
  };
  const leave = () => {
    hover = null;
    invalidate();
  };
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);

  const watch = new ResizeObserver(([entry]) => {
    const { width = 0, height = 0 } = entry?.contentRect ?? {};
    if (!width || !height) return;
    const before = camera.aspect;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (Math.abs(before - camera.aspect) > 0.15) home();
    invalidate();
  });
  if (canvas.parentElement) watch.observe(canvas.parentElement);

  // names printed on parts need the fonts first
  void Promise.allSettled([
    document.fonts.load('600 20px "Plus Jakarta Sans UI"'),
    document.fonts.load('600 20px "Noto Sans Thai UI"', "เหลือ"),
  ]).then(() => !ended && redraw());

  return {
    setBuild(next: Build) {
      // several new parts go in one after another, in the order a person would fit them
      let wait = 0;
      for (const { slot } of SLOTS) {
        if (calm || slot === "case" || !next[slot] || next[slot] === build[slot]) continue;
        enter.set(slot, wait);
        wait -= 0.35;
      }
      build = next;
      redraw();
    },
    setView(next: View) {
      view = next;
      invalidate();
    },
    home,
    assemble() {
      if (calm) return;
      showing = true;
      let wait = 0;
      for (const { slot } of SLOTS) {
        if (!build[slot]) continue;
        enter.set(slot, wait);
        wait -= 0.3;
      }
      invalidate();
    },
    dispose() {
      ended = true;
      cancelAnimationFrame(queued);
      watch.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextrestored", invalidate);
      clear();
      frame.dispose();
      floorShape.dispose();
      floorPaint.dispose();
      sun.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
