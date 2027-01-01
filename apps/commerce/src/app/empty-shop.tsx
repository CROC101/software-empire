import Link from "next/link";
import { hubUrl } from "@/lib/env";

/** Nobody sells anything yet: say so, and give the visitor somewhere to go. */
export function EmptyShop() {
  const link = "inline-block py-1 underline underline-offset-4";
  return (
    <>
      <p>ร้านเพิ่งเปิด ยังไม่มีบริการลงขาย</p>
      <p className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        <Link href="/sell" className={link}>
          ลงบริการของคุณ
        </Link>
        <a href={`${hubUrl}/#systems`} className={link}>
          ดูแอปอื่นของ crocwork
        </a>
        <a href={`${hubUrl}/#contact`} className={link}>
          ติดต่อเจ้าของเว็บ
        </a>
      </p>
    </>
  );
}
