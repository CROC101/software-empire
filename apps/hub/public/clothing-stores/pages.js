// Product page, feed, bag, checkout, and the tailor's table after an order.
import {
  COUPONS,
  DYES,
  FREE_FROM,
  PRINTS,
  PRODUCTS,
  SIZES,
  WORDS_PRICE,
  measure,
  product,
  total,
  unit,
} from "./data.js";
import { base, calm, card, standard, table, thumb, viewer } from "./view.js";
import { $, $$, add, baht, esc, icon, keep, like, my, quick } from "./store.js";

const look = ({ dye, print, words }) => ({ dye, print, words });
const heart = (p) =>
  `<button type="button" class="heart" data-heart="${p.id}" aria-label="ถูกใจ ${p.name}" aria-pressed="${my.likes.includes(p.id)}">${icon("heart")}</button>`;
const dyes = (on) =>
  Object.entries(DYES)
    .map(
      ([k, [name, hex]]) =>
        `<button type="button" data-dye="${k}" style="--c:${hex}" aria-label="สี${name}" aria-pressed="${k === on}"></button>`,
    )
    .join("");
const count = (n, at, name, i = "") =>
  `<div class="count"><button type="button" data-k="less${i}" ${at} data-step="-1" aria-label="ลดจำนวน ${name}">−</button><output>${n}</output><button type="button" data-k="more${i}" ${at} data-step="1" aria-label="เพิ่มจำนวน ${name}">+</button></div>`;
const press = (list, key, on) => {
  for (const b of list) b.setAttribute("aria-pressed", b.dataset[key] === on);
};

// ---- one garment
let view, now, later;
const options = $("#options");
const line = () => ({ id: now.p.id, ...now.look, size: now.size, n: now.n });

export function openProduct(p, dye) {
  view ??= viewer($("#viewer"));
  now = {
    p,
    look: { ...standard(p), dye: Object.hasOwn(DYES, dye ?? "") ? dye : p.dye },
    size: p.one ? "" : "M",
    n: 1,
  };
  $("#tape").value = 0;
  view.apart(0);
  options.innerHTML = `<a class="back" href="#/">${icon("prev")}กลับไปที่ราว</a>
<div class="title"><h1>${p.name}</h1>${heart(p)}</div><p class="said">${p.line} เนื้อผ้า${p.cloth}</p><p class="cost" aria-live="polite"></p>
<fieldset><legend>ย้อมสี <b></b></legend><div class="dyes">${dyes(now.look.dye)}</div></fieldset>
<fieldset><legend>ลาย <b></b></legend><div class="prints">${Object.entries(PRINTS)
    .map(([k, n]) => `<button type="button" data-print="${k}">${n}</button>`)
    .join("")}</div>
<label class="words" hidden>พิมพ์คำที่จะสกรีน เพิ่ม ${baht(WORDS_PRICE)}<input id="words" maxlength="18" value="ตัดสด" autocomplete="off"></label></fieldset>
<fieldset><legend>${p.one ? "ขนาด" : "ไซซ์"} <b>${p.one ? "ขนาดเดียว" : ""}</b></legend><div class="sizes"></div></fieldset>
<div class="buy"><div class="amount"></div><button type="button" class="cta" data-do="add">หยิบใส่ถุง</button><button type="button" class="cta dark" data-do="buy">ซื้อเลย</button></div>`;
  base(p).then(({ m }) => {
    if (now.p !== p) return;
    const cm = (s) =>
      measure(m, p, s)
        .map(([k, v]) => `<span>${k} ${v}</span>`)
        .join("");
    $(".sizes", options).innerHTML = p.one
      ? `<p>${cm()}<span>เซนติเมตร</span></p>`
      : SIZES.map(
          (s) => `<button type="button" data-size="${s}"><b>${s}</b>${cm(s)}</button>`,
        ).join("");
    mark();
  });
  mark();
  view.show(p, now.look, true);
}

function mark() {
  const { p, look: l, size, n } = now,
    name = $$("legend b", options);
  press($$("[data-dye]", options), "dye", l.dye);
  press($$("[data-print]", options), "print", l.print);
  press($$("[data-size]", options), "size", size);
  name[0].textContent = DYES[l.dye][0];
  name[1].textContent = PRINTS[l.print];
  if (!p.one) name[2].textContent = size + " หน่วยเป็นเซนติเมตร";
  $(".words", options).hidden = l.print !== "words";
  $(".cost", options).textContent = baht(unit(line()) * n);
  const amount = $("output", options);
  if (amount) amount.textContent = n;
  else $(".amount", options).innerHTML = count(n, "", p.name);
}

const wear = (part) => {
  now.look = { ...now.look, ...part };
  mark();
  view.show(now.p, now.look, false);
};
options.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.dye) wear({ dye: d.dye });
  else if (d.print) {
    wear({ print: d.print, words: d.print === "words" ? $("#words").value.trim() || "ตัดสด" : "" });
    if (d.print === "words") $("#words").focus();
  } else if (d.size) {
    now.size = d.size;
    mark();
  } else if (d.step) {
    now.n = Math.min(99, Math.max(1, now.n + Number(d.step)));
    mark();
  } else if (d.do) {
    add(line(), $("#viewer"));
    if (d.do === "buy") location.hash = "#/checkout";
  }
});
options.addEventListener("input", (e) => {
  if (e.target.id !== "words") return;
  clearTimeout(later);
  later = setTimeout(() => wear({ words: e.target.value.trim() || "ตัดสด" }), 150);
});
$("#tape").addEventListener("input", (e) => view.apart(e.target.value / 100));

// ---- the feed
const reel = $("#reel");
export function openFeed() {
  if (reel.children.length) return;
  reel.tabIndex = 0;
  reel.innerHTML = PRODUCTS.map(
    (
      p,
    ) => `<section class="slide" data-id="${p.id}" style="--c:${DYES[p.dye][1]}"><canvas role="img" aria-label="${p.name} หมุนได้รอบตัว"></canvas>
<div class="told"><h2><a href="#/p/${p.id}">${p.name}</a></h2><p>${p.line}</p><b class="price">${baht(p.price)}</b><div class="dots">${dyes(p.dye)}</div></div>
<div class="side">${heart(p)}<button type="button" data-quick aria-label="หยิบ${p.name}ใส่ถุง">${icon("bag")}</button><a href="#/p/${p.id}" aria-label="เลือกลายกับไซซ์ ${p.name}">${icon("find")}</a></div></section>`,
  ).join("");
  const at = new Map(
    $$(".slide", reel).map((s) => {
      const p = product(s.dataset.id),
        cv = $("canvas", s);
      return [s, { p, cv, worn: standard(p), show: card(cv, p, s) }];
    }),
  );
  const seen = new IntersectionObserver(
    (list) => {
      for (const e of list) at.get(e.target).show.turn(e.isIntersecting);
    },
    { root: reel, threshold: 0.6 },
  );
  for (const s of at.keys()) seen.observe(s);
  reel.addEventListener("click", (e) => {
    const b = e.target.closest("button"),
      s = at.get(e.target.closest(".slide"));
    if (!b || !s) return;
    if (b.dataset.dye) {
      s.worn = { ...s.worn, dye: b.dataset.dye };
      press($$("[data-dye]", b.parentNode), "dye", b.dataset.dye);
      b.closest(".slide").style.setProperty("--c", DYES[b.dataset.dye][1]);
      s.show.wear(s.worn);
    } else if ("quick" in b.dataset) quick(s.p, s.worn, s.cv);
  });
}

// ---- the bag
const bag = $("#bag");
const about = (l) =>
  [
    DYES[l.dye][0],
    l.print === "words" ? `สกรีน “${esc(l.words)}”` : l.print !== "none" && "ลาย" + PRINTS[l.print],
    l.size && "ไซซ์ " + l.size,
  ]
    .filter(Boolean)
    .join(", ");
const pic = (l) => `<canvas class="pic" role="img" aria-label="${product(l.id).name}"></canvas>`;
const draw = (box, lines) =>
  $$(".pic", box).forEach((cv, i) => thumb(cv, product(lines[i].id), look(lines[i])));
const sums = (t, code) =>
  `<dl class="sums"><dt>เสื้อผ้า ${t.pieces} ชิ้น</dt><dd>${baht(t.sub)}</dd>${t.off ? `<dt>คูปอง ${esc(code)}</dt><dd>−${baht(t.off)}</dd>` : ""}<dt>ค่าส่ง</dt><dd>${t.ship ? baht(t.ship) : "ฟรี"}</dd><dt class="all">รวม</dt><dd class="all">${baht(t.sum)}</dd></dl>`;
const coupon = (t) => {
  const c = COUPONS.find((x) => x.code === my.codes[0]);
  return !c
    ? `<a class="hint" href="#/">มีคูปองให้ฉีกที่หน้าแรก</a>`
    : `<p class="hint">คูปอง ${c.code}: ${t.valid ? "ใช้อยู่" : "ยังใช้ไม่ได้ " + c.text}</p>`;
};

function drawBag() {
  const t = total(my.bag, my.codes[0]),
    short = FREE_FROM - t.sub + t.off,
    k = document.activeElement?.dataset?.k;
  bag.innerHTML =
    `<div class="head"><h2 id="h-bag">ถุงของคุณ</h2><button type="button" class="icon" data-k="close" data-close aria-label="ปิดถุง">${icon("close")}</button></div>` +
    (t.pieces
      ? `
<div class="free"><p>${t.ship ? `อีก ${baht(short)} ส่งฟรี` : "ได้ส่งฟรีแล้ว"}</p><i style="--p:${t.ship ? Math.max(0.03, 1 - short / FREE_FROM) : 1}"></i></div>
<ul>${my.bag
          .map((l, i) => {
            const p = product(l.id);
            return `<li>${pic(l)}<div><a href="#/p/${p.id}/${l.dye}">${p.name}</a><p>${about(l)}</p>${count(l.n, `data-line="${i}"`, p.name, i)}</div><div class="end"><b>${baht(unit(l) * l.n)}</b><button type="button" data-line="${i}" data-step="0">เอาออก</button></div></li>`;
          })
          .join("")}</ul>
<div class="foot">${coupon(t)}${sums(t, my.codes[0])}<a class="cta" href="#/checkout" data-k="pay">ไปจ่ายเงิน</a></div>`
      : `<div class="empty"><p>ถุงยังว่าง หยิบสักตัวจากราวก่อน</p><button type="button" class="cta" data-close>กลับไปเลือก</button></div>`);
  draw(bag, my.bag);
  if (k) ($(`[data-k="${k}"]`, bag) ?? $("[data-close]", bag)).focus();
}
export function openBag() {
  drawBag();
  if (!bag.open) bag.showModal();
}
bag.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (e.target === bag || b?.hasAttribute("data-close")) return bag.close();
  if (!b?.dataset.step) return;
  const i = Number(b.dataset.line),
    l = my.bag[i],
    step = Number(b.dataset.step);
  l.n = step ? Math.min(99, l.n + step) : 0;
  if (l.n < 1) my.bag.splice(i, 1);
  keep();
});

// ---- paying: a rehearsal, no money and no address leaves the page
const desk = $("#checkout");
let order;
const field = (label, name, extra) =>
  `<label>${label}<input name="${name}" required ${extra}></label>`;
const sample = `<svg class="qr" viewBox="0 0 21 21" role="img" aria-label="รูปตัวอย่าง สแกนไม่ได้"><path d="${Array.from({ length: 441 }, (_, i) => ((i * 7919 + ((i / 21) | 0) * 104729) % 17 < 8 ? `M${i % 21} ${(i / 21) | 0}h1v1h-1z` : "")).join("")}"/><rect x="1" y="7.6" width="19" height="5.8"/><text x="10.5" y="11.7" text-anchor="middle">ตัวอย่าง</text></svg>`;

export function openCheckout() {
  if (!my.bag.length) {
    desk.innerHTML = `<div class="nothing"><h1>ถุงยังว่าง</h1><p>หยิบสักตัวก่อน แล้วค่อยกลับมาจ่ายเงิน</p><a class="cta" href="#/">ไปที่ราว</a></div>`;
    return;
  }
  desk.innerHTML = `<form><div class="fill"><h1>จ่ายเงิน</h1><p class="note">หน้านี้เป็นตัวอย่าง ที่อยู่ที่กรอกไม่ถูกส่งหรือเก็บไว้ที่ไหน และไม่มีการตัดเงินจริง</p>
<fieldset><legend>ส่งไปที่</legend>${field("ชื่อผู้รับ", "name", 'autocomplete="name" maxlength="80"')}${field("เบอร์โทร", "tel", 'inputmode="tel" autocomplete="tel" pattern="0[0-9]{8,9}" title="ตัวเลข 9 ถึง 10 หลัก ขึ้นต้นด้วย 0"')}<label>ที่อยู่<textarea name="address" required rows="3" maxlength="300" autocomplete="street-address"></textarea></label></fieldset>
<fieldset><legend>คูปอง</legend><div class="pickone" id="codes"></div></fieldset>
<fieldset><legend>วิธีจ่าย</legend><div class="pickone"><label><input type="radio" name="pay" value="พร้อมเพย์" checked><span><b>พร้อมเพย์</b>สแกนจากแอปธนาคาร</span></label><label><input type="radio" name="pay" value="เก็บเงินปลายทาง"><span><b>เก็บเงินปลายทาง</b>จ่ายตอนรับของ</span></label></div><div class="scan">${sample}<p>ร้านจริงจะขึ้นคิวอาร์พร้อมยอดตรงนี้</p></div></fieldset></div>
<aside><h2>ออเดอร์นี้</h2><ul>${my.bag.map((l) => `<li>${pic(l)}<div><b>${product(l.id).name}</b><p>${about(l)}</p></div><span>× ${l.n}</span></li>`).join("")}</ul><div id="sum"></div><button class="cta">ยืนยันออเดอร์ตัวอย่าง</button></aside></form>`;
  draw(desk, my.bag);
  drawSum();
}
function drawSum() {
  if (!$("#sum")) return;
  const code = my.codes[0];
  $("#sum").innerHTML = sums(total(my.bag, code), code);
  $("#codes").innerHTML = COUPONS.map((c) => {
    const ok = total(my.bag, c.code).valid;
    return `<label><input type="radio" name="code" value="${c.code}" ${ok ? "" : "disabled"} ${ok && c.code === code ? "checked" : ""}><span><b>${c.big}</b>${c.text}</span></label>`;
  }).join("");
}
desk.addEventListener("change", (e) => {
  if (e.target.name === "pay") $(".scan", desk).hidden = e.target.value !== "พร้อมเพย์";
  if (e.target.name === "code") {
    const c = e.target.value;
    my.codes = [c, ...my.codes.filter((x) => x !== c)];
    keep();
    $(`#codes [value="${c}"]`).focus();
  }
});
desk.addEventListener("submit", (e) => {
  e.preventDefault();
  order = {
    lines: my.bag,
    code: my.codes[0],
    t: total(my.bag, my.codes[0]),
    pay: new FormData(e.target).get("pay"),
  };
  my.bag = [];
  keep();
  location.hash = "#/done";
});

// ---- after paying: the visitor watches their own garment being made
const LONG = 12000;
export function openDone() {
  if (!order) {
    location.hash = "#/";
    return;
  }
  const first = order.lines[0],
    p = product(first.id),
    rest = order.t.pieces - 1,
    box = $("#done");
  box.innerHTML = `<canvas role="img" aria-label="ชิ้นผ้าของ${p.name}ถูกตัดแล้วเย็บเป็นตัว"></canvas><div class="slip"><h1>กำลังตัดตัวของคุณ</h1><p class="said">${p.name} ${about(first)}${rest ? ` กับอีก ${rest} ชิ้น` : ""}</p>
<ol>${["ตัดผ้าตามแพตเทิร์น", "เย็บเข้าตัว", "ตรวจแล้วแพ็กลงถุง", "ส่งถึงบ้าน"].map((s) => `<li>${s}</li>`).join("")}</ol>${sums(order.t, order.code)}<p class="note">ออเดอร์ตัวอย่าง จ่ายแบบ${esc(order.pay)} ไม่มีการตัดเงินและไม่มีของส่งจริง</p><a class="cta" href="#/">ตัดอีกตัว</a></div>`;
  const made = table($("canvas", box), p, look(first)),
    li = $$("li", box),
    start = performance.now(),
    mine = order;
  (function run(t) {
    if (document.body.dataset.page !== "done" || order !== mine || !box.contains(li[0])) return;
    const x = calm.matches ? 1 : Math.min(1, Math.max(0, t - start) / LONG),
      at = x < 0.1 ? 0 : x < 0.84 ? 1 : 2;
    made.at(x);
    li.forEach((s, i) => {
      s.setAttribute("aria-current", i === at ? "step" : "false");
      s.classList.toggle("ok", i < at);
    });
    if (x < 1) requestAnimationFrame(run);
  })(start);
}

addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-heart]");
  if (b) like(b.dataset.heart);
});
addEventListener("mine", () => {
  for (const b of $$("[data-heart]"))
    b.setAttribute("aria-pressed", my.likes.includes(b.dataset.heart));
  if (bag.open) drawBag();
  if (document.body.dataset.page === "checkout") drawSum();
});
