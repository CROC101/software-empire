import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [x: number, y: number, z: number];
type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** Shared materials and shapes for one scene. Everything made here is freed by `dispose`. */
export function createKit() {
  const made = new Map<string, { dispose(): void }>();
  const keep = <T extends { dispose(): void }>(key: string, make: () => T) => {
    const old = made.get(key) as T | undefined;
    if (old) return old;
    const fresh = make();
    made.set(key, fresh);
    return fresh;
  };

  const mat = (color: string, metalness = 0, roughness = 0.6) =>
    keep(
      `mat ${color} ${metalness} ${roughness}`,
      () => new THREE.MeshStandardMaterial({ color, metalness, roughness }),
    );
  // three phases, so a rainbow travels from part to part
  const leds = [0, 1, 2].map((i) =>
    keep(`led ${i}`, () => new THREE.MeshStandardMaterial({ color: "#d9dde3", roughness: 0.35 })),
  ) as [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  const screen = keep(
    "screen",
    () => new THREE.MeshStandardMaterial({ color: "#0b1220", roughness: 0.15 }),
  );
  const glass = keep(
    "glass",
    () =>
      new THREE.MeshStandardMaterial({
        color: "#9fb0c0",
        metalness: 0.1,
        roughness: 0.04,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
  );

  /** null where there is no canvas, as in tests */
  function picture(key: string, w: number, h: number, paint: Paint) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = typeof CanvasRenderingContext2D === "undefined" ? null : canvas.getContext("2d");
    if (!ctx) return null;
    return keep(`picture ${key}`, () => {
      paint(ctx, w, h);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      return map;
    });
  }

  const perforated = (color: string) =>
    keep(`mesh ${color}`, () => {
      const map = picture(`mesh ${color}`, 32, 32, (ctx) => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 32, 32);
        ctx.globalCompositeOperation = "destination-out";
        for (const [x, y] of [
          [8, 8],
          [24, 24],
        ] as const) {
          ctx.beginPath();
          ctx.arc(x, y, 7.5, 0, 7);
          ctx.fill();
        }
      });
      if (map) map.wrapS = map.wrapT = THREE.RepeatWrapping;
      return new THREE.MeshStandardMaterial({
        color,
        map,
        metalness: 0.4,
        roughness: 0.55,
        transparent: true,
        side: THREE.DoubleSide,
      });
    });

  function add(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    at: V3 = [0, 0, 0],
  ) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (parent: THREE.Object3D, size: V3, at: V3, material: THREE.Material, radius = 0) =>
    add(
      parent,
      keep(`box ${size.join()} ${radius}`, () =>
        radius ? new RoundedBoxGeometry(...size, 3, radius) : new THREE.BoxGeometry(...size),
      ),
      material,
      at,
    );
  /** stands along z unless turned */
  const rod = (
    parent: THREE.Object3D,
    r: number,
    length: number,
    at: V3,
    material: THREE.Material,
    axis: "x" | "y" | "z" = "z",
    sides = 24,
  ) => {
    const mesh = add(
      parent,
      keep(`rod ${r} ${length} ${sides}`, () => new THREE.CylinderGeometry(r, r, length, sides)),
      material,
      at,
    );
    if (axis === "z") mesh.rotation.x = Math.PI / 2;
    if (axis === "x") mesh.rotation.z = Math.PI / 2;
    return mesh;
  };
  const ring = (
    parent: THREE.Object3D,
    r: number,
    tube: number,
    at: V3,
    material: THREE.Material,
  ) =>
    add(
      parent,
      keep(`ring ${r} ${tube}`, () => new THREE.TorusGeometry(r, tube, 8, 48)),
      material,
      at,
    );
  const cable = (parent: THREE.Object3D, points: V3[], r: number, material: THREE.Material) =>
    add(
      parent,
      keep(
        `cable ${r} ${points.join()}`,
        () =>
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
            28,
            r,
            8,
          ),
      ),
      material,
    );
  /** many equal boxes in one draw call */
  function rows(parent: THREE.Object3D, size: V3, at: V3[], material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(
      keep(`box ${size.join()} 0`, () => new THREE.BoxGeometry(...size)),
      material,
      at.length,
    );
    at.forEach((p, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p)));
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** Text printed on a part. Faces +z; shrinks to fit its plate. */
  function print(
    parent: THREE.Object3D,
    text: string,
    size: [w: number, h: number],
    at: V3,
    color: string,
    align: "left" | "center" = "center",
  ) {
    const scale = 6;
    const map = picture(
      `${text} ${size.join()} ${color} ${align}`,
      size[0] * scale,
      size[1] * scale,
      (ctx, w, h) => {
        let px = h * 0.72;
        const font = () =>
          (ctx.font = `600 ${px}px "Plus Jakarta Sans UI", "Noto Sans Thai UI", sans-serif`);
        font();
        const wide = ctx.measureText(text).width;
        if (wide > w) {
          px *= w / wide;
          font();
        }
        ctx.fillStyle = color;
        ctx.textBaseline = "middle";
        ctx.textAlign = align;
        ctx.fillText(text, align === "left" ? 0 : w / 2, h / 2);
      },
    );
    if (!map) return null;
    const mesh = add(
      parent,
      keep(`plane ${size.join()}`, () => new THREE.PlaneGeometry(...size)),
      keep(
        `print ${map.uuid}`,
        () =>
          new THREE.MeshStandardMaterial({
            map,
            transparent: true,
            roughness: 0.5,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          }),
      ),
      at,
    );
    mesh.receiveShadow = false;
    return mesh;
  }

  /** Axis along z, air towards +z. The part that turns is named "rotor". */
  function fan(
    parent: THREE.Object3D,
    size: number,
    depth: number,
    color: string,
    led: THREE.Material | null,
  ) {
    const group = new THREE.Group();
    parent.add(group);
    const half = size / 2;
    const frame = keep(`fan frame ${size} ${depth}`, () => {
      const c = size * 0.07;
      const shape = new THREE.Shape();
      shape.moveTo(-half + c, -half);
      for (const [x, y, x2, y2] of [
        [half - c, -half, half, -half + c],
        [half, half - c, half - c, half],
        [-half + c, half, -half, half - c],
        [-half, -half + c, -half + c, -half],
      ] as const) {
        shape.lineTo(x, y);
        shape.lineTo(x2, y2);
      }
      shape.holes.push(new THREE.Path().absarc(0, 0, half * 0.94, 0, Math.PI * 2, true));
      return new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 40,
      }).translate(0, 0, -depth / 2);
    });
    add(group, frame, mat(color, 0.1, 0.6));
    for (const turn of [0.3, 1.87, 3.44, 5.01]) {
      const arm = box(
        group,
        [half * 0.76, 4, 3],
        [Math.cos(turn) * half * 0.56, Math.sin(turn) * half * 0.56, -depth / 2 + 2],
        mat(color, 0.1, 0.6),
      );
      arm.rotation.z = turn;
    }
    const rotor = new THREE.Group();
    rotor.name = "rotor";
    group.add(rotor);
    const blades = keep(`blades ${size} ${depth}`, () => {
      const one = new THREE.Shape();
      one.moveTo(half * 0.3, -half * 0.12);
      one.quadraticCurveTo(half * 0.65, -half * 0.42, half * 0.86, -half * 0.3);
      one.quadraticCurveTo(half * 0.93, 0, half * 0.86, half * 0.2);
      one.quadraticCurveTo(half * 0.55, half * 0.02, half * 0.3, half * 0.14);
      const blade = new THREE.ExtrudeGeometry(one, {
        depth: 1.4,
        bevelEnabled: false,
        curveSegments: 8,
      }).rotateX(0.5);
      return mergeGeometries(
        Array.from({ length: 9 }, (_, i) => blade.clone().rotateZ((i * Math.PI * 2) / 9)),
      );
    });
    const light = color === "#e9ebee" || led !== null;
    add(rotor, blades, light ? mat("#cfd4da", 0, 0.35) : mat("#26292e", 0, 0.45));
    rod(rotor, half * 0.33, depth * 0.8, [0, 0, 0], mat(color, 0.1, 0.5));
    if (led) {
      ring(group, half * 0.955, 1.6, [0, 0, depth / 2], led);
      ring(group, half * 0.955, 1.6, [0, 0, -depth / 2], led);
    }
    return group;
  }

  return {
    mat,
    leds,
    screen,
    glass,
    picture,
    perforated,
    add,
    box,
    rod,
    ring,
    cable,
    rows,
    print,
    fan,
    keep,
    dispose: () => made.forEach((thing) => thing.dispose()),
  };
}
export type Kit = ReturnType<typeof createKit>;
