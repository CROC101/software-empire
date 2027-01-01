"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  TicketPercent,
  Trash2,
  ShoppingBag,
  Check,
  CircleCheck,
  Truck,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { useStore } from "./store";
import { Quantity, Empty } from "./shopping";
import { get, money, totals, promos, merged } from "../lib/catalog.mjs";

export function Coupons() {
  const { patch, code, toast } = useStore();
  return (
    <div className="coupons">
      {promos.map((v) => (
        <div key={v.code}>
          <TicketPercent size={28} />
          <h2>{v.code}</h2>
          <p>{v.title}</p>
          <button
            className="btn"
            onClick={() => {
              patch({ code: v.code });
              toast("เลือกคูปองสำหรับคำสั่งซื้อถัดไปแล้ว");
            }}
          >
            {code === v.code ? (
              <>
                <Check />
                เลือกแล้ว
              </>
            ) : (
              "ใช้คูปองนี้"
            )}
          </button>
        </div>
      ))}
    </div>
  );
}
function Bill({ lines, express, code, children, edit }) {
  const { patch } = useStore();
  const [input, set] = useState(code),
    [error, alert] = useState("");
  const { sum, delivery, discount, total } = totals(lines, code, express);
  function apply() {
    const c = promos.find((v) => v.code === input.toUpperCase().trim());
    if (!c || sum < c.min) {
      alert(!c ? "ไม่พบรหัสนี้" : "ยอดซื้อยังไม่ถึง " + money(c.min));
      return;
    }
    patch({ code: c.code });
    alert("");
  }
  return (
    <aside className="bill">
      <h2>สรุปคำสั่งซื้อ</h2>
      {edit && (
        <div className="voucher">
          <input
            placeholder="รหัสส่วนลด"
            value={input}
            aria-label="รหัสส่วนลด"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                apply();
              }
            }}
            onChange={(e) => set(e.target.value)}
          />
          <button type="button" onClick={apply}>
            ใช้โค้ด
          </button>
        </div>
      )}
      {error && (
        <small className="red" role="alert">
          {error}
        </small>
      )}
      {edit && (
        <Link className="more" href="/coupons">
          <TicketPercent size={16} />
          ดูคูปอง
        </Link>
      )}
      <div className="between">
        ยอดสินค้า <span>{money(sum)}</span>
      </div>
      {code && (
        <div className="between red">
          {code}{" "}
          {edit && (
            <button
              type="button"
              className="more"
              onClick={() => {
                patch({ code: "" });
                set("");
                alert("");
              }}
            >
              เอาออก
            </button>
          )}
          <span>{discount ? "−" + money(discount) : "ยอดไม่ถึงขั้นต่ำ"}</span>
        </div>
      )}
      <div className="between">
        ค่าจัดส่ง <span>{delivery ? money(delivery) : "ฟรี"}</span>
      </div>
      <div className="between total">
        รวมทั้งสิ้น <strong>{money(total)}</strong>
      </div>
      {children}
    </aside>
  );
}
function Lines({ lines, editable }) {
  const { patch } = useStore();
  function change(index, qty) {
    patch({
      cart: lines
        .map((l, i) => (index === i ? { ...l, qty } : l))
        .filter((l) => l.qty),
    });
  }
  return (
    <>
      {lines.map((line, i) => {
        const p = get(line.id);
        return (
          <div className="cartline" key={line.id + "-" + line.size}>
            <Link href={p.href}>
              <img src={p.image} alt={p.thai} />
            </Link>
            <div>
              <div className="between">
                <Link href={p.href}>
                  <b>{p.name}</b>
                </Link>
                <b>{money(p.price * line.qty)}</b>
              </div>
              <p>
                {p.color} · {line.size}
                {!editable && " × " + line.qty}
              </p>
              {editable && (
                <div className="between">
                  <Quantity qty={line.qty} change={(n) => change(i, n)} />
                  <button
                    className="icon"
                    aria-label={"ลบ " + p.name}
                    onClick={() => change(i, 0)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
export function Cart() {
  const { cart, code } = useStore();
  const sum = totals(cart, code).sum;
  return !cart.length ? (
    <Empty
      title="ตะกร้ายังว่างอยู่"
      sub="เลือกเสื้อผ้าหรือเปิดคลิปเพื่อลองจัดลุคแรก"
    />
  ) : (
    <div className="twocol">
      <div>
        <div className="notice">
          <Truck size={20} />
          {sum >= 999
            ? "ออเดอร์นี้จัดส่งแบบมาตรฐานฟรี"
            : "เพิ่มอีก " + money(999 - sum) + " เพื่อรับสิทธิ์ส่งฟรี"}
        </div>
        <Lines lines={cart} editable />
        <Link className="row" href="/shop">
          <ShoppingBag size={18} />
          เลือกซื้อเพิ่ม
          <ArrowRight size={16} />
        </Link>
      </div>
      <Bill lines={cart} edit code={code}>
        <Link className="btn" href="/checkout">
          ไปชำระเงิน <ArrowRight size={18} />
        </Link>
      </Bill>
    </div>
  );
}
export function Demo() {
  return (
    <p className="notice">
      โหมดทดลอง ใช้ข้อมูลตัวอย่างเท่านั้น ไม่มีการส่งข้อมูลหรือเรียกเก็บเงินจริง
    </p>
  );
}
function DeliveryFields({ address }) {
  return (
    <div className="fields">
      <label>
        ชื่อผู้รับ
        <input
          required
          name="recipient"
          placeholder="ชื่อนามสมมติ"
          maxLength="70"
          pattern=".*\S.*"
          defaultValue={address?.recipient}
        />
      </label>
      <label>
        เบอร์โทรศัพท์
        <input
          required
          name="phone"
          type="tel"
          inputMode="numeric"
          pattern="[0-9]{9,10}"
          placeholder="เบอร์สมมติ 9–10 หลัก"
          defaultValue={address?.phone}
        />
      </label>
      <label>
        ที่อยู่จัดส่ง
        <textarea
          required
          name="street"
          maxLength="200"
          placeholder="บ้านเลขที่ ถนน เขต จังหวัด"
          defaultValue={address?.street}
        />
      </label>
      <label>
        รหัสไปรษณีย์
        <input
          required
          name="zip"
          inputMode="numeric"
          pattern="[0-9]{5}"
          defaultValue={address?.zip}
          placeholder="รหัส 5 หลัก"
        />
      </label>
    </div>
  );
}
const example = {
  recipient: "ลูกค้าทดลอง",
  phone: "0000000000",
  street: "บ้านตัวอย่าง ถนนสาธิต กรุงเทพฯ",
  zip: "00000",
};
export function Addresses() {
  const { address, patch, toast } = useStore();
  const [sample, fill] = useState(false);
  return (
    <form
      className="smallform"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        patch({ address: Object.fromEntries(new FormData(e.currentTarget)) });
        toast("บันทึกที่อยู่แล้ว");
      }}
    >
      <Demo />
      <button className="more" type="button" onClick={() => fill(!sample)}>
        {sample ? "กลับไปที่อยู่เดิม" : "กรอกที่อยู่ตัวอย่าง"}
      </button>
      <DeliveryFields
        key={sample ? "sample" : address ? "saved" : "new"}
        address={sample ? example : address}
      />
      <button className="btn">บันทึกที่อยู่</button>
      {address && (
        <button
          type="button"
          className="more"
          onClick={() => {
            patch({ address: null });
            fill(false);
            toast("ล้างที่อยู่แล้ว");
          }}
        >
          ล้างที่อยู่ที่บันทึก
        </button>
      )}
    </form>
  );
}
export function Checkout() {
  const { cart, code, direct, address, patch } = useStore(),
    router = useRouter();
  const [instant, set] = useState(null),
    [express, setExpress] = useState(false),
    [sample, fill] = useState(false),
    [busy, wait] = useState(false);
  useEffect(
    () => set(new URLSearchParams(location.search).get("buy") === "now"),
    [],
  );
  const lines = instant ? direct : cart;
  if (instant === null || busy) return <p>กำลังเตรียมรายการ…</p>;
  if (!lines?.length) return <Empty title="ไม่มีสินค้าที่รอชำระ" />;
  function finish(e) {
    e.preventDefault();
    if (busy) return;
    const { payment, ...shipping } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    const id = Date.now().toString(36).toUpperCase();
    const order = {
      id,
      date: new Date().toLocaleDateString("th-TH"),
      payment,
      express,
      code,
      lines,
      total: totals(lines, code, express).total,
      status: "เตรียมจัดส่ง",
    };
    wait(true);
    patch((d) => ({
      orders: [order, ...d.orders],
      code: "",
      address: shipping,
      direct: [],
      cart: instant ? d.cart : [],
    }));
    router.replace("/success/?id=" + id);
  }
  return (
    <form className="twocol" onSubmit={finish} autoComplete="off">
      <div className="stack">
        <Demo />
        <div className="between">
          <h2>ที่อยู่จัดส่ง</h2>
          <button type="button" className="more" onClick={() => fill(!sample)}>
            {sample ? "กรอกเอง" : "ใช้ข้อมูลตัวอย่าง"}
          </button>
        </div>
        <DeliveryFields
          address={sample ? example : address}
          key={String(sample)}
        />
        <h2>วิธีจัดส่ง</h2>
        {["มาตรฐาน · 2–4 วัน", "ด่วน · 1–2 วัน · ฿89"].map((s, i) => (
          <label className="radio" key={s}>
            <input
              type="radio"
              checked={express === !!i}
              onChange={() => setExpress(!!i)}
              name="delivery"
            />
            {s}
          </label>
        ))}
        <h2>วิธีชำระเงินจำลอง</h2>
        {["เก็บเงินปลายทาง", "พร้อมเพย์", "บัตรเครดิตหรือเดบิต"].map((s, i) => (
          <label className="radio" key={s}>
            <input
              type="radio"
              name="payment"
              value={s}
              defaultChecked={i === 0}
            />
            {s}
          </label>
        ))}
        <Lines lines={lines} />
      </div>
      <Bill lines={lines} code={code} express={express} edit>
        <button className="btn" disabled={busy}>
          ยืนยันคำสั่งซื้อจำลอง
        </button>
      </Bill>
    </form>
  );
}
export function Orders({ page }) {
  const { orders, patch, toast } = useStore(),
    router = useRouter();
  const [id, set] = useState(null);
  useEffect(
    () => set(new URLSearchParams(location.search).get("id") || ""),
    [page],
  );
  if (page === "orders")
    return orders.length ? (
      <div className="orderlist">
        {orders.map((o) => (
          <Link className="row" href={"/order/?id=" + o.id} key={o.id}>
            <img width="64" src={get(o.lines[0].id).image} alt="" />
            <div>
              #{o.id} · {o.date}
              <p>{o.status}</p>
            </div>
            <b>{money(o.total)}</b>
            <ChevronRight size={18} />
          </Link>
        ))}
      </div>
    ) : (
      <Empty title="ยังไม่มีคำสั่งซื้อ" />
    );
  if (id === null) return null;
  const o = id ? orders.find((x) => x.id === id) : orders[0];
  if (!o)
    return (
      <Empty title="ไม่พบคำสั่งซื้อ" label="ดูคำสั่งซื้อ" href="/orders" />
    );
  const link = (p) => "/" + p + "/?id=" + o.id;
  const update = (status) =>
    patch((d) => ({
      orders: d.orders.map((order) =>
        order.id === o.id ? { ...order, status } : order,
      ),
    }));
  if (page === "success")
    return (
      <div className="empty">
        <CircleCheck size={52} />
        <h2>รับคำสั่งซื้อจำลองแล้ว</h2>
        <p>
          #{o.id} · {money(o.total)} · ไม่มีการเรียกเก็บเงิน
        </p>
        <Link className="btn" href={link("order")}>
          ดูรายละเอียดคำสั่งซื้อ
        </Link>
        <Link className="more" href="/shop">
          กลับไปช้อป
        </Link>
      </div>
    );
  const steps = ["เตรียมจัดส่ง", "กำลังจัดส่ง", "ส่งสำเร็จ"];
  const stage = steps.indexOf(o.status);
  if (page === "tracking")
    return (
      <div className="smallform">
        <p>#{o.id} · การจัดส่งจำลอง</p>
        {stage === -1 ? (
          <b>{o.status}</b>
        ) : (
          steps.map((step, i) => (
            <div key={step} className={"row " + (i > stage ? "muted" : "")}>
              <CircleCheck size={18} />
              {step}
              {i === stage && <b>ตอนนี้</b>}
            </div>
          ))
        )}
        {stage >= 0 && stage < 2 && (
          <button className="btn" onClick={() => update(steps[stage + 1])}>
            จำลองขั้นตอนถัดไป
          </button>
        )}
        <Link className="more" href={link("order")}>
          กลับไปที่คำสั่งซื้อ
        </Link>
      </div>
    );
  if (page === "returns")
    return (
      <form
        className="smallform"
        onSubmit={(e) => {
          e.preventDefault();
          update("ขอคืนสินค้าแล้ว");
          router.replace(link("order"));
        }}
      >
        <h2>คืนทั้งคำสั่งซื้อ #{o.id}</h2>
        <Lines lines={o.lines} />
        {stage === 2 ? (
          <>
            <label>
              เหตุผล
              <select required defaultValue="">
                <option value="" disabled>
                  เลือกเหตุผล
                </option>
                <option>ไซซ์ไม่พอดี</option>
                <option>สินค้าไม่ตรงตามที่สั่ง</option>
                <option>สินค้ามีตำหนิ</option>
              </select>
            </label>
            <button className="btn">ยืนยันการคืนจำลอง</button>
          </>
        ) : (
          <p>ขอคืนได้หลังส่งสำเร็จ</p>
        )}
      </form>
    );
  return (
    <div className="twocol">
      <div>
        <h2>
          #{o.id} · {o.status}
        </h2>
        <p>
          {o.date} · {o.payment} (จำลอง)
        </p>
        <Lines lines={o.lines} />
      </div>
      <Bill lines={o.lines} express={o.express} code={o.code}>
        {stage >= 0 && (
          <Link className="btn" href={link("tracking")}>
            ติดตามพัสดุ
          </Link>
        )}
        {stage === 2 && (
          <Link className="btn outline" href={link("returns")}>
            คืนสินค้า
          </Link>
        )}
        <button
          className="more"
          onClick={() => {
            patch((d) => ({ cart: o.lines.reduce(merged, d.cart) }));
            router.push("/cart");
          }}
        >
          ซื้อซ้ำ
        </button>
        {stage === 0 && (
          <button
            className="more"
            onClick={() => {
              if (confirm("ยกเลิกคำสั่งซื้อจำลองนี้หรือไม่")) {
                update("ยกเลิกแล้ว");
                toast("ยกเลิกแล้ว");
              }
            }}
          >
            ยกเลิกคำสั่งซื้อ
          </button>
        )}
      </Bill>
    </div>
  );
}
