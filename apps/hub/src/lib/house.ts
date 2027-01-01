/**
 * The crocodile house on the front page: where every room lies on the rendered picture
 * (public/house, made by scripts/house). Boxes are percent of that picture: left, top, width, height.
 */
export type Box = readonly [left: number, top: number, width: number, height: number];

export interface Room {
  /** a subsystem, or "hall" for the front door */
  slug: string;
  /** what this room is in a house */
  place: string;
  /** index into FLOORS */
  floor: 0 | 1 | 2 | 3;
  /** the room itself: the hot spot on the house and the window of the line house */
  opening: Box;
  /** what the camera shows, 8:5; `night-<slug>.webp` and `day-<slug>.webp` are exactly this box */
  view: Box;
}

/** A box as a place on the picture. */
export const at = ([left, top, width, height]: Box) => ({
  left: `${String(left)}%`,
  top: `${String(top)}%`,
  width: `${String(width)}%`,
  height: `${String(height)}%`,
});

export const FLOORS = ["ชั้นล่าง", "ชั้นสอง", "ชั้นสาม", "ใต้หลังคา"] as const;

/** Height of the picture for a width of 1 (2400 x 1835). */
export const RATIO = 0.7646;

/** In walking order: in through the front door, along each floor, up to the attic. */
export const ROOMS: readonly Room[] = [
  {
    slug: "hall",
    place: "โถงบ้าน",
    floor: 0,
    opening: [31.222, 68.047, 10.407, 14.793],
    view: [27.014, 67.751, 18.824, 15.385],
  },
  {
    slug: "commerce",
    place: "หน้าร้าน",
    floor: 0,
    opening: [14.027, 68.047, 17.195, 14.793],
    view: [13.213, 67.751, 18.824, 15.385],
  },
  {
    slug: "toolboxes",
    place: "โต๊ะช่าง",
    floor: 0,
    opening: [41.629, 68.047, 15.385, 14.793],
    view: [39.91, 67.751, 18.824, 15.385],
  },
  {
    slug: "hardware",
    place: "ห้องประกอบคอม",
    floor: 0,
    opening: [57.014, 68.047, 16.742, 14.793],
    view: [55.973, 67.751, 18.824, 15.385],
  },
  {
    slug: "community",
    place: "ห้องนั่งเล่น",
    floor: 1,
    opening: [14.027, 52.071, 16.742, 14.793],
    view: [12.986, 51.775, 18.824, 15.385],
  },
  {
    slug: "versus",
    place: "ห้องเล่นเกม",
    floor: 1,
    opening: [30.769, 52.071, 14.027, 14.793],
    view: [28.371, 51.775, 18.824, 15.385],
  },
  {
    slug: "stream",
    place: "ห้องถ่ายทอดสด",
    floor: 1,
    opening: [44.796, 52.071, 14.028, 14.793],
    view: [42.398, 51.775, 18.824, 15.385],
  },
  {
    slug: "design",
    place: "โต๊ะออกแบบ",
    floor: 1,
    opening: [58.824, 52.071, 14.932, 14.793],
    view: [56.878, 51.775, 18.824, 15.385],
  },
  {
    slug: "crocnotes",
    place: "โต๊ะเขียนมือ",
    floor: 2,
    opening: [14.027, 36.095, 19.005, 14.793],
    view: [13.647, 35.414, 19.765, 16.154],
  },
  {
    slug: "crocbyte",
    place: "ห้องทำงานของเจ้าของบ้าน",
    floor: 2,
    opening: [33.032, 36.095, 22.172, 14.793],
    view: [32.589, 34.068, 23.059, 18.846],
  },
  {
    slug: "canva",
    place: "ห้องวาดรูป",
    floor: 2,
    opening: [55.204, 36.095, 18.552, 14.793],
    view: [54.833, 35.607, 19.294, 15.769],
  },
  {
    slug: "tarot",
    place: "โต๊ะไพ่",
    floor: 3,
    opening: [36.301, 10.982, 15.181, 14.557],
    view: [34.63, 10.691, 18.523, 15.139],
  },
];

/** The two eyeballs. The picture has no pupils: the page draws them, so the crocodile can look around. */
export const EYES: readonly Box[] = [
  [22.55, 2.4, 10.2, 13.2],
  [55, 2.4, 10.2, 13.2],
];

/** Scroll in hundredths of the screen: into the first room and out of the last, and through each. house.css has the same. */
export const LEAVE = 30;
export const STEP = 60;

/** The camera comes a little nearer while it stays in a room, so the picture always answers the finger. */
export const NEAR = 1.04;

const num = (n: number) => String(Number(n.toFixed(4)));

/** A room fills the frame: where the picture stands and its zoom, in the lengths of house.css. */
const lens = ({ view: [left, top, width, height] }: Room, near: number) => ({
  x: `var(--cx) - ${num(((left + width / 2) / width) * near)} * var(--k) * var(--w)`,
  y: `var(--cy) - ${num((((top + height / 2) * RATIO) / width) * near)} * var(--k) * var(--w)`,
  zoom: (100 / width) * near,
});

const inside = (room: Room, near: number) => {
  const { x, y, zoom } = lens(room, near);
  return `translate(calc(${x}), calc(${y})) scale(calc(${num(zoom)} * var(--k)))`;
};

/** Between outside (0) and a room (1). The canal keeps to the lower edge: a phone would see it end. */
const door = (room: Room, t: number) => {
  const { x, y, zoom } = lens(room, 1);
  const size = `${num(1 - t)} + ${num(t * zoom)} * var(--k)`;
  const left = `${num(1 - t)} * var(--hx) + ${num(t)} * (${x})`;
  const top = `${num(1 - t)} * var(--hy) + ${num(t)} * (${y})`;
  const low = `var(--stage) - (${size}) * ${String(RATIO)} * var(--w)`;
  return `translate(calc(${left}), max(${top}, ${low})) scale(calc(${size}))`;
};

/**
 * The way of the camera for the scroll through the whole house, as keyframes. It stays in a room for
 * the middle half of its step and is half way to the next one where the step ends. In the first room
 * it stays from the start and in the last to the end, for there the frame comes and goes.
 */
export const cameraKeyframes = () => {
  const outside = "translate(var(--hx), var(--hy)) scale(1)";
  const out = LEAVE + ROOMS.length * STEP;
  const end = out + 50;
  const stops: [scroll: number, transform: string][] = [[0, outside]];
  ROOMS.forEach((room, i) => {
    const from = LEAVE + i * STEP;
    if (i === 0) stops.push([from * 0.75, door(room, 0.75)]);
    stops.push(
      [i === 0 ? from : from + STEP / 4, inside(room, 1)],
      [i === ROOMS.length - 1 ? out : from + (STEP * 3) / 4, inside(room, NEAR)],
    );
  });
  stops.push([out + LEAVE, outside], [end, outside]);
  const lines = stops.map(([at, to]) => `${num((100 * at) / end)}% { transform: ${to} }`);
  return `@keyframes house-camera {\n${lines.join("\n")}\n}`;
};
