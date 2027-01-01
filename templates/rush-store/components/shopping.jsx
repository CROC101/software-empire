"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Heart,
  ShoppingBag,
  Play,
  Plus,
  Minus,
  Ruler,
  Truck,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import {
  base,
  categories,
  clips,
  drops,
  get,
  items,
  findItems,
  money,
  pages,
} from "../lib/catalog.mjs";
import { useStore, Dialog, Frame } from "./store";
import Lettering from "./lettering";

export function Empty({
  title,
  sub,
  href = "/shop",
  label = "ดูสินค้าทั้งหมด",
}) {
  return (
    <div className="empty">
      <ShoppingBag size={36} />
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
      <Link className="btn" href={href}>
        {label}
        <ArrowRight size={18} />
      </Link>
    </div>
  );
}
export function Title({ children, href, label = "ดูทั้งหมด" }) {
  return (
    <div className="sectionTitle between">
      <h2>{children}</h2>
      {href && (
        <Link href={href}>
          {label}
          <ArrowRight size={18} />
        </Link>
      )}
    </div>
  );
}
export function Like({ id }) {
  const { likes, like } = useStore();
  const on = likes.includes(id);
  return (
    <button
      className={"icon like " + (on ? "red" : "")}
      aria-label={on ? "ลบจากรายการโปรด" : "เก็บในรายการโปรด"}
      aria-pressed={on}
      onClick={() => like(id)}
    >
      <Heart fill={on ? "currentColor" : "none"} />
    </button>
  );
}
export function Price({ p }) {
  return (
    <div className="price">
      <b className={p.was ? "red" : ""}>{money(p.price)}</b>
      {p.was > 0 && <del>{money(p.was)}</del>}
    </div>
  );
}
function Card({ p, select }) {
  return (
    <article className="product">
      <div className="productPic">
        <Link href={p.href} aria-label={p.name}>
          <img loading="lazy" alt={p.thai} src={p.image} />
          {p.look > 0 && (
            <img
              className="alt"
              alt=""
              src={clips[p.look - 1].img}
              loading="lazy"
            />
          )}
        </Link>
        <Like id={p.id} />
        {p.was > 0 && (
          <span className="discount">
            −{Math.round(100 * (1 - p.price / p.was))}%
          </span>
        )}
        <button
          className="quick icon"
          aria-label={"เลือกไซซ์ " + p.name}
          onClick={() => select(p)}
        >
          <Plus />
        </button>
      </div>
      <Link className="info" href={p.href}>
        <b>{p.name}</b>
        <p>{p.thai}</p>
        <Price p={p} />
      </Link>
    </article>
  );
}
export function Grid({ list }) {
  const [p, select] = useState(null);
  return (
    <>
      <div className="grid">
        {list.map((x) => (
          <Card key={x.id} p={x} select={select} />
        ))}
      </div>
      {p && <Quick p={p} close={() => select(null)} />}
    </>
  );
}
export function Quick({ p, close }) {
  return (
    <Dialog title="เลือกสินค้า" close={close}>
      <div className="quickhead">
        <img width="108" src={p.image} alt={p.thai} />
        <div>
          <h3>{p.name}</h3>
          <p>
            {p.thai} · {p.color}
          </p>
          <Price p={p} />
          <Link className="more" onClick={close} href={p.href}>
            ดูรายละเอียด <ChevronRight size={14} />
          </Link>
        </div>
      </div>
      <Buy p={p} done={close} />
    </Dialog>
  );
}
function Campaign() {
  const [index, slide] = useState(0),
    [product, pick] = useState(null);
  const swipe = useRef(0);
  const drop = drops[index];
  const next = (delta) =>
    slide((i) => (i + delta + drops.length) % drops.length);
  return (
    <section
      className={"campaign scene" + index}
      onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = swipe.current - e.changedTouches[0].clientX;
        if (Math.abs(dx) > 72) next(Math.sign(dx));
      }}
      aria-label="คอลเลกชันแนะนำ"
    >
      <div key={drop.slug} className="visual">
        <img
          className="cover"
          src={index ? clips[drop.clip - 1].img : base + "/media/campaign.webp"}
          fetchPriority="high"
          alt={drop.title}
        />
      </div>
      <div className="wrap heroInner">
        <div className="herocopy" key={index} aria-live="polite">
          <div className="edition">
            <span />
            New collection <i /> Drop 0{index + 1}
          </div>
          <Lettering title={drop.title} />
          <p>{drop.copy}</p>
          <div className="herocta">
            <Link href={"/collection/" + drop.slug} className="btn white">
              ช้อปคอลเลกชัน <ArrowUpRight size={20} />
            </Link>
            <Link className="watch" href={"/clips/" + drop.clip}>
              <span>
                <Play size={15} fill="white" />
              </span>{" "}
              ดูคลิป
            </Link>
          </div>
        </div>
        <div className="pager">
          <b>0{index + 1}</b>
          <div>
            {drops.map((d, i) => (
              <button
                key={i}
                aria-label={"เปิด " + d.title}
                className={i === index ? "active" : ""}
                onClick={() => slide(i)}
              />
            ))}
          </div>
          03
        </div>
        <div className="arrows">
          <button aria-label="คอลเลกชันก่อนหน้า" onClick={() => next(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="คอลเลกชันถัดไป" onClick={() => next(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      {drop.ids.slice(0, index ? 1 : 2).map((id, i) => (
        <button
          className={"pin pin" + i}
          key={id}
          aria-label={"ช้อป " + get(id).name}
          onClick={() => pick(get(id))}
        >
          <Plus size={18} />
          <span>
            {get(id).name} · {money(get(id).price)}
          </span>
        </button>
      ))}
      {product && <Quick p={product} close={() => pick(null)} />}
    </section>
  );
}
export function Reels() {
  return (
    <section className="wrap block looks">
      <Title href="/clips">
        <Frame />
        Shop the Look
      </Title>
      <div className="reels">
        {clips.map((c) => (
          <Link
            key={c.id}
            href={"/clips/" + c.id}
            className="reel"
            aria-label={"ดูคลิป " + c.title}
          >
            <img src={c.img} alt={c.title} />
            <span className="play">
              <Play size={14} fill="white" />
            </span>
            <span className="reelName">
              <span>{c.title}</span>
              <small>
                <ShoppingBag size={14} /> {c.ids.length} ชิ้น
              </small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
export function CategoryList() {
  return (
    <div className="cats">
      {categories.map(([key, label, id]) => (
        <Link key={key} href={"/category/" + key}>
          <img src={get(id).image} alt="" />
          <b>{label}</b>
        </Link>
      ))}
    </div>
  );
}
export function Home() {
  const [tab, select] = useState("สำหรับคุณ");
  const list =
    tab === "สำหรับคุณ"
      ? [1, 2, 4, 5, 7, 3, 11, 6]
      : tab === "มาใหม่"
        ? [3, 4, 6, 12]
        : [1, 2, 7, 6];
  return (
    <>
      <Campaign />
      <Reels />
      <section className="wrap block">
        <Title href="/categories">ช้อปตามหมวด</Title>
        <CategoryList />
      </section>
      <section className="wrap block">
        <Title href="/shop">ไอเทมแนะนำ</Title>
        <div className="choices">
          {["สำหรับคุณ", "มาใหม่", "ลดราคา"].map((t) => (
            <button aria-pressed={t === tab} onClick={() => select(t)} key={t}>
              {t}
            </button>
          ))}
        </div>
        <Grid list={list.map(get)} />
      </section>
      <div className="wrap">
        <Link href="/coupons" className="couponBand">
          <b>RUSH10</b>
          <span>ช้อปเสื้อผ้าและแอ็กเซสซอรีลด 10%</span>
          <span>
            รับคูปอง <ArrowRight size={20} />
          </span>
        </Link>
      </div>
    </>
  );
}
export function CollectionList() {
  return (
    <div className="collections">
      {drops.map((d) => (
        <Link key={d.slug} href={"/collection/" + d.slug}>
          <img alt="" src={clips[d.clip - 1].img} />
          <span>
            {d.title} <ArrowUpRight />
          </span>
        </Link>
      ))}
    </div>
  );
}
export function Catalog({ page }) {
  const { likes, open } = useStore();
  const [filter, toggle] = useState(false),
    [sort, setSort] = useState("recommended"),
    [size, setSize] = useState(""),
    [max, setMax] = useState(1800),
    [cat, setCat] = useState(""),
    [q, setQ] = useState("");
  useEffect(() => {
    if (page === "search")
      setQ(new URLSearchParams(location.search).get("q") || "");
  }, [page]);
  const [group, slug] = page.split("/");
  let list =
    group === "collection"
      ? drops.find((d) => d.slug === slug).ids.map(get)
      : group === "new"
        ? [3, 4, 6, 12].map(get)
        : group === "wishlist"
          ? likes.map(get).filter(Boolean)
          : group === "search"
            ? findItems(items, q)
            : items.filter((p) =>
                group === "category"
                  ? p.category === slug
                  : group === "women" || group === "men"
                    ? p.gender === group || p.gender === "all"
                    : group === "sale"
                      ? p.was
                      : true,
              );
  list = list.filter(
    (p) =>
      (!size || p.sizes.includes(size)) &&
      p.price <= max &&
      (!cat || cat === p.category),
  );
  if (sort !== "recommended")
    list.sort((a, b) =>
      sort === "low"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : a.price / (a.was || a.price) - b.price / (b.was || b.price),
    );
  const clear = () => {
    setCat("");
    setMax(1800);
    setSize("");
  };
  return (
    <div className="wrap page">
      <h1>{page === "search" && q ? "ผลการค้นหา “" + q + "”" : pages[page]}</h1>
      {group !== "category" && page !== "wishlist" && (
        <div className="choices catfilter">
          {[["", "ทั้งหมด"], ...categories].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setCat(id)}
              aria-pressed={cat === id}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="between options">
        <span>{list.length} รายการ</span>
        <div>
          {page === "search" && (
            <button className="more" onClick={() => open("search")}>
              ค้นหาใหม่
            </button>
          )}
          <button onClick={() => toggle(true)}>
            <SlidersHorizontal size={16} /> ตัวกรอง
            {size || max < 1800 ? " •" : ""}
          </button>
          <select
            aria-label="เรียงตาม"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="recommended">แนะนำ</option>
            <option value="low">ราคาต่ำไปสูง</option>
            <option value="high">ราคาสูงไปต่ำ</option>
            <option value="off">ลดมากที่สุด</option>
          </select>
        </div>
      </div>
      {list.length ? (
        <Grid list={list} />
      ) : page === "wishlist" && !likes.length ? (
        <Empty
          title="ยังไม่มีรายการโปรด"
          sub="แตะหัวใจเพื่อเก็บชิ้นที่ชอบไว้ที่นี่"
        />
      ) : (
        <div className="empty">
          <h2>ไม่พบสินค้าที่ตรงกัน</h2>
          <button
            className="btn"
            onClick={() => {
              clear();
              if (page === "search") open("search");
            }}
          >
            {page === "search" ? "ลองค้นหาอีกครั้ง" : "ล้างตัวกรอง"}
          </button>
        </div>
      )}
      {filter && (
        <Dialog title="ตัวกรอง" close={() => toggle(false)}>
          <h3>ไซซ์</h3>
          <div className="choices">
            {Array.from(new Set(items.flatMap((p) => p.sizes))).map((s) => (
              <button
                aria-pressed={s === size}
                key={s}
                onClick={() => setSize(size === s ? "" : s)}
              >
                {s}
              </button>
            ))}
          </div>
          <label>
            ราคาไม่เกิน {money(max)}
            <input
              type="range"
              min="300"
              max="1800"
              step="50"
              value={max}
              onChange={(e) => setMax(+e.target.value)}
            />
          </label>
          <div className="actions">
            <button className="btn outline" onClick={clear}>
              ล้างทั้งหมด
            </button>
            <button className="btn" onClick={() => toggle(false)}>
              ดู {list.length} รายการ
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
export function Quantity({ qty, change }) {
  return (
    <div className="qty">
      <button
        aria-label="ลดจำนวน"
        disabled={qty <= 1}
        onClick={() => change(qty - 1)}
      >
        <Minus size={16} />
      </button>
      {qty}
      <button
        aria-label="เพิ่มจำนวน"
        disabled={qty >= 99}
        onClick={() => change(qty + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
function Buy({ p, done }) {
  const { add, toast, patch } = useStore(),
    router = useRouter();
  const [size, choose] = useState(p.sizes.length === 1 ? p.sizes[0] : ""),
    [qty, count] = useState(1),
    [error, warn] = useState(false);
  const send = (direct) => {
    if (!size) {
      warn(true);
      return;
    }
    const entry = { id: p.id, qty, size };
    if (direct) {
      patch({ direct: [entry] });
      router.push("/checkout/?buy=now");
    } else {
      add(entry);
      toast("เพิ่ม " + p.name + " ลงตะกร้าแล้ว");
    }
    done?.();
  };
  return (
    <div className="buy">
      <div className="between">
        <b>ไซซ์ {size}</b>
        <Link className="more" href="/sizes" onClick={done}>
          <Ruler size={16} /> ตารางไซซ์
        </Link>
      </div>
      <div className="choices">
        {p.sizes.map((s) => (
          <button
            aria-pressed={s === size}
            key={s}
            onClick={() => {
              choose(s);
              warn(false);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {error && (
        <p className="red" role="alert">
          กรุณาเลือกไซซ์ก่อน
        </p>
      )}
      <div className="between">
        จำนวน <Quantity qty={qty} change={count} />
      </div>
      <div className="actions">
        <button className="btn outline" onClick={() => send(false)}>
          <ShoppingBag size={19} /> เพิ่มลงตะกร้า
        </button>
        <button className="btn" onClick={() => send(true)}>
          ซื้อเลย
        </button>
      </div>
    </div>
  );
}
export function Detail({ p }) {
  const [view, show] = useState(p.image);
  const pictures = [p.image, ...(p.look ? [clips[p.look - 1].img] : [])];
  const { patch, ready } = useStore();
  useEffect(() => {
    if (ready)
      patch((d) => ({
        seen: [p.id, ...d.seen.filter((i) => i !== p.id)].slice(0, 8),
      }));
  }, [p.id, ready]);
  const related = items
    .filter((a) => a.id !== p.id)
    .sort(
      (a, b) =>
        Number(b.category === p.category) - Number(a.category === p.category),
    )
    .slice(0, 4);
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/shop">สินค้าทั้งหมด</Link>
        <ChevronRight size={14} />
        <Link href={"/category/" + p.category}>
          {categories.find((c) => c[0] === p.category)[1]}
        </Link>
      </div>
      <div className="detail">
        <div>
          <div className="detailpic">
            <img src={view} alt={p.thai} />
          </div>
          <div className="thumbs">
            {pictures.map((pic, i) => (
              <button
                key={pic}
                aria-pressed={view === pic}
                onClick={() => show(pic)}
              >
                <img src={pic} alt={i ? "ดูภาพลุค" : "ดูภาพสินค้า"} />
              </button>
            ))}
          </div>
        </div>
        <section>
          <div className="between">
            <h1>{p.name}</h1>
            <Like id={p.id} />
          </div>
          <p>
            {p.thai} · สี{p.color}
          </p>
          <Price p={p} />
          <Buy p={p} />
          {p.look > 0 && (
            <Link className="row" href={"/clips/" + p.look}>
              <Frame /> ดูคลิปแมตช์ลุคนี้
              <ArrowUpRight size={18} />
            </Link>
          )}
          <details open>
            <summary>รายละเอียดสินค้า</summary>
            <p>{p.desc}</p>
          </details>
          <Link className="row" href="/shipping">
            <Truck size={18} />
            ส่งฟรีเมื่อครบ ฿999 <ChevronRight size={18} />
          </Link>
          <Link className="row" href="/shipping">
            <RefreshCw size={18} />
            คืนสินค้าได้ใน 7 วัน
            <ChevronRight size={18} />
          </Link>
        </section>
      </div>
      <section className="block">
        <Title href="/shop">ใส่ด้วยกัน</Title>
        <Grid list={related} />
      </section>
    </div>
  );
}
