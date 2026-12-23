import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SLOTS } from "./build";
import type { Kind, Part } from "./data";
import { drawGear } from "./gear";
import { createKit, type Kit } from "./kit";
import { layout } from "./layout";
import { draw } from "./models";

function model(kind: Kind, part: Part, kit: Kit) {
  const slot = SLOTS.find((s) => s.kind === kind)?.slot;
  if (!slot) return drawGear(kind, part, kit);
  const build = { [slot]: part };
  return draw(slot, build, layout(build), kit);
}

/** The chosen parts side by side at one scale. Throws when the browser has no WebGL. */
export function createLineup(canvas: HTMLCanvasElement, kind: Kind, parts: Part[]) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = room.texture;
  scene.environmentIntensity = 1.2;
  pmrem.dispose();
  const sun = new THREE.DirectionalLight("#fff", 1.6);
  sun.position.set(1, 2, 2);
  scene.add(sun);

  const kit = createKit();
  const made = parts.map((part) => model(kind, part, kit)).filter((g) => g !== null);
  // each piece of a model and where it sits, so the model can be pulled apart and put back
  const pieces: { node: THREE.Object3D; home: THREE.Vector3; out: THREE.Vector3 }[] = [];
  const sizes = made.map((g) => {
    // a card hangs fans down inside a machine, so turn them to face the viewer
    if (kind === "gpu") g.rotation.x = -Math.PI / 2;
    const box = new THREE.Box3().setFromObject(g);
    const middle = box.getCenter(new THREE.Vector3());
    // a model wrapped in single groups comes apart at the first level with several pieces
    let body: THREE.Object3D = g;
    while (body.children.length === 1 && body.children[0]?.type === "Group")
      body = body.children[0];
    const turn = body.getWorldQuaternion(new THREE.Quaternion()).invert();
    for (const node of body.children) {
      const from = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
      const out = from.sub(middle).multiplyScalar(0.35);
      // the offset is measured in the room, the piece moves inside its turned model
      out.applyQuaternion(turn);
      pieces.push({ node, home: node.position.clone(), out });
    }
    return { box, middle, size: box.getSize(new THREE.Vector3()) };
  });
  const gap = Math.max(20, ...sizes.map((s) => s.size.x * 0.18));
  const total = sizes.reduce((sum, s) => sum + s.size.x + gap, -gap);
  let x = -total / 2;
  made.forEach((g, i) => {
    const size = sizes[i];
    if (!size) return;
    const { box, middle } = size;
    g.position.set(x + size.size.x / 2 - middle.x, -box.min.y, -middle.z);
    x += size.size.x + gap;
    scene.add(g);
  });

  const tall = Math.max(1, ...sizes.map((s) => s.size.y));
  const deep = Math.max(1, ...sizes.map((s) => s.size.z));
  const radius = Math.max(1, Math.hypot(total, tall, deep) / 2);
  const camera = new THREE.PerspectiveCamera(28, 1, radius / 20, radius * 40);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.target.set(0, tall / 2, 0);

  let queued = 0;
  const render = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      renderer.render(scene, camera);
    });
  };
  let spread = false;
  function home() {
    // far enough for both the row's width and the tallest part, plus the depth that leans forward
    const up = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const reach = Math.max(total / 2 / (up * camera.aspect), tall / 2 / up);
    camera.position
      .set(0.25, 0.4, 1)
      .normalize()
      .multiplyScalar((reach * 1.2 + deep) * (spread ? 1.35 : 1))
      .add(controls.target);
    controls.update();
    render();
  }
  controls.addEventListener("change", render);
  const frame = canvas.parentElement ?? canvas;
  const watch = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = frame;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    home();
  });
  watch.observe(frame);

  return {
    home,
    apart(on: boolean) {
      if (on !== spread) {
        // step back so the pulled pieces stay in the picture, keeping the angle the viewer chose
        camera.position.sub(controls.target).multiplyScalar(on ? 1.35 : 1 / 1.35);
        camera.position.add(controls.target);
        controls.update();
        spread = on;
      }
      for (const { node, home: at, out } of pieces)
        node.position.copy(at).addScaledVector(out, on ? 1 : 0);
      render();
    },
    dispose() {
      cancelAnimationFrame(queued);
      watch.disconnect();
      controls.dispose();
      kit.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
