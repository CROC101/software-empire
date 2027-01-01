import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
      <h1 className="font-heading text-3xl font-black">ไม่พบหน้านี้</h1>
      <p className="text-muted-foreground">ลิงก์อาจพิมพ์ผิด หรือหน้านี้ถูกย้ายไปแล้ว</p>
      <Link href="/" className="inline-block py-2 underline underline-offset-4">
        กลับหน้าแรก
      </Link>
    </main>
  );
}
