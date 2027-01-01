import { COUPONS, DYES, KINDS, PRINTS, PRODUCTS, product } from "./data.js";
import { card, outline, ring, standard, table } from "./view.js";
import { $, $$, baht, icon, keep, like, my, quick, toast } from "./store.js";
import { openBag, openCheckout, openDone, openFeed, openProduct } from "./pages.js";

// ---- the rack
let front = 0;
$("#front").innerHTML =
  `<b class="name"></b><span class="price"></span><div class="acts"><button class="cta" data-act="front">หยิบใส่ถุง</button><a class="line">ดูตัวนี้</a></div>`;
const rack = ring($("#rack"), PRODUCTS, {
  onFront(i) {
    front = i;
    const p = PRODUCTS[i],
      big = $("#giant");
    big.textContent = p.name;
    big.style.setProperty("--n", [...p.name].length);
    big.classList.remove("in");
    void big.offsetWidth;
    big.classList.add("in");
    $("#front .name").textContent = p.name;
    $("#front .price").textContent = baht(p.price);
    $("#front a").href = "#/p/" + p.id;
  },
  onOpen(i) {
    location.hash = "#/p/" + PRODUCTS[i].id;
  },
});
// The rack turns by itself at first; it is read out only after the visitor touches it.
for (const e of ["pointerdown", "keydown"])
  $(".hero").addEventListener(
    e,
    () => {
      $("#front").ariaLive = "polite";
    },
    { once: true },
  );

// ---- today's cutting round: a real clock, 18:00 on the visitor's own watch
function tick() {
  const now = new Date(),
    end = new Date(now);
  end.setHours(18, 0, 0, 0);
  const late = now >= end;
  if (late) end.setDate(end.getDate() + 1);
  const s = Math.floor((end - now) / 1000);
  $("#round").textContent = late ? "รอบตัดพรุ่งนี้ปิดใน" : "รอบตัดวันนี้ปิดใน";
  $("#clock").textContent = [s / 3600, (s / 60) % 60, s % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
}
tick();
setInterval(tick, 1000);

// ---- coupons tear off along the perforation
$("#coupons").innerHTML = COUPONS.map(
  (c) =>
    `<button class="coupon" data-code="${c.code}"><span class="slip"><b>${c.big}</b><span>${c.text}</span></span><span class="stub"></span></button>`,
).join("");
$("#coupons").addEventListener("click", (e) => {
  const code = e.target.closest("[data-code]")?.dataset.code;
  if (!code) return;
  my.codes = [code, ...my.codes.filter((c) => c !== code)];
  keep();
  toast("เก็บคูปองแล้ว ใช้ให้ตอนจ่ายเงิน");
});

// ---- pattern shelf
$("#shelf").innerHTML = PRODUCTS.map(
  (p) =>
    `<a href="#/p/${p.id}"><canvas width="260" height="200"></canvas><span>${p.name}</span></a>`,
).join("");
$$("#shelf canvas").forEach((c, i) => outline(c, PRODUCTS[i].id, {}));

// ---- the whole shop
const want = { kind: "all", sort: "", text: "" };
$("#chips").innerHTML = Object.entries({ ...KINDS, liked: "ที่ถูกใจ" })
  .map(([k, n]) => `<button class="chip" data-kind="${k}">${n}</button>`)
  .join("");
const cards = PRODUCTS.map((p) => {
  const el = document.createElement("article"),
    look = { ...standard(p) },
    to = `#/p/${p.id}`;
  const dots = [p.dye, ...Object.keys(DYES).filter((d) => d !== p.dye)].slice(0, 5);
  el.className = "card";
  el.innerHTML = `<a class="see" href="${to}" tabindex="-1" aria-hidden="true"><canvas></canvas></a><button class="heart" aria-label="ถูกใจ ${p.name}">${icon("heart")}</button>
    <div class="tag"><h3><a href="${to}">${p.name}</a></h3><b class="price">${baht(p.price)}</b><p>${p.cloth}</p>
    <div class="dots" role="group" aria-label="สีของ${p.name}">${dots.map((d) => `<button data-dye="${d}" aria-label="${DYES[d][0]}" aria-pressed="${d === p.dye}" style="--c:${DYES[d][1]}"></button>`).join("")}</div>
    <button class="quick">หยิบใส่ถุง</button></div>`;
  const cv = $("canvas", el),
    v = card(cv, p, el);
  el.addEventListener("click", (e) => {
    const dye = e.target.closest("[data-dye]")?.dataset.dye;
    if (dye) {
      look.dye = dye;
      v.wear({ ...look });
      for (const b of $$("[data-dye]", el)) b.ariaPressed = b.dataset.dye === dye;
      for (const a of $$("a", el)) a.href = `${to}/${dye}`;
    } else if (e.target.closest(".heart")) like(p.id);
    else if (e.target.closest(".quick")) quick(p, look, cv);
  });
  $("#grid").append(el);
  return { p, el };
});
function list() {
  const text = want.text.trim().toLowerCase();
  let n = 0;
  for (const { p, el } of cards) {
    const on =
      (want.kind === "all" ||
        (want.kind === "liked" ? my.likes.includes(p.id) : p.kind === want.kind)) &&
      [p.name, p.cloth, p.line, KINDS[p.kind], PRINTS[p.print]]
        .join(" ")
        .toLowerCase()
        .includes(text);
    el.hidden = !on;
    n += on;
  }
  $("#none").hidden = n > 0;
  for (const b of $$(".chip")) b.ariaPressed = b.dataset.kind === want.kind;
}
$("#chips").addEventListener("click", (e) => {
  const k = e.target.closest("[data-kind]")?.dataset.kind;
  if (k) {
    want.kind = k;
    list();
  }
});
$("#sort").addEventListener("change", (e) => {
  const way = { low: 1, high: -1 }[e.target.value] ?? 0;
  $("#grid").append(...[...cards].sort((a, b) => way * (a.p.price - b.p.price)).map((c) => c.el));
});
$("#q").addEventListener("input", (e) => {
  want.text = e.target.value;
  list();
});
$("#find").addEventListener("submit", (e) => {
  e.preventDefault();
  toList();
});
function toList() {
  if (document.body.dataset.page !== "home") location.hash = "#/";
  requestAnimationFrame(() => {
    route();
    $("#list").scrollIntoView();
    $("#list").focus({ preventScroll: true });
  });
}

// ---- the scroll sews the garment
const sew = $("#sew"),
  STEPS = [0, 0.1, 0.3, 0.6];
let bench;
$("#sewpick").innerHTML = ["tee", "pants", "dress", "long"]
  .map(
    (id, i) =>
      `<button class="chip" data-sew="${id}" aria-pressed="${!i}">${product(id).name}</button>`,
  )
  .join("");
$("#sewpick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sew]");
  if (!b) return;
  bench?.cut(product(b.dataset.sew));
  for (const x of $$("#sewpick button")) x.ariaPressed = x === b;
});
function scrub() {
  if (!bench || document.body.dataset.page !== "home") return;
  const r = sew.getBoundingClientRect(),
    t = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  bench.at(t);
  $$("#steps li").forEach((li, i) => {
    li.ariaCurrent = t >= STEPS[i] && t < (STEPS[i + 1] ?? 2) ? "step" : null;
  });
}
new IntersectionObserver(
  ([e], o) => {
    if (e.isIntersecting) {
      o.disconnect();
      bench = table($("#table"), product("tee"));
      scrub();
    }
  },
  { rootMargin: "900px" },
).observe(sew);
addEventListener("scroll", scrub, { passive: true });

// ---- buttons that exist in more than one place
const acts = {
  prev: () => rack.go(-1),
  next: () => rack.go(1),
  bag: openBag,
  front: () => quick(PRODUCTS[front], standard(PRODUCTS[front]), $("#rack")),
  likes() {
    want.kind = "liked";
    list();
    toList();
  },
  clear() {
    want.kind = "all";
    want.text = $("#q").value = "";
    list();
  },
};
document.addEventListener("click", (e) => acts[e.target.closest("[data-act]")?.dataset.act]?.());
addEventListener("mine", () => {
  for (const b of $$(".coupon")) {
    const on = my.codes.includes(b.dataset.code);
    b.classList.toggle("torn", on);
    b.lastElementChild.textContent = on ? "เก็บแล้ว" : "ฉีก";
  }
  for (const { p, el } of cards) $(".heart", el).ariaPressed = my.likes.includes(p.id);
  if (want.kind === "liked") list();
});

$("#care").innerHTML =
  `<div class="label"><b class="mark">ตัดสด</b><p>หน้านี้เป็นตัวอย่างร้าน ชื่อร้าน ราคา และเนื้อผ้าเป็นของสมมติ</p><p>ไม่มีการเก็บเงิน และไม่ส่งข้อมูลที่กรอกไปที่ไหน</p><p>เสื้อผ้าทุกตัวตัดแพทเทิร์น เย็บ และทิ้งตัวใน Blender</p></div>`;

// ---- pages
const at = {},
  pages = { p: "product", feed: "feed", checkout: "checkout", done: "done" };
let shown = "";
history.scrollRestoration = "manual";
function route() {
  const [, name, id, dye] = location.hash.split("/"),
    p = product(id);
  let page = pages[name] ?? "home";
  if (page === "product" && !p) page = "home";
  if ($("#bag").open) $("#bag").close();
  if (page === shown && page !== "product") return;
  at[shown] = scrollY;
  shown = document.body.dataset.page = page;
  for (const m of $$("main")) m.hidden = m.id !== page;
  document.title = page === "product" ? `${p.name} | ตัดสด` : "ตัดสด ร้านตัดเสื้อผ้า";
  for (const a of $$(".links a, .tabs a"))
    a.ariaCurrent = a.hash === "#/" + (page === "home" ? "" : page) ? "page" : null;
  ({ product: () => openProduct(p, dye), feed: openFeed, checkout: openCheckout, done: openDone })[
    page
  ]?.();
  scrollTo({ top: page === "home" ? (at.home ?? 0) : 0, behavior: "instant" });
}
addEventListener("hashchange", route);
keep();
list();
route();
