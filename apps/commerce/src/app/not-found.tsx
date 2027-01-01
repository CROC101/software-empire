import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="font-heading text-3xl font-bold">ไม่พบหน้านี้</h1>
      <p className="text-muted-foreground">ลิงก์อาจพิมพ์ผิด หรือบริการนี้ถูกนำออกแล้ว</p>
      <Link href="/services" className="inline-block py-2 underline underline-offset-4">
        ดูบริการทั้งหมด
      </Link>
    </main>
  );
}
