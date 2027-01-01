// Names, prices and cloths are samples for the demo. Measurements come from the real pattern pieces.
export const DYES = {
  raw: ["ขาวดิบ", "#efe8d8"],
  ink: ["ดำหมึก", "#1d1c1b"],
  red: ["แดงชาด", "#b3261e"],
  indigo: ["ครามหม้อ", "#24406b"],
  turmeric: ["เหลืองขมิ้น", "#e0a21a"],
  pandan: ["เขียวใบเตย", "#4f7d4a"],
  lotus: ["ชมพูกลีบบัว", "#d98a94"],
  bark: ["น้ำตาลเปลือกไม้", "#6b4a34"],
};
export const PRINTS = {
  none: "ไม่มีลาย",
  tape: "สายวัด",
  check: "ขาวม้า",
  stripe: "ทางขวาง",
  chalk: "เส้นชอล์ก",
  words: "คำของคุณ",
};
export const KINDS = { all: "ทั้งหมด", top: "เสื้อ", one: "เดรส", bottom: "กางเกง กระโปรง" };
export const SIZES = ["S", "M", "L", "XL"];
export const WORDS_PRICE = 90,
  SHIPPING = 45,
  FREE_FROM = 1500;
const hem = (d) => ["hem", d],
  rib = (d) => ["rib", d],
  bind = (d) => ["bind", d];
export const PRODUCTS = [
  {
    id: "hoodie",
    name: "ฮู้ดดี้ตัดสด",
    price: 1390,
    kind: "top",
    dye: "red",
    print: "none",
    cloth: "ฟลีซหนา",
    trim: { cuff: rib(62), hem: rib(62), face: hem(26) },
    look: { grain: "fleece", bump: 0.0007, sheen: 0.3, scale: 20 },
    line: "ฮู้ดลึก กระเป๋าหน้า จั๊มปลายแขนกับชาย",
  },
  {
    id: "tee",
    name: "เสื้อยืดทรงกล่อง",
    price: 590,
    kind: "top",
    dye: "raw",
    print: "tape",
    cloth: "คอตตอนยืด",
    trim: { neck: rib(22), cuff: hem(22), hem: hem(22) },
    look: { grain: "jersey", bump: 0.00035 },
    line: "ทรงกล่อง ไหล่ตก ลายสายวัดพาดตัว",
  },
  {
    id: "sweat",
    name: "สเวตเชิ้ตคอกลม",
    price: 990,
    kind: "top",
    dye: "bark",
    print: "none",
    cloth: "ฟลีซหนา",
    trim: { neck: rib(26), cuff: rib(62), hem: rib(62) },
    look: { grain: "fleece", bump: 0.0007, sheen: 0.3, scale: 20 },
    line: "คอกลม จั๊มปลายแขนกับชาย",
  },
  {
    id: "crop",
    name: "เสื้อครอปทรงกล่อง",
    price: 490,
    kind: "top",
    dye: "indigo",
    print: "stripe",
    cloth: "คอตตอนยืด",
    trim: { neck: rib(22), cuff: hem(22), hem: hem(22) },
    look: { grain: "jersey", bump: 0.00035 },
    line: "ตัวสั้น ทรงกล่อง แขนกว้าง",
  },
  {
    id: "dress",
    name: "เดรสทรงเอ",
    price: 1290,
    kind: "one",
    dye: "lotus",
    print: "none",
    cloth: "ซาตินทิ้งตัว",
    trim: { neck: bind(11), arm: bind(11), hem: hem(12) },
    look: { grain: "plain", bump: 0.00012, sheen: 0.7, scale: 60 },
    line: "เข้าเอว บานปลาย ผ้าลื่นทิ้งตัว",
  },
  {
    id: "pants",
    name: "ยีนส์ขากว้าง",
    price: 1190,
    kind: "bottom",
    dye: "indigo",
    print: "none",
    cloth: "เดนิมหนา",
    weave: "denim",
    thread: "#e2a04a",
    trim: { waist: ["band", 42], hem: hem(26), out: hem(9) },
    look: { grain: "twill", bump: 0.0005, scale: 30 },
    line: "ขาตรงกว้าง ด้ายเดินคู่สีส้ม",
  },
  {
    id: "long",
    name: "เสื้อแขนยาวขาวม้า",
    price: 790,
    kind: "top",
    dye: "turmeric",
    print: "check",
    cloth: "คอตตอนทอ",
    trim: { neck: rib(22), cuff: rib(46), hem: hem(22) },
    look: { grain: "plain", bump: 0.0004, scale: 40 },
    line: "ลายผ้าขาวม้าบนเสื้อแขนยาว",
  },
  {
    id: "skirt",
    name: "กระโปรงวงกลม",
    price: 990,
    kind: "bottom",
    wide: true,
    dye: "ink",
    print: "chalk",
    cloth: "เครปทิ้งตัว",
    trim: { waist: ["band", 30], hem: hem(9) },
    look: { grain: "plain", bump: 0.0002, sheen: 0.3, scale: 50 },
    line: "ตัดจากวงกลมเต็มวง ชายบานรอบตัว",
  },
  {
    id: "tank",
    name: "เสื้อกล้ามผ้าดิบ",
    price: 390,
    kind: "top",
    dye: "raw",
    print: "none",
    cloth: "ผ้าดิบ",
    weave: "raw",
    trim: { neck: bind(14), arm: bind(14), hem: hem(18) },
    look: { grain: "plain", bump: 0.0006, scale: 34 },
    line: "ผ้าดิบไม่ฟอก เห็นปุ่มฝ้าย",
  },
  {
    id: "shorts",
    name: "ขาสั้นเอวยืด",
    price: 690,
    kind: "bottom",
    dye: "pandan",
    print: "stripe",
    cloth: "คอตตอนทอ",
    trim: { waist: ["gather", 40], hem: hem(24) },
    look: { grain: "plain", bump: 0.0004, scale: 40 },
    line: "เอวยืด ลายทางขวาง ใส่สบาย",
  },
];
export const product = (id) => PRODUCTS.find((p) => p.id === id);
export const COUPONS = [
  {
    code: "ตัดแรก",
    big: "10%",
    text: "ลดสูงสุด ฿150 เมื่อครบ ฿500",
    min: 500,
    off: (s) => Math.min(150, Math.round(s * 0.1)),
  },
  { code: "สามตัว", big: "฿200", text: "ลดทันทีเมื่อหยิบครบ 3 ชิ้น", pieces: 3, off: () => 200 },
  { code: "ส่งฟรี", big: "ส่งฟรี", text: "ทุกยอด ทั่วประเทศ", ship: true },
];
export const unit = (l) => product(l.id).price + (l.print === "words" ? WORDS_PRICE : 0);
export function total(bag, code) {
  const sub = bag.reduce((s, l) => s + unit(l) * l.n, 0),
    pieces = bag.reduce((s, l) => s + l.n, 0),
    c = COUPONS.find((x) => x.code === code);
  const valid = Boolean(c && pieces && sub >= (c.min ?? 0) && pieces >= (c.pieces ?? 0)),
    off = valid ? Math.min(sub, c.off?.(sub) ?? 0) : 0;
  const ship = !pieces || sub - off >= FREE_FROM || (valid && c.ship) ? 0 : SHIPPING;
  return { sub, pieces, off, ship, valid, sum: sub - off + ship };
}
// Centimetres of one size, read from the pattern pieces; M is the sewn one.
export function measure(m, p, size = "M") {
  const F = m.panels.find((x) => x.id === "F") ?? m.panels[0],
    seg = (n) => F.segs.find((s) => s[0] === n)?.[1],
    step = Math.max(0, SIZES.indexOf(size)) - 1,
    cm = (v) => Math.round(v * 100);
  const pts = F.segs.flatMap((s) => s[1]),
    ext = (k) => Math.max(...pts.map((q) => q[k])) - Math.min(...pts.map((q) => q[k]));
  if (p.one)
    return [
      ["กว้าง", cm(Math.min(ext(0), ext(1)))],
      ["ยาว", cm(Math.max(ext(0), ext(1)))],
    ];
  const span = (a, b, pick) => Math.abs(pick(a) - pick(b)),
    top = (s) => s.reduce((a, q) => (q[1] > a[1] ? q : a))[0];
  if (p.kind === "bottom") {
    const w = seg("waist"),
      l = w.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - w[i][0], q[1] - w[i][1]), 0);
    return [
      ["รอบเอว", cm(l * 2) + step * 5],
      ["ยาว", cm(ext(1)) + step * 2],
    ];
  }
  return [
    ["รอบอก", cm(span(seg("sideR"), seg("sideL"), top) * 2) + step * 6],
    ["ยาว", cm(ext(1)) + step * 2],
  ];
}
