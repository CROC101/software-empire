import type { SkyPhase } from "@empire/core/sky";
import { subscribeTheme } from "@empire/core/theme";
import { cn, useAmbience, useReducedMotionAfterMount, useTokenColors } from "@empire/ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { between, horizonOf, project } from "@/lib/camera";
import { moonAt, moonLean, moonPath } from "@/lib/moon";
import type { PoseFor } from "@/lib/poses";
import { CLOTH, createScene, NOWHERE, SKY, type Pose, type SceneGl } from "@/lib/scene-gl";

const viewport = () => {
  const { clientWidth: w, clientHeight: h } = document.documentElement;
  return `${String(w)} ${String(h)}`;
};
/** The real sky over the visitor (<html data-sun>, @empire/core/theme): midnight is never a day scene. */
const realSun = () => (document.documentElement.dataset.sun ?? "day") as SkyPhase;
const onResize = (cb: () => void) => {
  addEventListener("resize", cb);
  return () => {
    removeEventListener("resize", cb);
  };
};

/** The page's visible size in px. The height leaves out the phone's moving address bar. */
export function useViewport() {
  const [w = 0, h = 0] = useSyncExternalStore(onResize, viewport).split(" ").map(Number);
  return { w, h };
}

const MOVE_MS = 900;
const ease = (t: number) => 1 - (1 - t) ** 3.2;

/** The camera's last move. Everything drawn with the camera reads the same clock. */
interface Move {
  from: Pose;
  to: Pose;
  start: number;
}
function poseAt({ from, to, start }: Move, time: number): Pose {
  const t = (time - start) / MOVE_MS;
  if (t >= 1 || from === to) return to;
  const k = ease(Math.max(0, t));
  const mix = (a: number, b: number) => a + (b - a) * k;
  const [plainA, plainB] = [from.plain ?? NOWHERE, to.plain ?? NOWHERE];
  return {
    camera: between(from.camera, to.camera, k),
    moon: {
      x: mix(from.moon.x, to.moon.x),
      y: mix(from.moon.y, to.moon.y),
      r: mix(from.moon.r, to.moon.r),
    },
    plain: [mix(plainA[0], plainB[0]), mix(plainA[1], plainB[1])],
  };
}

const SetPose = createContext<(pose: PoseFor) => void>(() => undefined);
const MoveRef = createContext<RefObject<Move | null>>({ current: null });

/** For things that lie on the table and move with the camera: its pose at a frame's time. */
export function usePoseAt() {
  const moveRef = useContext(MoveRef);
  return useCallback(
    (time: number) =>
      moveRef.current && {
        pose: poseAt(moveRef.current, time),
        still:
          time - moveRef.current.start >= MOVE_MS || moveRef.current.from === moveRef.current.to,
      },
    [moveRef],
  );
}

/** Moves the scene's camera to where this page looks from, and returns the pose to lay out by. */
export function useStage(poseFor: PoseFor): Pose & { w: number; h: number } {
  const setPose = useContext(SetPose);
  const { w, h } = useViewport();
  useLayoutEffect(() => {
    setPose(poseFor);
  }, [poseFor, setPose]);
  return useMemo(() => ({ ...poseFor(w, h), w, h }), [poseFor, w, h]);
}

/**
 * The world behind every page: the sky with tonight's true moon, the far shore, the water and the
 * round table whose cloth runs on as the page itself. It stays while pages change, so going from
 * one to another is a turn of the head.
 */
export function SceneProvider({ first, children }: { first: PoseFor; children: ReactNode }) {
  const [poseFor, setPoseFor] = useState<PoseFor>(() => first);
  const [setPose] = useState(() => (next: PoseFor) => {
    setPoseFor(() => next);
  });
  const moveRef = useRef<Move>(null);
  return (
    <SetPose value={setPose}>
      <MoveRef value={moveRef}>
        <Scene poseFor={poseFor} moveRef={moveRef} />
        {children}
      </MoveRef>
    </SetPose>
  );
}

function Scene({ poseFor, moveRef }: { poseFor: PoseFor; moveRef: RefObject<Move | null> }) {
  const { w, h } = useViewport();
  const { dark } = useAmbience();
  const reduced = useReducedMotionAfterMount();
  const sun = useSyncExternalStore(subscribeTheme, realSun, () => "day" as const);
  const night = sun === "night";
  const colors = useTokenColors([...CLOTH[dark ? "night" : "day"], ...SKY[sun]]);
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneGl>(null);
  const [ready, setReady] = useState(false);
  const pose = useMemo(() => poseFor(w, h), [poseFor, w, h]);

  // one renderer for the life of the page, on a canvas of its own: a context that was given back
  // cannot be taken up again on the same element
  useEffect(() => {
    const el = document.createElement("canvas");
    el.className = "size-full";
    box.current?.append(el);
    const made = createScene(el);
    scene.current = made;
    const { phase } = moonAt();
    made?.setMoon(phase, (moonLean(phase) * Math.PI) / 180);
    const lost = (event: Event) => {
      event.preventDefault();
      scene.current = null;
      setReady(false);
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      scene.current = null;
      made?.dispose();
      el.remove();
    };
  }, []);

  useEffect(() => {
    const gl = scene.current;
    if (!gl || !colors || w === 0) return;
    gl.resize(w, h, Math.min(devicePixelRatio, w < 600 ? 1.5 : 2));
    gl.setColors(colors, night);
    gl.paint(moveRef.current ? poseAt(moveRef.current, performance.now()) : pose);
    setReady(true);
    // the pose has its own effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colors, night, w, h]);

  // turn toward the new pose; a window that changes its size, or a picture without WebGL, jumps
  const size = useRef("");
  useEffect(() => {
    const time = performance.now();
    const at = `${String(w)} ${String(h)}`;
    const turn = ready && !reduced && size.current === at && moveRef.current;
    size.current = at;
    moveRef.current = { from: turn ? poseAt(turn, time) : pose, to: pose, start: time };
  }, [pose, w, h, ready, reduced, moveRef]);

  // paint the turn, then keep only the water alive while it can be seen
  useEffect(() => {
    const el = box.current;
    if (!ready || !el) return;
    let frame = 0;
    let last = 0;
    let slow = 0;
    let step = 1000 / 40;
    let seen = true;
    let turning = true;
    const tick = (time: number) => {
      const gl = scene.current;
      if (!gl || !moveRef.current) return;
      if (turning) {
        const now = poseAt(moveRef.current, time);
        gl.paint(now);
        turning = now !== pose;
      } else if (time - last >= step) {
        // a machine that cannot keep up gets fewer frames, then a still picture: never a blurred one
        if (last && time - last > step * 2.2 && ++slow > 10) {
          slow = 0;
          step *= 2;
          if (step > 110) return;
        }
        last = time;
        if (!gl.ripple(pose) || reduced) return;
      }
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (seen && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? true;
      wake();
    });
    watch.observe(el);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [pose, ready, reduced, moveRef]);

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none inset-x-0 top-0 -z-10 overflow-hidden",
        pose.pin ? "fixed" : "absolute",
      )}
    >
      <Drawn pose={pose} w={w} h={h} />
      <div
        ref={box}
        className="absolute inset-0 transition-opacity duration-500"
        style={{ opacity: ready ? 1 : 0 }}
      />
    </div>
  );
}

/** The same picture in plain SVG: it is there from the first paint, and stays without WebGL. */
function Drawn({ pose, w, h }: { pose: Pose; w: number; h: number }) {
  const { camera: c, moon } = pose;
  const horizon = horizonOf(c);
  const { phase } = moonAt();
  const rim: string[] = [];
  for (let a = -90; a <= 90; a += 5) {
    const r = (a * Math.PI) / 180;
    const p = project(c, Math.sin(r), -Math.cos(r));
    if (p.scale > 0) rim.push(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return (
    <svg width={w} height={h} className="block">
      <defs>
        <linearGradient id="tt-sky" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--tt-sky-high)" />
          <stop offset="1" stopColor="var(--tt-sky-low)" />
        </linearGradient>
        <linearGradient id="tt-water" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--tt-water-far)" />
          <stop offset="1" stopColor="var(--tt-water-near)" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} className="fill-background" />
      {horizon > 0 && <rect width={w} height={horizon + 1} fill="url(#tt-sky)" />}
      <rect y={Math.max(0, horizon)} width={w} height={h * 0.45} fill="url(#tt-water)" />
      <g
        transform={`translate(${String(moon.x)} ${String(moon.y)}) rotate(${String(moonLean(phase))})`}
      >
        <path d={moonPath(phase, moon.r)} fill="var(--tt-moon)" />
      </g>
      <path d={`M${rim.join("L")}V${String(h)}H-${String(w)}Z`} className="fill-background" />
    </svg>
  );
}
