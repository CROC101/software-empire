import { Button } from "@empire/ui";
import { memo, useDeferredValue, useMemo, useState } from "react";
import type { Doc } from "@/lib/doc";
import { INKS, PAGE, write, type Hand } from "@/lib/ink";
import { NAME } from "@/lib/name";
import { download, PEN, toPng, withStrokes, type Stroke } from "@/lib/pen";
import { INK_NAMES } from "@/lib/words";
import { Choice, type Message } from "./controls";
import { Ink } from "./ink";

const PAGE_BOX = [0, 0, PAGE.width, PAGE.height] as const;

/** The markup comes from write(): letters are paths from a fixed list, never the text itself. */
const Page = memo(function Page({ svg }: { svg: string }) {
  return <div aria-hidden className="gn-page" dangerouslySetInnerHTML={{ __html: svg }} />;
});

/** The desk: the pages, the pen on top of them, and ways to take them out. */
export function Paper({
  doc,
  hand,
  onStrokes,
  onMessage,
}: {
  doc: Doc;
  hand: Hand | undefined;
  onStrokes: (strokes: Stroke[], undoText?: string) => void;
  onMessage: (message: Message) => void;
}) {
  const [pen, setPen] = useState(false);
  const [color, setColor] = useState<Stroke["ink"]>("red");
  const text = useDeferredValue(doc.text);
  const look = useDeferredValue(doc.look);
  const { pages, missing } = useMemo(() => write(text, look, hand), [text, look, hand]);
  // a page with pen lines stays when the text gets shorter
  const count = Math.max(pages.length, ...doc.strokes.map((stroke) => stroke.page + 1));
  const empty = useMemo(() => write("", look).pages[0] ?? "", [look]);

  return (
    <section className="gn-desk" aria-label="กระดาษ">
      <div className="gn-tools">
        <Button
          size="sm"
          variant={pen ? "default" : "outline"}
          aria-pressed={pen}
          onClick={() => {
            setPen(!pen);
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
          variant="outline"
          className="gn-print"
          onClick={() => {
            window.print();
          }}
        >
          พิมพ์หรือเก็บเป็น PDF
        </Button>
      </div>
      {missing.length > 0 && (
        <p role="status" className="gn-note">
          ยังเขียนตัวนี้ไม่ได้ จึงข้ามไป: {missing.slice(0, 20).join(" ")}
        </p>
      )}
      <div className="gn-sheets">
        {Array.from({ length: count }, (_, page) => {
          const svg = pages[page] ?? empty;
          const strokes = doc.strokes.filter((stroke) => stroke.page === page);
          const file = () => withStrokes(svg, strokes);
          const label = `หน้า ${page + 1}`;
          return (
            <article key={page} className="gn-sheet" aria-label={label}>
              <div className="gn-paper">
                <Page svg={svg} />
                <Ink
                  box={PAGE_BOX}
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
                    toPng(file()).then(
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
                      new Blob([file()], { type: "image/svg+xml" }),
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
