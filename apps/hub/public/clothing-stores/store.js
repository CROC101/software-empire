// What the visitor picks stays in this browser. Nothing is sent anywhere.
import { COUPONS, DYES, PRINTS, SIZES, product } from "./data.js";
import { calm } from "./view.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const baht = (n) => "฿" + n.toLocaleString("en-US");
export const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

const read = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem("tadsod." + k));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const good = (l) =>
  l &&
  product(l.id) &&
  Object.hasOwn(DYES, l.dye) &&
  Object.hasOwn(PRINTS, l.print) &&
  typeof l.words === "string" &&
  l.words.length <= 18 &&
  (product(l.id).one ? l.size === "" : SIZES.includes(l.size)) &&
  Number.isInteger(l.n) &&
  l.n > 0 &&
  l.n < 100;
// codes[0] is the coupon in use
export const my = {
  bag: read("bag").filter(good),
  likes: read("likes").filter((id) => product(id)),
  codes: read("codes").filter((c) => COUPONS.some((x) => x.code === c)),
};

export function keep() {
  try {
    for (const k in my) localStorage.setItem("tadsod." + k, JSON.stringify(my[k]));
  } catch {
    /* private window: the bag lives until the tab closes */
  }
  for (const b of $$("[data-n]"))
    b.textContent =
      (b.dataset.n === "bag" ? my.bag.reduce((s, l) => s + l.n, 0) : my.likes.length) || "";
  dispatchEvent(new Event("mine"));
}

let bye;
export function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("on");
  clearTimeout(bye);
  bye = setTimeout(() => t.classList.remove("on"), 2600);
}

export function like(id) {
  my.likes = my.likes.includes(id) ? my.likes.filter((x) => x !== id) : [id, ...my.likes];
  keep();
}

const same = (a, b) => ["id", "dye", "print", "words", "size"].every((k) => a[k] === b[k]);
export function add(line, from) {
  const old = my.bag.find((l) => same(l, line));
  if (old) old.n = Math.min(99, old.n + line.n);
  else my.bag.unshift(line);
  keep();
  toast(`หยิบ${product(line.id).name}ใส่ถุงแล้ว`);
  fly(from);
}
export const quick = (p, look, from) =>
  add({ id: p.id, ...look, size: p.one ? "" : "M", n: 1 }, from);

// The picture of the garment itself drops into the bag.
function fly(from) {
  const to = $$('[data-act="bag"]').find((b) => b.offsetParent),
    a = from.getBoundingClientRect();
  if (calm.matches || !to || !a.width) return;
  const b = to.getBoundingClientRect(),
    s = Math.min(a.width, a.height, 340),
    k = Math.min(from.width, from.height),
    c = document.createElement("canvas");
  c.width = c.height = 340;
  c.className = "fly";
  c.getContext("2d").drawImage(
    from,
    (from.width - k) / 2,
    (from.height - k) / 2,
    k,
    k,
    0,
    0,
    340,
    340,
  );
  const cx = a.left + a.width / 2,
    cy = a.top + a.height / 2,
    x = b.left + b.width / 2 - cx,
    y = b.top + b.height / 2 - cy;
  c.style.cssText = `width:${s}px;height:${s}px;left:${cx - s / 2}px;top:${cy - s / 2}px`;
  document.body.append(c);
  c.animate(
    [
      { transform: "none" },
      {
        transform: `translate(${x * 0.45}px,${y * 0.45 - 80}px) scale(.55) rotate(-16deg)`,
        offset: 0.5,
      },
      { transform: `translate(${x}px,${y}px) scale(.07) rotate(10deg)`, opacity: 0.5 },
    ],
    { duration: 760, easing: "cubic-bezier(.5,0,.25,1)" },
  ).onfinish = () => {
    c.remove();
    to.animate([{ transform: "none" }, { transform: "scale(1.2)" }, { transform: "none" }], 280);
  };
}
