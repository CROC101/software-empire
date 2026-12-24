import { Button } from "@empire/ui";
import {
  memo,
  useDeferredValue,
  useMemo,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { withBoxes } from "@/lib/compose";
import { BOX_WIDTH, MAX_BOX_TEXT, MAX_BOXES, type Box, type Doc } from "@/lib/doc";
import { INKS, pageOf, write, type Hand } from "@/lib/ink";
import { NAME } from "@/lib/name";
import { download, PEN, toPdf, toPng, withStrokes, type Stroke } from "@/lib/pen";
import { INK_NAMES } from "@/lib/words";
import { Choice, Dialog, type Message } from "./controls";
import { Ink } from "./ink";

const ZOOMS = [50, 75, 100, 125, 150];
const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-8, 0],
  ArrowRight: [8, 0],
  ArrowUp: [0, -8],
  ArrowDown: [0, 8],
};

/** The markup comes from write(): letters are paths from a fixed list, never the text itself. */
const Page = memo(function Page({ svg }: { svg: string }) {
  return <div aria-hidden className="gn-page" dangerouslySetInnerHTML={{ __html: svg }} />;
});

/** The desk: the pages, the pen on top of them, and ways to take them out. */
export function Paper({
  doc,
  hand,
  onStrokes,
  onBoxes,
  onMessage,
  tools,
}: {
  doc: Doc;
  tools?: ReactNode;
  hand: Hand | undefined;
  onStrokes: (strokes: Stroke[], undoText?: string) => void;
  onBoxes: (boxes: Box[], undoText?: string) => void;
  onMessage: (message: Message) => void;
}) {
  const [pen, setPen] = useState(false);
  const [color, setColor] = useState<Stroke["ink"]>("red");
  const text = useDeferredValue(doc.text);
  const look = useDeferredValue(doc.look);
  const { pages, missing } = useMemo(() => write(text, look, hand), [text, look, hand]);
  // a page with pen lines or boxes stays when the text gets shorter
  const count = Math.max(
    pages.length,
    ...doc.strokes.map((stroke) => stroke.page + 1),
    ...doc.boxes.map((box) => box.page + 1),
  );
  const empty = useMemo(() => write("", look).pages[0] ?? "", [look]);
  const size = pageOf(look);
  const [zoom, setZoom] = useState(100);
  const [placing, setPlacing] = useState(false);
  const [picked, setPicked] = useState("");
  const box = doc.boxes.find((b) => b.id === picked);
  /** the page as it is taken out: text, boxes and pen lines */
  const composed = (page: number) =>
    withStrokes(
      withBoxes(
        pages[page] ?? empty,
        doc.boxes.filter((b) => b.page === page),
        look,
        hand,
      ),
      doc.strokes.filter((stroke) => stroke.page === page),
    );
  const move = (id: string, x: number, y: number) => {
    const inside = (n: number, max: number) => Math.round(Math.min(max - 24, Math.max(0, n)));
    onBoxes(
      doc.boxes.map((b) =>
        b.id === id ? { ...b, x: inside(x, size.width), y: inside(y, size.height) } : b,
      ),
    );
  };
  const drag = (e: PointerEvent<HTMLButtonElement>, b: Box) => {
    const handle = e.currentTarget;
    const scale = size.width / (handle.parentElement?.getBoundingClientRect().width || size.width);
    const [fromX, fromY] = [e.clientX, e.clientY];
    handle.setPointerCapture(e.pointerId);
    // the handle follows the finger; the writing is moved once, on letting go
    handle.onpointermove = (at) => {
      handle.style.translate = `${at.clientX - fromX}px ${at.clientY - fromY}px`;
    };
    handle.onpointerup = handle.onpointercancel = (at) => {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
      handle.style.translate = "";
      const [dx, dy] = [(at.clientX - fromX) * scale, (at.clientY - fromY) * scale];
      if (Math.abs(dx) + Math.abs(dy) > 3) move(b.id, b.x + dx, b.y + dy);
    };
  };

  return (
    <section className="gn-desk" aria-label="กระดาษ">
      <div className="gn-tools">
        {tools}
        <Button
          size="sm"
          variant={pen ? "default" : "outline"}
          aria-pressed={pen}
          onClick={() => {
            setPen(!pen);
            setPlacing(false);
          }}
        >
          {pen ? "ปิดปากกา" : "เปิดปากกา"}
        </Button>
        {pen && <Choice legend="สีปากกา" value={color} options={INK_NAMES} onChange={setColor} />}
        {doc.strokes.length > 0 && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onStrokes(doc.strokes.slice(0, -1));
              }}
            >
              ลบเส้นล่าสุด
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onStrokes([], "ลบเส้นปากกาทั้งหมดแล้ว");
              }}
            >
              ลบเส้นทั้งหมด
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant={placing ? "default" : "outline"}
          aria-pressed={placing}
          disabled={doc.boxes.length >= MAX_BOXES}
          onClick={() => {
            setPlacing(!placing);
            setPen(false);
          }}
        >
          เพิ่มกล่องข้อความ
        </Button>
        <label className="gn-zoom">
          ซูม
          <select
            value={zoom}
            onChange={(e) => {
              setZoom(Number(e.target.value));
            }}
          >
            {ZOOMS.map((percent) => (
              <option key={percent} value={percent}>
                {percent}%
              </option>
            ))}
          </select>
        </label>
        <Dialog label="ส่งออก">
          <Export count={count} composed={composed} size={size} onMessage={onMessage} />
        </Dialog>
        <Button
          size="sm"
          variant="outline"
          className="gn-print"
          onClick={() => {
            window.print();
          }}
        >
          พิมพ์หรือเก็บเป็น PDF
        </Button>
      </div>
      {box && (
        <div className="gn-box-edit">
          <label>
            ข้อความในกล่อง
            <textarea
              // a new box is ready to type in
              autoFocus
              key={box.id}
              value={box.text}
              maxLength={MAX_BOX_TEXT}
              spellCheck={false}
              onChange={(e) => {
                onBoxes(doc.boxes.map((b) => (b === box ? { ...b, text: e.target.value } : b)));
              }}
            />
          </label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setPicked("");
              onBoxes(
                doc.boxes.filter((b) => b !== box),
                "ลบกล่องข้อความแล้ว",
              );
            }}
          >
            ลบกล่อง
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setPicked("");
            }}
          >
            เสร็จแล้ว
          </Button>
        </div>
      )}
      {look.landscape && <style>{"@page { size: A4 landscape; }"}</style>}
      {missing.length > 0 && (
        <p role="status" className="gn-note">
          ยังเขียนตัวนี้ไม่ได้ จึงข้ามไป: {missing.slice(0, 20).join(" ")}
        </p>
      )}
      <div className="gn-sheets">
        {Array.from({ length: count }, (_, page) => {
          const svg = pages[page] ?? empty;
          const strokes = doc.strokes.filter((stroke) => stroke.page === page);
          const boxes = doc.boxes.filter((b) => b.page === page);
          const label = `หน้า ${page + 1}`;
          return (
            <article
              key={page}
              className="gn-sheet"
              aria-label={label}
              style={{
                width: `${(size.width * zoom) / 100}px`,
                maxWidth: zoom > 100 ? "none" : "100%",
              }}
            >
              <div className="gn-paper" style={{ aspectRatio: `${size.width} / ${size.height}` }}>
                <Page svg={boxes.length ? withBoxes(svg, boxes, look, hand) : svg} />
                <Ink
                  box={[0, 0, size.width, size.height]}
                  step={1.5}
                  width={PEN}
                  color={INKS[color]}
                  label={pen ? `${label} เขียนด้วยปากกาได้` : `${label} ลายมือของข้อความที่พิมพ์`}
                  className="gn-pen"
                  onLine={
                    pen
                      ? (d) => {
                          onStrokes([...doc.strokes, { page, ink: color, d }]);
                        }
                      : undefined
                  }
                >
                  {strokes.map((stroke, i) => (
                    <path
                      key={i}
                      d={stroke.d}
                      fill="none"
                      stroke={INKS[stroke.ink]}
                      strokeWidth={PEN}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </Ink>
                {placing && (
                  <button
                    type="button"
                    className="gn-place"
                    aria-label={`วางกล่องบน${label}`}
                    onClick={(e) => {
                      const area = e.currentTarget.getBoundingClientRect();
                      // the keyboard has no place of its own: the middle of the page
                      const [x, y] = e.detail
                        ? [
                            ((e.clientX - area.left) / area.width) * size.width,
                            ((e.clientY - area.top) / area.height) * size.height,
                          ]
                        : [size.width / 3, size.height / 3];
                      const id = crypto.randomUUID();
                      setPlacing(false);
                      setPicked(id);
                      onBoxes([
                        ...doc.boxes,
                        { id, page, x: Math.round(x), y: Math.round(y), text: "" },
                      ]);
                    }}
                  />
                )}
                {!pen &&
                  !placing &&
                  boxes.map((b, i) => (
                    <button
                      key={b.id}
                      type="button"
                      className="gn-box"
                      aria-label={`กล่องข้อความ ${i + 1} ของ${label} ลากหรือกดลูกศรเพื่อย้าย`}
                      aria-pressed={b.id === picked}
                      style={{
                        left: `${(b.x / size.width) * 100}%`,
                        top: `${(b.y / size.height) * 100}%`,
                        width: `${(BOX_WIDTH / size.width) * 100}%`,
                      }}
                      onClick={() => {
                        setPicked(b.id);
                      }}
                      onPointerDown={(e) => {
                        drag(e, b);
                      }}
                      onKeyDown={(e) => {
                        const step = MOVES[e.key];
                        if (!step) return;
                        e.preventDefault();
                        move(b.id, b.x + step[0], b.y + step[1]);
                      }}
                    />
                  ))}
              </div>
              <footer>
                <span>
                  {label} จาก {count}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`เก็บ${label}เป็น PNG`}
                  onClick={() => {
                    toPng(composed(page), size).then(
                      (blob) => {
                        download(blob, `${NAME}-${page + 1}.png`);
                      },
                      () => {
                        onMessage({ text: "ทำไฟล์ PNG ไม่สำเร็จ ลองเก็บเป็น SVG แทน" });
                      },
                    );
                  }}
                >
                  PNG
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`เก็บ${label}เป็น SVG`}
                  onClick={() => {
                    download(
                      new Blob([composed(page)], { type: "image/svg+xml" }),
                      `${NAME}-${page + 1}.svg`,
                    );
                  }}
                >
                  SVG
                </Button>
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** Which pages to take, and as what. */
function Export({
  count,
  composed,
  size,
  onMessage,
}: {
  count: number;
  composed: (page: number) => string;
  size: { width: number; height: number };
  onMessage: (message: Message) => void;
}) {
  const [format, setFormat] = useState<"pdf" | "png">("pdf");
  const [skipped, setSkipped] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const chosen = Array.from({ length: count }, (_, page) => page).filter(
    (page) => !skipped.includes(page),
  );

  async function save() {
    setBusy(true);
    try {
      if (format === "pdf") {
        download(await toPdf(chosen.map(composed), size), `${NAME}.pdf`);
      } else {
        for (const page of chosen) {
          download(await toPng(composed(page), size), `${NAME}-${page + 1}.png`);
        }
      }
    } catch {
      onMessage({ text: "ทำไฟล์ไม่สำเร็จ ลองเลือกให้น้อยหน้าลง" });
    }
    setBusy(false);
  }

  return (
    <>
      <Choice
        legend="ชนิดไฟล์"
        value={format}
        options={[
          { value: "pdf", label: "PDF" },
          { value: "png", label: "PNG" },
        ]}
        onChange={setFormat}
      />
      <fieldset className="gn-pages">
        <legend>หน้าที่ต้องการ</legend>
        {Array.from({ length: count }, (_, page) => (
          <label key={page} className="gn-check">
            <input
              type="checkbox"
              checked={!skipped.includes(page)}
              onChange={(e) => {
                setSkipped(
                  e.target.checked ? skipped.filter((n) => n !== page) : [...skipped, page],
                );
              }}
            />
            หน้า {page + 1}
          </label>
        ))}
      </fieldset>
      <Button size="sm" disabled={busy || !chosen.length} onClick={() => void save()}>
        {busy ? "กำลังทำไฟล์" : "ดาวน์โหลด"}
      </Button>
    </>
  );
}
