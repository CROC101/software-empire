import { Expand, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@empire/ui";
import type { Kind, Part } from "@/lib/data";
import type { createLineup } from "@/lib/lineup";
import { title } from "@/lib/specs";

export function Lineup({ kind, parts }: { kind: Kind; parts: Part[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<ReturnType<typeof createLineup>>();
  const [failed, setFailed] = useState(false);
  const [apart, setApart] = useState(false);
  const names = parts.map(title).join(", ");

  useEffect(() => {
    let gone = false;
    let made: ReturnType<typeof createLineup> | undefined;
    import("@/lib/lineup")
      .then((m) => {
        if (gone || !canvas.current) return;
        made = m.createLineup(canvas.current, kind, parts);
        setView(made);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      made?.dispose();
    };
    // names changes exactly when the chosen parts do; the array itself is new on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, names]);

  useEffect(() => view?.apart(apart), [view, apart]);

  return (
    <figure className="mt-4">
      <div className="relative h-64 overflow-hidden rounded-xl border border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-[var(--muted)] sm:h-96">
        <canvas
          // a disposed WebGL context cannot be used again, so new parts get a new canvas
          key={`${kind} ${names}`}
          ref={canvas}
          role="img"
          aria-label={`โมเดล 3 มิติของ ${names}`}
          className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
        />
        {failed && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center px-8 text-center text-sm"
          >
            เบราว์เซอร์นี้เปิดภาพ 3 มิติไม่ได้ ตารางด้านล่างยังใช้ได้ครบ
          </p>
        )}
        <div className="absolute right-2 bottom-2 flex gap-1">
          <Button size="sm" variant="outline" aria-pressed={apart} onClick={() => setApart(!apart)}>
            <Expand size={16} strokeWidth={1.5} aria-hidden />
            แยกชิ้น
          </Button>
          <Button size="sm" variant="outline" onClick={() => view?.home()}>
            <RotateCcw size={16} strokeWidth={1.5} aria-hidden />
            มุมเริ่มต้น
          </Button>
        </div>
      </div>
      <figcaption className="mt-2 text-xs text-[var(--muted-foreground)]">
        เรียงตามลำดับในตาราง สเกลเดียวกัน ขนาดและสีใช้ค่าจริงเท่าที่ข้อมูลมี
        ส่วนที่ไม่มีใช้รูปทรงมาตรฐาน ไม่ใช่โมเดลจากผู้ผลิต
      </figcaption>
    </figure>
  );
}
