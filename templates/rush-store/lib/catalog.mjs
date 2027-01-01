// public/ files need the sub-path by hand; <Link> and the router add it themselves
export const base = process.env.TEMPLATE_BASE || "";
export const categories = [
  ["tops", "เสื้อ", 2],
  ["jackets", "เสื้อคลุม", 1],
  ["bottoms", "กางเกง", 4],
  ["skirts", "กระโปรง", 6],
  ["shoes", "รองเท้า", 12],
  ["accessories", "เครื่องประดับและกระเป๋า", 11],
];
const sizes = ["S", "M", "L", "XL"];
const waist = ["26", "28", "30", "32", "34"];
const one = ["ฟรีไซซ์"];
const stock = [
  [
    "track-jacket",
    "Track Jacket",
    "แจ็กเก็ตแทร็กแถบคู่",
    "แดงเชอร์รี",
    "jackets",
    1290,
    1690,
    3,
    "all",
    sizes,
    "แจ็กเก็ตคอตั้ง เนื้อผ้าไนลอนยับนิด ๆ มีซิปยาวและขอบยางยืดที่เอว ใส่ทับเสื้อกล้ามสีขาวแล้วรูดซิปแค่ครึ่งตัว",
  ],
  [
    "jersey-27",
    "Varsity 27 Jersey",
    "เสื้อเจอร์ซีย์โอเวอร์ไซซ์",
    "ดำฟอก",
    "tops",
    690,
    890,
    1,
    "all",
    sizes,
    "เสื้อผ้าตาข่ายทรงหลวม เบอร์ 27 พิมพ์ผิวแตกแบบวินเทจ ไหล่ตก แขนยาวเกือบถึงศอก",
  ],
  [
    "boxy-denim",
    "Boxy Denim Jacket",
    "แจ็กเก็ตยีนส์ทรงบ็อกซี",
    "ฟ้าเฟด",
    "jackets",
    1490,
    1890,
    2,
    "all",
    sizes,
    "ยีนส์ฟอกสีอ่อน ไหล่กว้าง ชายจบที่เอว เหลือที่พอให้ใส่เสื้อยืดซ้อนด้านใน",
  ],
  [
    "wide-denim",
    "Wide Leg Denim",
    "กางเกงยีนส์ขากว้าง",
    "ฟ้าเฟด",
    "bottoms",
    990,
    1290,
    2,
    "all",
    waist,
    "เอวกลาง ขากว้างลงมาถึงปลายขา ฟอกไล่สีที่หน้าขา พับขาโชว์รองเท้าหรือปล่อยกองที่ข้อเท้า",
  ],
  [
    "cloud-hoodie",
    "Cloud Zip Hoodie",
    "ฮู้ดดี้ซิปหน้าทรงหลวม",
    "เทาเมลานจ์",
    "jackets",
    1190,
    0,
    6,
    "all",
    sizes,
    "ฮู้ดดี้ผ้าสเวตเนื้อนุ่ม กระเป๋าหน้าคู่ ข้อมือและชายเสื้อเป็นผ้าริบ",
  ],
  [
    "pleat-mini",
    "Pleated Mini",
    "กระโปรงสั้นอัดพลีต",
    "ดำ",
    "skirts",
    590,
    790,
    5,
    "women",
    waist,
    "กระโปรงทรงเอจับจีบรอบตัว ขอบเอวเรียบ ซิปข้าง ใส่กับเสื้อกล้ามพอดีตัวหรือเจอร์ซีย์ตัวใหญ่",
  ],
  [
    "eagle-tee",
    "Eagle Wash Tee",
    "เสื้อยืดฟอกลายนกอินทรี",
    "ชาร์โคล",
    "tops",
    550,
    750,
    4,
    "all",
    sizes,
    "เสื้อยืดคอตตอนเนื้อหนา ฟอกสีเทาดำ สกรีนนกอินทรีเต็มอก ทรงไหล่ตก",
  ],
  [
    "rib-tank",
    "Rib Crop Tank",
    "เสื้อกล้ามครอปผ้าริบ",
    "ขาว",
    "tops",
    350,
    0,
    5,
    "women",
    sizes,
    "ผ้าริบยืดตามตัว คอกลมกว้าง ชายสั้นเหนือเอวนิดเดียว จับคู่กับยีนส์เอวกลาง",
  ],
  [
    "cargo-pants",
    "Utility Cargo",
    "กางเกงคาร์โก้ขาหลวม",
    "ดำวอช",
    "bottoms",
    1090,
    1390,
    6,
    "all",
    waist,
    "ผ้าทวิลเนื้อแน่น ขาตรงกว้าง กระเป๋าปิดฝาสองข้างบริเวณต้นขา",
  ],
  [
    "washed-cap",
    "Washed Cap",
    "หมวกแก๊ปปีกโค้ง",
    "ดำฟอก",
    "accessories",
    390,
    0,
    4,
    "all",
    one,
    "หมวกแก๊ปหกชิ้น ปีกโค้ง มีสายปรับความกระชับด้านหลัง",
  ],
  [
    "crescent-bag",
    "Crescent Bag",
    "กระเป๋าสะพายไหล่ทรงโค้ง",
    "ดำ",
    "accessories",
    890,
    1090,
    5,
    "women",
    one,
    "กระเป๋าหนังสังเคราะห์ทรงพระจันทร์เสี้ยว ซิปด้านบน หัวเข็มขัดคู่สีเงินที่ด้านหน้า",
  ],
  [
    "mesh-runner",
    "Mesh Runner",
    "สนีกเกอร์เมชเรโทร",
    "เงิน / ขาว",
    "shoes",
    1690,
    2190,
    0,
    "all",
    ["37", "38", "39", "40", "41", "42", "43", "44"],
    "รองเท้าทรงวิ่งดีไซน์เรโทร ตัวผ้าตาข่ายสลับแผ่นสีเงิน พื้นหนา เชือกแบน",
  ],
];
export const items = stock.map(
  (
    [slug, name, thai, color, category, price, was, look, gender, sizes, desc],
    i,
  ) => ({
    id: i + 1,
    slug,
    name,
    thai,
    color,
    category,
    price,
    was,
    look,
    gender,
    sizes,
    desc,
    image: base + "/media/item" + (i + 1) + ".webp",
    href: "/product/" + slug,
  }),
);
export const get = (id) => items.find((x) => x.id === Number(id));
export const money = (n) => "฿" + n.toLocaleString("en-US");
export const clips = [
  ["Jersey Club", [2, 11]],
  ["Double Denim", [3, 4]],
  ["Red Line", [1, 4, 11]],
  ["Off Duty", [7, 10]],
  ["After Class", [8, 6, 11]],
  ["Night Shift", [5, 9]],
].map(([title, ids], i) => ({
  id: i + 1,
  title,
  ids,
  img: base + "/media/look" + (i + 1) + ".webp",
}));
export const drops = [
  [
    "street-mode",
    "Street Mode",
    [1, 2, 8, 4, 11, 12],
    3,
    "สตรีตแวร์ทรงหลวม ดีเทลสปอร์ต แมตช์ได้ทุกวัน",
  ],
  [
    "blue-hour",
    "Blue Hour",
    [3, 4, 8, 12],
    2,
    "ฟ้าเฟดทั้งชุด กับเดนิมทรงกว้างที่ทิ้งตัวพอดี",
  ],
  [
    "off-duty",
    "Off Duty",
    [7, 10, 5, 9],
    4,
    "เสื้อฟอกตัวโปรดกับคาร์โก้สำหรับวันสบาย ๆ",
  ],
].map(([slug, title, ids, clip, copy]) => ({ slug, title, ids, clip, copy }));
export const nav = [
  ["/", "หน้าแรก"],
  ["/shop", "สินค้าทั้งหมด"],
  ["/women", "ผู้หญิง"],
  ["/men", "ผู้ชาย"],
  ["/sale", "Sale"],
  ["/clips", "Clips"],
];
export const pages = {
  "": "หน้าแรก",
  shop: "สินค้าทั้งหมด",
  women: "ผู้หญิง",
  men: "ผู้ชาย",
  sale: "Sale",
  new: "มาใหม่",
  categories: "หมวดสินค้า",
  collections: "คอลเลกชัน",
  clips: "Shop the Look",
  search: "ค้นหา",
  wishlist: "รายการโปรด",
  cart: "ตะกร้า",
  checkout: "ชำระเงิน",
  success: "ยืนยันคำสั่งซื้อ",
  account: "บัญชีของฉัน",
  login: "เข้าสู่ระบบ",
  register: "สมัครสมาชิก",
  orders: "คำสั่งซื้อ",
  order: "รายละเอียดคำสั่งซื้อ",
  tracking: "ติดตามพัสดุ",
  returns: "คืนสินค้า",
  addresses: "ที่อยู่จัดส่ง",
  coupons: "คูปอง",
  help: "ศูนย์ช่วยเหลือ",
  sizes: "ตารางไซซ์",
  shipping: "การจัดส่งและการคืนสินค้า",
  privacy: "ความเป็นส่วนตัว",
  terms: "เงื่อนไข",
  profile: "ข้อมูลส่วนตัว",
  live: "RUSH Live",
  ...Object.fromEntries(
    categories.map(([key, label]) => ["category/" + key, label]),
  ),
  ...Object.fromEntries(items.map((p) => [p.href.slice(1), p.name])),
  ...Object.fromEntries(drops.map((d) => ["collection/" + d.slug, d.title])),
  ...Object.fromEntries(clips.map((c) => ["clips/" + c.id, c.title])),
};
export const promos = [
  { code: "RUSH10", title: "ลด 10% ทุกชิ้น", min: 0 },
  { code: "DROP150", title: "ลด 150 บาท เมื่อครบ 1,500 บาท", min: 1500 },
];
export function totals(lines, code, express = false) {
  const sum = lines.reduce((n, l) => n + get(l.id).price * l.qty, 0);
  const discount =
    code === "RUSH10"
      ? Math.round(sum / 10)
      : code === "DROP150" && sum >= 1500
        ? 150
        : 0;
  const delivery = sum ? (express ? 89 : sum >= 999 ? 0 : 45) : 0;
  return { sum, discount, delivery, total: sum - discount + delivery };
}
export function merged(list, entry) {
  const old = list.find((l) => l.id === entry.id && l.size === entry.size);
  return old
    ? list.map((l) =>
        l === old ? { ...l, qty: Math.min(l.qty + entry.qty, 99) } : l,
      )
    : [...list, entry];
}
export function findItems(list, query = "") {
  const words = query.toLowerCase().trim().split(/\s+/);
  return list.filter((p) => {
    const tags = [
      p.name,
      p.thai,
      p.color,
      p.category,
      categories.find((c) => c[0] === p.category)[1],
      p.desc,
      p.gender === "all" ? "ผู้หญิง ผู้ชาย unisex" : "ผู้หญิง",
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => tags.includes(w));
  });
}
