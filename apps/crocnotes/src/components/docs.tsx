/** The documents: the home page, the library and the tabs above the studio. */
import { Button } from "@empire/ui";
import { FileText, Gift, PenLine, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { MAX_TEXT, newDoc, titleOf, type Doc } from "@/lib/doc";
import { liveDocs, MAX_DOCS, type Shelf } from "@/lib/docs";

const when = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" });
const recent = (shelf: Shelf) => liveDocs(shelf).sort((a, b) => b.updatedAt - a.updatedAt);

function Row({ doc, onOpen }: { doc: Doc; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      className="gn-row-doc"
      onClick={() => {
        onOpen(doc.id);
      }}
    >
      <FileText size={18} strokeWidth={1.5} aria-hidden />
      <span>{titleOf(doc)}</span>
      <time dateTime={new Date(doc.updatedAt).toISOString()}>{when.format(doc.updatedAt)}</time>
    </button>
  );
}

export function Home({
  shelf,
  recorded,
  onOpen,
  onAdd,
  onCard,
  onHand,
}: {
  shelf: Shelf;
  recorded: number;
  onOpen: (id: string) => void;
  onAdd: (doc: Doc) => void;
  onCard: () => void;
  onHand: () => void;
}) {
  const [quick, setQuick] = useState("");
  const full = liveDocs(shelf).length >= MAX_DOCS;
  return (
    <div className="gn-dash">
      <h1>หน้าแรก</h1>
      <button type="button" className="gn-banner" onClick={onCard}>
        <Gift size={24} strokeWidth={1.5} aria-hidden />
        <span>
          <strong>การ์ดคริสต์มาสในลายมือของคุณ</strong>
          เลือกแบบ เขียนคำอวยพร แล้วส่งให้ใครก็ได้
        </span>
      </button>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(newDoc({ text: quick }));
        }}
      >
        <label htmlFor="gn-quick">เขียนด่วน</label>
        <textarea
          id="gn-quick"
          value={quick}
          maxLength={MAX_TEXT}
          onChange={(e) => {
            setQuick(e.target.value);
          }}
        />
        <Button size="sm" type="submit" disabled={full || !quick.trim()}>
          เขียนในสตูดิโอ
        </Button>
      </form>

      <section aria-label="เอกสารล่าสุด">
        <h2>เอกสารล่าสุด</h2>
        {recent(shelf)
          .slice(0, 4)
          .map((doc) => (
            <Row key={doc.id} doc={doc} onOpen={onOpen} />
          ))}
      </section>

      <section aria-label="ลายมือของคุณ">
        <h2>ลายมือของคุณ</h2>
        <p>{recorded ? `บันทึกไว้แล้ว ${recorded} ตัว` : "ยังไม่ได้บันทึกลายมือ"}</p>
        <Button size="sm" variant="outline" onClick={onHand}>
          <PenLine size={16} strokeWidth={1.5} aria-hidden />
          {recorded ? "เขียนเพิ่ม" : "เริ่มเขียนลายมือ"}
        </Button>
      </section>
    </div>
  );
}

export function Library({
  shelf,
  onOpen,
  onAdd,
  onTrash,
  onHand,
}: {
  shelf: Shelf;
  onOpen: (id: string) => void;
  onAdd: (doc: Doc) => void;
  onTrash: (doc: Doc) => void;
  onHand: () => void;
}) {
  return (
    <div className="gn-dash">
      <h1>คลัง</h1>
      <div className="gn-row">
        <Button
          size="sm"
          disabled={liveDocs(shelf).length >= MAX_DOCS}
          onClick={() => {
            onAdd(newDoc());
          }}
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
          เอกสารใหม่
        </Button>
        <Button size="sm" variant="outline" onClick={onHand}>
          ลายมือของฉัน
        </Button>
      </div>
      <ul>
        {recent(shelf).map((doc) => (
          <li key={doc.id}>
            <Row doc={doc} onOpen={onOpen} />
            <Button
              size="sm"
              variant="ghost"
              aria-label={`ลบ ${titleOf(doc)}`}
              onClick={() => {
                onTrash(doc);
              }}
            >
              <Trash2 size={16} strokeWidth={1.5} aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DocBar({
  shelf,
  doc,
  onOpen,
  onAdd,
  onRename,
}: {
  shelf: Shelf;
  doc: Doc;
  onOpen: (id: string) => void;
  onAdd: (doc: Doc) => void;
  onRename: (title: string) => void;
}) {
  return (
    <div className="gn-docs">
      <nav aria-label="เอกสาร">
        {liveDocs(shelf).map((d) => (
          <button
            key={d.id}
            type="button"
            aria-current={d.id === doc.id ? "true" : undefined}
            onClick={() => {
              onOpen(d.id);
            }}
          >
            {titleOf(d)}
          </button>
        ))}
        <button
          type="button"
          aria-label="เอกสารใหม่"
          disabled={liveDocs(shelf).length >= MAX_DOCS}
          onClick={() => {
            onAdd(newDoc());
          }}
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </nav>
      <label>
        <span className="sr-only">ชื่อเอกสาร</span>
        <input
          value={doc.title}
          maxLength={80}
          placeholder={titleOf({ ...doc, title: "" })}
          onChange={(e) => {
            onRename(e.target.value);
          }}
        />
      </label>
    </div>
  );
}
