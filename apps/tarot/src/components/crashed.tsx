import { Button } from "@empire/ui";

/** Something broke while drawing a page: say so in words, never with a stack trace. */
export function Crashed() {
  return (
    <main role="alert" className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-semibold">หน้านี้เปิดไม่สำเร็จ</h1>
      <p>ลองโหลดใหม่อีกครั้ง หรือกลับไปที่ไพ่ประจำวัน</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          className="h-11 px-5"
          onClick={() => {
            window.location.reload();
          }}
        >
          โหลดใหม่
        </Button>
        <Button asChild variant="outline" className="h-11 px-5">
          <a href="/">กลับไปที่ไพ่ประจำวัน</a>
        </Button>
      </div>
    </main>
  );
}
