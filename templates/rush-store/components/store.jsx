"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  UserRound,
  ShoppingBag,
  Heart,
  Truck,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  Check,
  ChevronDown,
  Play,
  Clock3,
} from "lucide-react";
import {
  nav,
  categories,
  merged,
  findItems,
  items,
  money,
} from "../lib/catalog.mjs";

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);
const blank = {
  cart: [],
  likes: [],
  orders: [],
  address: null,
  code: "",
  user: "",
  seen: [],
  queries: [],
  promo: true,
};
const storageKey = "rush-store-v1";
export function Store({ children }) {
  const [data, set] = useState(blank),
    [ready, setReady] = useState(false),
    [message, toast] = useState("");
  const [sheet, open] = useState("");
  const path = usePathname();
  useEffect(() => {
    try {
      set({ ...blank, ...JSON.parse(localStorage.getItem(storageKey)) });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch {
        toast("พื้นที่จัดเก็บเต็ม ข้อมูลจะอยู่จนกว่าจะปิดหน้านี้");
      }
  }, [data, ready]);
  useEffect(() => {
    open("");
  }, [path]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => toast(""), 2400);
      return () => clearTimeout(t);
    }
  }, [message]);
  const patch = (value) =>
    set((old) => ({
      ...old,
      ...(typeof value === "function" ? value(old) : value),
    }));
  const like = (id) => {
    patch((d) => ({
      likes: d.likes.includes(id)
        ? d.likes.filter((i) => i !== id)
        : [id, ...d.likes],
    }));
    toast(
      data.likes.includes(id)
        ? "ลบจากรายการโปรดแล้ว"
        : "บันทึกในรายการโปรดแล้ว",
    );
  };
  const add = (entry) => patch((d) => ({ cart: merged(d.cart, entry) }));
  return (
    <StoreContext.Provider
      value={{ ...data, patch, add, like, ready, toast, open }}
    >
      <a className="skip" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <Header path={path} />
      {children}
      <Footer />
      {sheet && (
        <Dialog
          title={sheet === "search" ? "ค้นหา" : "เมนู"}
          close={() => open("")}
          side={sheet === "menu"}
        >
          {sheet === "search" ? <Finder /> : <MenuLinks />}
        </Dialog>
      )}
      <div role="status" className={"toast " + (message ? "show" : "")}>
        {message && (
          <>
            <Check size={18} />
            {message}
          </>
        )}
      </div>
    </StoreContext.Provider>
  );
}
export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="RUSH หน้าร้าน">
      <svg
        viewBox="0 0 153 36"
        fill="currentColor"
        role="img"
        aria-label="Rush"
      >
        <g transform="translate(9 1) skewX(-14)">
          <path
            fillRule="evenodd"
            d="M0 0H23Q32 0 32 8V12Q32 18 26 20L33 34H20L14 22H11V34H0ZM11 8V15H18Q21 15 21 12V11Q21 8 18 8Z"
          />
          <path d="M34 0H45V22Q45 26 50 26T55 22V0H66V22Q66 35 50 35T34 22Z" />
          <path d="M99 10H88Q88 7 83 7Q79 7 79 9Q79 11 84 12L91 14Q99 16 99 23Q99 35 83 35Q67 35 67 23H78Q78 27 84 27Q88 27 88 25Q88 23 84 22L75 20Q68 18 68 11Q68 0 84 0Q99 0 99 10Z" />
          <path d="M101 0H112V12H122V0H133V34H122V21H112V34H101Z" />
          <path d="M136 22H147V34H136Z" fill="#ff352b" />
        </g>
      </svg>
    </Link>
  );
}
function Header({ path }) {
  const { promo, patch, cart, open, user } = useStore();
  const qty = cart.reduce((a, l) => a + l.qty, 0);
  return (
    <>
      {promo && (
        <div className="promo">
          <Link href="/coupons">
            <Truck size={16} /> ส่งฟรีเมื่อช้อปครบ ฿999 <span /> ลด 10% ใช้โค้ด{" "}
            <b>RUSH10</b>
            <ChevronRight size={14} />
          </Link>
          <button
            aria-label="ปิดโปรโมชัน"
            onClick={() => patch({ promo: false })}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <header className="header">
        <div className="wrap nav">
          <button
            className="icon mobile"
            aria-label="เปิดเมนู"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
          <Logo />
          <nav>
            {nav.map(([href, label]) => (
              <div className="naventry" key={href}>
                <Link
                  className={
                    (path.replace(/\/$/, "") === href.replace(/\/$/, "")
                      ? "here "
                      : "") + (href === "/sale" ? "red" : "")
                  }
                  href={href}
                >
                  {href === "/clips" && <Frame />}
                  {label}
                  {href === "/shop" && <ChevronDown size={14} />}
                </Link>
                {href === "/shop" && (
                  <div className="drop">
                    {categories.map(([slug, name]) => (
                      <Link key={slug} href={"/category/" + slug}>
                        {name}
                        <ChevronRight size={16} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="tools">
            <button
              className="searchbar"
              aria-label="ค้นหาสินค้า"
              onClick={() => open("search")}
            >
              <Search size={20} />
              <span>ค้นหาสินค้า</span>
            </button>
            <Link
              href="/account"
              className="icon profile"
              aria-label={user || "บัญชีของฉัน"}
            >
              <UserRound />
            </Link>
            <Link className="icon" href="/wishlist" aria-label="รายการโปรด">
              <Heart />
            </Link>
            <Link
              className="icon"
              href="/cart"
              aria-label={"ตะกร้า " + qty + " ชิ้น"}
            >
              <ShoppingBag />
              {qty > 0 && <i>{qty}</i>}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
export function Frame() {
  return (
    <span className="frame">
      <Play size={10} fill="currentColor" />
    </span>
  );
}
export function Dialog({ title, children, close, side = false }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = before;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className={side ? "drawer" : ""}
    >
      <div className="panel">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="ปิดหน้าต่าง" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Finder() {
  const { open, queries, patch } = useStore();
  const [q, change] = useState("");
  const router = useRouter();
  const visit = (value) => {
    value = value.trim();
    if (value)
      patch({
        queries: [value, ...queries.filter((x) => x !== value)].slice(0, 5),
      });
    open("");
    router.push("/search/?q=" + encodeURIComponent(value));
  };
  return (
    <>
      <form
        className="find"
        onSubmit={(e) => {
          e.preventDefault();
          visit(q);
        }}
      >
        <Search />
        <input
          autoFocus
          aria-label="คำค้น"
          placeholder="ลองค้นหา แจ็กเก็ต หรือ ยีนส์"
          value={q}
          onChange={(e) => change(e.target.value)}
        />
        <button className="icon" aria-label="แสดงผลค้นหา">
          <ArrowRight />
        </button>
      </form>
      {q ? (
        <div>
          {findItems(items, q)
            .slice(0, 4)
            .map((p) => (
              <Link
                className="row"
                key={p.id}
                href={p.href}
                onClick={() => open("")}
              >
                <img src={p.image} width="56" alt="" />
                {p.name}
                <b>{money(p.price)}</b>
              </Link>
            ))}
          <button className="row" onClick={() => visit(q)}>
            ดูผลค้นหาทั้งหมด
            <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          {queries.length > 0 && (
            <>
              <div className="between">
                <span>ค้นหาล่าสุด</span>
                <button onClick={() => patch({ queries: [] })}>ล้าง</button>
              </div>
              {queries.map((s) => (
                <button className="row" key={s} onClick={() => visit(s)}>
                  <Clock3 size={16} />
                  {s}
                </button>
              ))}
            </>
          )}
          <h3>แนะนำ</h3>
          <div className="choices">
            {["เจอร์ซีย์", "คาร์โก้", "ฮู้ดดี้", "แจ็กเก็ต", "กระเป๋า"].map(
              (s) => (
                <button key={s} onClick={() => visit(s)}>
                  {s}
                </button>
              ),
            )}
          </div>
        </>
      )}
    </>
  );
}
function MenuLinks() {
  const { open } = useStore();
  return (
    <>
      {[
        ...nav,
        ["/categories", "หมวดสินค้า"],
        ["/collections", "คอลเลกชัน"],
        ["/live", "RUSH Live"],
        ["/account", "บัญชีของฉัน"],
        ["/orders", "คำสั่งซื้อ"],
        ["/coupons", "คูปอง"],
        ["/help", "ช่วยเหลือ"],
      ].map(([url, title]) => (
        <Link key={url} className="row" href={url} onClick={() => open("")}>
          {title}
          <ChevronRight size={18} />
        </Link>
      ))}
    </>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footrow">
          <div>
            <Logo />
            <p>เสื้อผ้าสตรีตแวร์และไอเดียแต่งตัว</p>
          </div>
          {[
            [
              "ช้อปกับ RUSH",
              ["/shop", "สินค้าทั้งหมด"],
              ["/new", "มาใหม่"],
              ["/collections", "คอลเลกชัน"],
              ["/categories", "หมวดสินค้า"],
              ["/clips", "Shop the Look"],
              ["/live", "RUSH Live"],
            ],
            [
              "บัญชี",
              ["/account", "บัญชีของฉัน"],
              ["/orders", "คำสั่งซื้อ"],
              ["/wishlist", "รายการโปรด"],
              ["/coupons", "คูปองของฉัน"],
            ],
            [
              "ช่วยเหลือ",
              ["/sizes", "ตารางไซซ์"],
              ["/shipping", "การจัดส่งและคืนสินค้า"],
              ["/help", "คำถามที่พบบ่อย"],
              ["/privacy", "ความเป็นส่วนตัว"],
              ["/terms", "เงื่อนไขการใช้งาน"],
            ],
          ].map(([label, ...links]) => (
            <div key={label}>
              <h3>{label}</h3>
              {links.map(([url, name]) => (
                <Link key={url} href={url}>
                  {name}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="footbase between">
          © RUSH Studio<span>ร้านตัวอย่าง · ไม่มีการรับชำระเงินจริง</span>
          <a href="#main">
            กลับด้านบน <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
