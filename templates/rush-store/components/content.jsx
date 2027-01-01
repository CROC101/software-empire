"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useStore } from "./store";
import { items, pages, get } from "../lib/catalog.mjs";
import {
  Catalog,
  CategoryList,
  Home,
  CollectionList,
  Detail,
  Grid,
  Title,
} from "./shopping";
import { Feed } from "./clips";
import { Cart, Checkout, Coupons, Demo, Orders, Addresses } from "./checkout";

const answers = {
  help: [
    [
      "ดูว่าใส่ไซซ์ไหนได้อย่างไร",
      "ดูตารางไซซ์แล้วเทียบกับเสื้อผ้าที่ใส่อยู่ วัดรอบอกและรอบเอวโดยไม่ดึงสายวัดให้ตึง",
    ],
    [
      "ใช้โค้ดส่วนลดตรงไหน",
      "รับโค้ดที่หน้าคูปอง หรือกรอกในตะกร้า ใช้ได้หนึ่งโค้ดต่อคำสั่งซื้อ",
    ],
    [
      "ซื้อจากคลิปได้อย่างไร",
      "แตะรูปสินค้าด้านล่างของคลิปเพื่อเลือกไซซ์ จากนั้นซื้อเลยหรือเพิ่มไว้ในตะกร้า",
    ],
    [
      "ยกเลิกคำสั่งซื้อได้ไหม",
      "เปิดคำสั่งซื้อที่กำลังเตรียมจัดส่ง แล้วเลือกยกเลิกคำสั่งซื้อ",
    ],
  ],
  shipping: [
    [
      "จัดส่งแบบมาตรฐาน",
      "ใช้เวลา 2–4 วัน ค่าจัดส่ง 45 บาท ส่งฟรีเมื่อยอดสินค้าก่อนใช้คูปองครบ 999 บาท",
    ],
    ["จัดส่งด่วน", "ใช้เวลา 1–2 วัน ค่าจัดส่ง 89 บาท"],
    [
      "การคืนสินค้า",
      "คืนสินค้าทั้งคำสั่งซื้อได้ภายใน 7 วันหลังได้รับสินค้า เปิดรายละเอียดคำสั่งซื้อที่ส่งสำเร็จ แล้วเลือกคืนสินค้าและระบุเหตุผล",
    ],
  ],
  privacy: [
    [
      "ข้อมูลที่บันทึก",
      "พรีวิวนี้เก็บชื่อที่แสดง ที่อยู่ตัวอย่าง รายการโปรด คำค้น ตะกร้าและประวัติการสั่งซื้อจำลองในเบราว์เซอร์ที่ใช้อยู่เท่านั้น",
    ],
    [
      "การล้างข้อมูล",
      "ล้างข้อมูลเว็บไซต์ในเบราว์เซอร์เพื่อลบข้อมูลทดลองทั้งหมด ห้ามกรอกข้อมูลส่วนตัวจริง",
    ],
  ],
  terms: [
    [
      "ขอบเขตของร้านตัวอย่าง",
      "สินค้า ภาพ ราคา โปรโมชัน และระยะเวลาจัดส่งใช้สำหรับทดลองหน้าร้าน ไม่มีการขายสินค้าหรือเรียกเก็บเงินจริง",
    ],
    [
      "บัญชีตัวอย่าง",
      "การเข้าสู่ระบบใช้ชื่อเล่นเพื่อสาธิตในเครื่อง ไม่มีการยืนยันตัวตน และไม่มีการซิงก์ข้ามอุปกรณ์",
    ],
  ],
};
function Guide({ page }) {
  if (page === "sizes")
    return (
      <>
        <p>ขนาดร่างกายโดยประมาณสำหรับสินค้าตัวอย่าง</p>
        <table>
          <thead>
            <tr>
              <th>เสื้อ</th>
              <th>รอบอก (นิ้ว)</th>
              <th>ความยาวเสื้อปกติ (นิ้ว)</th>
            </tr>
          </thead>
          <tbody>
            {["S", "M", "L", "XL"].map((s, i) => (
              <tr key={s}>
                <td>{s}</td>
                <td>
                  {32 + i * 4}–{35 + i * 4}
                </td>
                <td>{25 + i}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>กางเกงและกระโปรงใช้รอบเอวเป็นนิ้ว รองเท้าใช้ไซซ์ EU</p>
        <Link className="more" href="/shop">
          ดูสินค้าทั้งหมด
        </Link>
      </>
    );
  return (
    <div className="guide">
      {answers[page].map(([q, a], i) => (
        <details key={q} open={i === 0}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <Link className="row" href="/orders">
        ดูคำสั่งซื้อ
        <ChevronRight />
      </Link>
      <Link className="row" href="/sizes">
        เทียบขนาด
        <ChevronRight />
      </Link>
    </div>
  );
}
function Account({ page }) {
  const { user, patch, seen, toast } = useStore(),
    router = useRouter();
  if (page === "account")
    return (
      <>
        <div className="account">
          <div>
            <h2>{user || "ผู้เยี่ยมชม"}</h2>
            {user ? (
              <button
                className="more"
                onClick={() => {
                  patch({ user: "" });
                  toast("ออกจากบัญชีทดลองแล้ว");
                }}
              >
                ออกจากระบบ
              </button>
            ) : (
              <Link className="btn" href="/login">
                เข้าสู่ระบบ
              </Link>
            )}
          </div>
          <div>
            {[
              "profile",
              "orders",
              "addresses",
              "coupons",
              "wishlist",
              "help",
            ].map((key) => (
              <Link key={key} href={"/" + key} className="row">
                {pages[key]}
                <ChevronRight size={18} />
              </Link>
            ))}
          </div>
        </div>
        {seen.length > 0 && (
          <section className="block">
            <Title>ดูล่าสุด</Title>
            <Grid list={seen.map(get).filter(Boolean)} />
          </section>
        )}
      </>
    );
  return (
    <form
      className="smallform"
      onSubmit={(e) => {
        e.preventDefault();
        patch({
          user: e.currentTarget.elements.nick.value.trim() || "นักช้อป",
        });
        router.push("/account");
      }}
    >
      <Demo />
      <label>
        ชื่อเล่นสำหรับบัญชีทดลอง
        <input
          name="nick"
          autoComplete="off"
          maxLength="36"
          placeholder="ใส่ชื่อเล่น"
          required
          defaultValue={user}
        />
      </label>
      <button className="btn">
        {page === "profile" ? "บันทึกชื่อเล่น" : pages[page] + "แบบทดลอง"}
      </button>
      {page !== "profile" && (
        <Link className="more" href={page === "login" ? "/register" : "/login"}>
          {page === "login" ? "สมัครบัญชีทดลอง" : "เข้าสู่ระบบ"}
        </Link>
      )}
    </form>
  );
}
function Search() {
  const params = useSearchParams();
  return <Catalog key={params.toString()} page="search" />;
}
function Screen({ page }) {
  const { ready } = useStore();
  const [type, slug] = page.split("/");
  if (!page) return <Home />;
  if (type === "clips" || type === "live")
    return <Feed key={page} start={+slug - 1 || 0} live={type === "live"} />;
  if (type === "product") {
    const p = items.find((x) => x.slug === slug);
    return <Detail key={slug} p={p} />;
  }
  if (type === "search")
    return (
      <Suspense fallback={<p>กำลังค้นหา…</p>}>
        <Search />
      </Suspense>
    );
  if (
    [
      "category",
      "collection",
      "shop",
      "new",
      "women",
      "men",
      "sale",
      "wishlist",
    ].includes(type)
  )
    return <Catalog page={page} key={page} />;
  let body;
  if (page === "categories") body = <CategoryList />;
  else if (page === "collections") body = <CollectionList />;
  else if (answers[page] || page === "sizes") body = <Guide page={page} />;
  else if (!ready) body = <p>กำลังเปิดข้อมูลในเครื่อง…</p>;
  else if (page === "cart") body = <Cart />;
  else if (page === "checkout") body = <Checkout />;
  else if (page === "coupons") body = <Coupons />;
  else if (page === "addresses") body = <Addresses />;
  else if (["account", "profile", "login", "register"].includes(page))
    body = <Account page={page} />;
  else body = <Orders page={page} key={page} />;
  return (
    <div className="wrap page">
      <h1>{pages[page]}</h1>
      {body}
    </div>
  );
}
export default function Content({ page }) {
  return (
    <main id="main">
      <Screen page={page} />
    </main>
  );
}
