/** The pages shown one at a time over the whole window, with a countdown for the workshop. */
import { Presentation } from "lucide-react";
import { Button } from "@empire/ui";
import { useEffect, useRef, useState } from "react";
import { tr } from "@/lib/lang";
import { clock } from "@/lib/clock";

/** Items come in one after another, in the order they lie on the page. */
function stagger(slide: HTMLDivElement | null) {
  slide?.querySelectorAll<SVGElement>(".gn-item").forEach((item, i) => {
    item.style.animationDelay = `${300 + i * 250}ms`;
  });
}

export function Present({
  count,
  composed,
  noteOf,
}: {
  noteOf: (page: number) => string;
  count: number;
  composed: (page: number) => string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const [minutes, setMinutes] = useState(5);
  /** when the countdown ends, and what is left of it while it stands still */
  const [ends, setEnds] = useState<number | null>(null);
  const [left, setLeft] = useState(5 * 60_000);
  const [turn, setTurn] = useState("slide");
  /** how the items of a page come in one after another, empty: all at once */
  const [build, setBuild] = useState("");
  const page = Math.min(at ?? 0, count - 1);

  useEffect(() => {
    if (ends === null) return;
    const tick = window.setInterval(() => {
      const rest = Math.max(0, ends - Date.now());
      setLeft(rest);
      if (!rest) setEnds(null);
    }, 250);
    return () => {
      window.clearInterval(tick);
    };
  }, [ends]);

  const go = (to: number) => {
    setAt(Math.min(Math.max(to, 0), count - 1));
  };
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setAt(0);
          ref.current?.showModal();
        }}
      >
        <Presentation size={16} aria-hidden />

        {tr("นำเสนอ", "Present")}
      </Button>
      <dialog
        ref={ref}
        className="gn-present"
        aria-label={tr("นำเสนอ", "Presentation")}
        onClose={() => {
          setAt(null);
          setEnds(null);
        }}
        onKeyDown={(e) => {
          // the arrows belong to the box or list while it has the focus
          if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
          if (e.key === "ArrowRight" || e.key === "PageDown") go(page + 1);
          else if (e.key === "ArrowLeft" || e.key === "PageUp") go(page - 1);
          else return;
          e.preventDefault();
        }}
      >
        {at !== null && (
          <div
            key={`${page} ${turn} ${build}`}
            ref={build ? stagger : undefined}
            className="gn-slideshow"
            data-turn={turn}
            data-build={build || undefined}
            role="img"
            aria-label={tr(`หน้า ${page + 1}`, `Page ${page + 1}`)}
            dangerouslySetInnerHTML={{ __html: composed(page) }}
          />
        )}
        <div className="gn-stage-bar">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => go(page - 1)}>
            {tr("ก่อนหน้า", "Back")}
          </Button>
          <span aria-live="polite">
            {page + 1} / {count}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= count - 1}
            onClick={() => go(page + 1)}
          >
            {tr("ถัดไป", "Next")}
          </Button>
          <label>
            {tr("เปลี่ยนหน้า", "Transition")}
            <select
              value={turn}
              onChange={(e) => {
                setTurn(e.target.value);
              }}
            >
              <option value="slide">{tr("เลื่อน", "Slide")}</option>
              <option value="fade">{tr("จาง", "Fade")}</option>
              <option value="zoom">{tr("ซูม", "Zoom")}</option>
              <option value="flip">{tr("พลิกกระดาษ", "Flip")}</option>
              <option value="none">{tr("ไม่มี", "None")}</option>
            </select>
          </label>
          <label>
            {tr("ของโผล่ทีละชิ้น", "Items one by one")}
            <select
              value={build}
              onChange={(e) => {
                setBuild(e.target.value);
              }}
            >
              <option value="">{tr("ไม่ใช้", "Off")}</option>
              <option value="fade">{tr("จาง", "Fade")}</option>
              <option value="rise">{tr("ลอยขึ้น", "Rise")}</option>
              <option value="drop">{tr("หล่นลง", "Drop")}</option>
              <option value="side">{tr("สไลด์จากซ้าย", "From the left")}</option>
              <option value="blur">{tr("ค่อย ๆ ชัด", "Sharpen")}</option>
            </select>
          </label>
          <label>
            {tr("นาที", "Minutes")}
            <input
              type="number"
              min={1}
              max={180}
              value={minutes}
              disabled={ends !== null}
              onChange={(e) => {
                const next = Math.min(180, Math.max(1, Math.round(Number(e.target.value)) || 1));
                setMinutes(next);
                setLeft(next * 60_000);
              }}
            />
          </label>
          <span className="gn-clock" role="timer" data-done={!left || undefined}>
            {left ? clock(left) : tr("หมดเวลา", "Time's up")}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (ends !== null) {
                setLeft(Math.max(0, ends - Date.now()));
                setEnds(null);
              } else setEnds(Date.now() + (left || minutes * 60_000));
            }}
          >
            {ends !== null ? tr("หยุดเวลา", "Pause") : tr("เริ่มจับเวลา", "Start timer")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEnds(null);
              setLeft(minutes * 60_000);
            }}
          >
            {tr("ตั้งใหม่", "Reset")}
          </Button>
          {noteOf(page) && (
            <details>
              <summary>{tr("โน้ต", "Notes")}</summary>
              <p className="gn-say">{noteOf(page)}</p>
            </details>
          )}
          <form method="dialog">
            <Button size="sm" type="submit" variant="ghost">
              {tr("ปิด", "Close")}
            </Button>
          </form>
        </div>
      </dialog>
    </>
  );
}
