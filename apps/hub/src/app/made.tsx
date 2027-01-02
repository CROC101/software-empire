import Image from "next/image";
import Link from "next/link";
import { appUrl } from "@/lib/apps";

// The remade apps of the Design Registry (apps/design/src/lib/templates.ts), cut into rows of 2 and 3.
// The pictures in public/made are screenshots of the previews themselves.
const REMADE = [
  { slug: "lumora", name: "Lumora", from: "Netflix", span: "lg:col-span-7" },
  { slug: "sonora", name: "Sonora", from: "Spotify", span: "lg:col-span-5" },
  { slug: "viewtube", name: "ViewTube", from: "YouTube", span: "lg:col-span-4" },
  { slug: "pulse", name: "Pulse", from: "TikTok", span: "lg:col-span-4" },
  { slug: "lumigram", name: "Lumigram", from: "Instagram", span: "lg:col-span-4" },
  { slug: "canvas-studio", name: "Canvas Studio", from: "Canva", span: "lg:col-span-5" },
  {
    slug: "crocwork-freelance",
    name: "crocwork freelance",
    from: "Fastwork",
    span: "lg:col-span-7",
  },
  { slug: "crafted-ui", name: "Crafted UI", from: "21st.dev", span: "lg:col-span-4" },
  { slug: "motion-bits", name: "Motion Bits", from: "React Bits", span: "lg:col-span-4" },
  { slug: "craft-everything", name: "Craft Everything", from: "ArtCraft", span: "lg:col-span-4" },
];

const FRAME =
  "relative block overflow-hidden rounded-xl border border-foreground/10 bg-[var(--em-ink-975)]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/** A wide screenshot; `phone` places the phone view on its lower corner. */
function Shots({ name, alt, phone }: { name: string; alt: string; phone?: string }) {
  return (
    <div className={`relative ${phone ? "pb-10 sm:pb-12" : ""}`}>
      <div className={`${FRAME} aspect-[16/10]`}>
        <Image
          src={`/made/${name}.webp`}
          alt={alt}
          fill
          sizes="(min-width: 64rem) 46rem, 100vw"
          className="object-cover object-top"
        />
      </div>
      {phone && (
        <div
          className={`absolute bottom-0 aspect-[390/844] w-[22%] overflow-hidden rounded-lg border-4 border-background bg-background ring-1 ring-foreground/15 sm:rounded-2xl ${phone}`}
        >
          <Image src={`/made/${name}-m.webp`} alt="" fill sizes="12rem" className="object-cover" />
        </div>
      )}
    </div>
  );
}

/** A made-up shop from the Design Registry, with a link into its live preview. */
function Demo(p: {
  className: string;
  design: string | undefined;
  slug: string;
  shots: React.ReactNode;
  title: string;
  about: string;
  note: string;
  open: string;
}) {
  const href = p.design && `${p.design}/tpl/${p.slug}/`;
  return (
    <article className={`${p.className} grid items-center gap-x-12 gap-y-6 lg:grid-cols-12`}>
      <div className="lg:col-span-8">
        {href ? (
          <a href={href} className={`block rounded-xl ${FOCUS}`}>
            {p.shots}
          </a>
        ) : (
          p.shots
        )}
      </div>
      <div className="lg:col-span-4">
        <h3 className="text-3xl font-semibold tracking-tight">{p.title}</h3>
        <p className="mt-3 text-muted-foreground">{p.about}</p>
        <p className="mt-3 text-sm text-muted-foreground">{p.note}</p>
        {href && (
          <a href={href} className={`cw-btn mt-6 h-12 px-6 ${FOCUS}`}>
            {p.open}
          </a>
        )}
      </div>
    </article>
  );
}

/** What has been made so far, each one open to try: RUSH, CrocByte, Rosso, Lingua and the remade apps. */
export function Made() {
  const design = appUrl("design")?.replace(/\/$/, "");
  return (
    <section id="made" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
      <h2 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        ทำอะไรไปแล้วบ้าง
        <br />
        <span className="cw-blue">กดเข้าไปลองได้ทุกชิ้น</span>
      </h2>

      <Demo
        className="mt-12"
        design={design}
        slug="rush-store"
        shots={
          <Shots
            name="rush"
            alt="หน้าแรกของ RUSH ร้านเสื้อผ้าสตรีต มีแบนเนอร์ Street Mode และแถวคลิปแต่งตัว"
            phone="right-4 sm:right-8"
          />
        }
        title="RUSH"
        about="ร้านเสื้อผ้าสตรีต เลือกไซซ์ ใส่ตะกร้า ดูคลิปแต่งตัว แล้วไปถึงหน้าสั่งซื้อ"
        note="เป็นร้านสมมติ ภาพแฟชั่นสร้างด้วย AI การจ่ายเงินและไลฟ์เป็นระบบจำลอง"
        open="เข้าร้าน RUSH"
      />

      <article className="mt-20 grid items-center gap-x-12 gap-y-6 lg:grid-cols-12">
        <div className="lg:order-last lg:col-span-8">
          <Link href="/crocbyte" className={`block rounded-xl ${FOCUS}`}>
            <Shots name="croc" alt="หน้าแรกของ CrocByte จระเข้นั่งอ่านหนังสือใต้โคมไฟกลางคืน" />
          </Link>
        </div>
        <div className="lg:col-span-4">
          <h3 className="text-3xl font-semibold tracking-tight">CrocByte</h3>
          <p className="mt-3 text-muted-foreground">
            พอร์ตของเจ้าของบ้าน เล่าตั้งแต่โต๊ะหนังสือตัวเดียวจนเป็นบ้าน 11 ห้อง
            ฉากในเรื่องปั้นเองใน Blender
          </p>
          <Link href="/crocbyte" className={`cw-btn mt-6 h-12 px-6 ${FOCUS}`}>
            อ่านเรื่อง CrocByte
          </Link>
        </div>
      </article>

      <Demo
        className="mt-20"
        design={design}
        slug="rosso"
        shots={
          <Shots
            name="rosso"
            alt="หน้าแรกของ Rosso ร้านอาหารอิตาเลียน มีจานพาสต้าเส้นสดและปุ่มจองโต๊ะ"
            phone="right-4 sm:right-8"
          />
        }
        title="Rosso"
        about="ร้านอาหารอิตาเลียน ดูเมนูตามหมวด แล้วจองโต๊ะโดยเลือกวัน เวลา และที่นั่งเอง"
        note="เป็นร้านสมมติ ภาพสร้างด้วย AI การจองเป็นตัวอย่าง ไม่มีโต๊ะจริง"
        open="เข้าร้าน Rosso"
      />

      <Demo
        className="mt-20 lg:[&>:first-child]:order-last"
        design={design}
        slug="lingua"
        shots={
          <Shots
            name="lingua"
            alt="หน้าแรกของ Lingua โลกการ์ตูนสะพายกระเป๋าทักทายหลายภาษาบนพื้นเหลือง"
            phone="right-4 sm:right-8"
          />
        }
        title="Lingua"
        about="เว็บเรียนภาษา เปิดบัตรคำ 80 ภาษา เล่นเกมจับคู่ แล้วแตะแผนที่ดูว่าแต่ละที่พูดอย่างไร"
        note="ภาพประกอบสร้างด้วย AI สถิติและคำที่บันทึกอยู่ในเบราว์เซอร์ของคนที่เล่น"
        open="เปิด Lingua"
      />

      <Demo
        className="mt-20"
        design={design}
        slug="bytebazaar"
        shots={
          <Shots
            name="bytebazaar"
            alt="หน้าแรกของ BYTEBZR ร้านไอดีเกมพื้นเข้ม มีแบนเนอร์ใหญ่และรายการไอดีเรียงเป็นการ์ด"
            phone="right-4 sm:right-8"
          />
        }
        title="BYTEBZR"
        about="หน้าร้านไอดีเกมภาษาไทยและอังกฤษ ค้นตามเกม กรองตามงบ แล้วลองใส่ตะกร้าจนถึงหน้าสรุปยอด"
        note="เป็นร้านสมมติ ภาพสร้างด้วย AI ไม่มีการขายจริง และไม่เกี่ยวข้องกับเจ้าของเกม"
        open="เข้าร้าน BYTEBZR"
      />

      <Demo
        className="mt-20"
        design={design}
        slug="croc-chat"
        shots={
          <Shots
            name="croc-chat"
            alt="Croc Chat หน้าแชตพื้นเข้ม ฝั่งซ้ายเป็นบทสนทนา ฝั่งขวาเป็นตัวอย่างหน้าเว็บสมุดเดินทาง"
            phone="right-4 sm:right-8"
          />
        }
        title="Croc Chat"
        about="หน้าแชตภาษาไทยและอังกฤษ สั่งสร้างหน้าเว็บตัวอย่าง แก้โค้ดข้างแชต แล้วจัดแชตเป็นโปรเจกต์"
        note="เป็นเทมเพลตหน้าจอ คำตอบเป็นตัวอย่างที่เขียนไว้ ไม่ได้ต่อ AI จริง"
        open="เปิด Croc Chat"
      />

      <Demo
        className="mt-20"
        design={design}
        slug="pond-chat"
        shots={
          <Shots
            name="pond-chat"
            alt="Pond Chat หน้าแชตพื้นเข้ม มีเมนูประวัติฝั่งซ้าย และคำตอบของผู้ช่วยตรงกลาง"
            phone="right-4 sm:right-8"
          />
        }
        title="Pond Chat"
        about="หน้าแชตผู้ช่วยอีกแบบ มีประวัติ โปรเจกต์ คลังรูป และสตูดิโอ สลับธีมสว่างกับมืดได้"
        note="เป็นเทมเพลตหน้าจอ คำตอบเป็นตัวอย่างที่เขียนไว้ ไม่ได้ต่อ AI จริง"
        open="เปิด Pond Chat"
      />

      <Demo
        className="mt-20"
        design={design}
        slug="backlot"
        shots={
          <Shots
            name="backlot"
            alt="Backlot หน้าแรก ภาพจระเข้นั่งเขียนงานใต้โคมไฟบนท่าน้ำตอนกลางคืน"
            phone="right-4 sm:right-8"
          />
        }
        title="Backlot"
        about="สตูดิโอถ่ายภาพ วิดีโอ และเสียง มีคลังเก็บทุกเทค และโต๊ะปรับสีที่เปิดรูปของคุณมาแต่งแล้วดาวน์โหลดได้"
        note="ภาพและคลิปเราเรนเดอร์เอง ผลลัพธ์ในสตูดิโอเป็นตัวอย่าง ไม่ได้ต่อ AI จริง"
        open="เปิด Backlot"
      />

      <Demo
        className="mt-20"
        design={design}
        slug="bosona"
        shots={
          <Shots
            name="bosona"
            alt="Bosona หน้าแรกพื้นเข้ม มีแถบเมนูด้านบนและการ์ดเครื่องมือสร้างภาพกับวิดีโอ"
            phone="right-4 sm:right-8"
          />
        }
        title="Bosona"
        about="แพลตฟอร์มสร้างภาพและวิดีโอแบบเต็มเว็บ มีสตูดิโอ แกลเลอรี ซีรีส์ ชุมชน และหน้าราคา"
        note="จัดหน้าตาม Higgsfield (higgsfield.ai) เป็นเทมเพลตที่เราทำขึ้นใหม่ ไม่ได้เกี่ยวข้องกับเขา ชื่อกับภาพเป็นของเราเอง และไม่ได้ต่อ AI จริง"
        open="เปิด Bosona"
      />

      <Demo
        className="mt-20"
        design={design}
        slug="feemue"
        shots={
          <Shots
            name="feemue"
            alt="Feemue หน้าขายสำหรับฟรีแลนซ์ มีภาพวาดผลงานและโปรไฟล์ของคนทำงาน"
            phone="right-4 sm:right-8"
          />
        }
        title="Feemue"
        about="เว็บรับงานสำหรับฟรีแลนซ์ มีหน้าขาย บทความ หน้ารวมผลงาน โปรไฟล์ และสตูดิโอสำหรับใบเสนอราคากับคำสั่งซื้อ"
        note="จัดหน้าตาม Fastwork (fastwork.co) เป็นเทมเพลตที่เราทำขึ้นใหม่ ไม่ได้เกี่ยวข้องกับเขา ชื่อ ผู้คน และภาพวาดเป็นของเราเอง และไม่มีการรับเงินจริง"
        open="เปิด Feemue"
      />

      <h3 className="mt-24 text-3xl font-semibold tracking-tight sm:text-4xl">
        แอปที่คุ้นตา ทำขึ้นใหม่ {REMADE.length} ตัว
      </h3>
      <p className="mt-3 max-w-xl text-muted-foreground">
        หน้าตาและวิธีใช้ได้แรงบันดาลใจจากแอปจริง ไม่เกี่ยวข้องกับเจ้าของแบรนด์
        เปิดเล่นและโหลดโค้ดได้ใน Design Registry
      </p>
      <ul className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-12">
        {REMADE.map(({ slug, name, from, span }) => {
          const card = (
            <>
              <span
                className={`${FRAME} h-52 sm:h-56 ${span.endsWith("4") ? "lg:h-55" : "lg:h-64"}`}
              >
                <Image
                  src={`/made/${slug}.webp`}
                  alt=""
                  fill
                  sizes="(min-width: 64rem) 40rem, (min-width: 40rem) 50vw, 100vw"
                  className="object-cover object-top"
                />
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-4">
                <span className="font-medium">{name}</span>
                <span className="text-sm text-muted-foreground">จาก {from}</span>
              </span>
            </>
          );
          return (
            <li key={slug} className={span}>
              {design ? (
                <a href={`${design}/tpl/${slug}/`} className={`block rounded-xl ${FOCUS}`}>
                  {card}
                </a>
              ) : (
                card
              )}
            </li>
          );
        })}
      </ul>
      {design && (
        <a
          href={`${design}/templates`}
          className={`mt-10 inline-block underline underline-offset-4 ${FOCUS}`}
        >
          ดูทั้งหมดใน Design Registry
        </a>
      )}
    </section>
  );
}
