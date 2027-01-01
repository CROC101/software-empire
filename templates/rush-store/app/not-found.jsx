import Link from "next/link";
export default function NotFound() {
  return (
    <main className="empty" id="main">
      <h1>ไม่พบหน้านี้</h1>
      <Link href="/" className="btn">
        กลับหน้าร้าน
      </Link>
    </main>
  );
}
