/** Everything kept in this browser: handwriting sets, documents and the trash. */
import { Button } from "@empire/ui";
import { Archive, Clock, Copy, FileText, Files, PenLine, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { MAX_TEXT, newDoc, titleOf, type Doc } from "@/lib/doc";
import { liveDocs, MAX_DOCS, trashDoc, type Shelf } from "@/lib/docs";
import {
  addSet,
  liveSets,
  MAX_SETS,
  newSet,
  nextName,
  putSet,
  trashSet,
  type Hands,
  type HandSet,
} from "@/lib/hands";
import { LETTERS } from "@/lib/ink";
import { toHand } from "@/lib/pen";
import { daysLeft, KEEP_DAYS, mark } from "@/lib/trash";
import { Dialog, FileButton, Notice, type Message } from "./controls";

const day = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium" });

const TABS = [
  ["fonts", "คลังฟอนต์", PenLine],
  ["docs", "คลังเอกสาร", Files],
  ["trash", "ถังขยะ", Trash2],
] as const;
type Tab = (typeof TABS)[number][0];

export default function Library({
  shelf,
  hands,
  onShelf,
  onHands,
  onOpen,
  onAdd,
  onWrite,
}: {
  shelf: Shelf;
  hands: Hands;
  onShelf: (next: Shelf) => void;
  onHands: (next: Hands) => void;
  onOpen: (docId: string) => void;
  onAdd: (doc: Doc) => void;
  onWrite: (setId: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("fonts");
  const [naming, setNaming] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const sets = liveSets(hands);
  const docs = liveDocs(shelf).sort((a, b) => b.updatedAt - a.updatedAt);
  const goneSets = hands.sets.filter((set) => set.deletedAt !== null);
  const goneDocs = shelf.docs.filter((doc) => doc.deletedAt !== null);
  const gone = goneSets.length + goneDocs.length;
  const count = { fonts: sets.length, docs: docs.length, trash: gone };
  const fullSets = sets.length >= MAX_SETS;
  const fullDocs = docs.length >= MAX_DOCS;

  const create = (set: HandSet) => {
    onHands(addSet(hands, set));
  };
  const importHand = (file: File) => {
    void file
      .text()
      .then((text) => toHand(JSON.parse(text)))
      .catch(() => ({}))
      .then((hand) => {
        if (Object.keys(hand).length) create(newSet(nextName(hands), hand));
        else setMessage({ text: `${file.name} ไม่มีลายมือที่เปิดได้` });
      });
  };
  const importDoc = (file: File) => {
    void file.text().then((text) => {
      onAdd(newDoc({ title: file.name.replace(/\.[^.]+$/, ""), text: text.slice(0, MAX_TEXT) }));
    });
  };

  return (
    <div className="gn-library">
      <div className="gn-library-top">
        <h1>
          คลัง <Archive size={24} strokeWidth={1.5} aria-hidden />
        </h1>
        <div className="gn-pills" role="group" aria-label="ประเภท">
          {TABS.map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === tab}
              onClick={() => {
                setTab(key);
              }}
            >
              <Icon size={14} strokeWidth={1.5} aria-hidden />
              {label} ({count[key]})
            </button>
          ))}
        </div>
        {tab !== "trash" && (
          <div className="gn-row">
            <FileButton
              accept={tab === "fonts" ? ".json,application/json" : ".txt,text/plain"}
              onFile={tab === "fonts" ? importHand : importDoc}
            >
              นำเข้า
            </FileButton>
            <Button
              size="sm"
              disabled={tab === "fonts" ? fullSets : fullDocs}
              onClick={() => {
                if (tab === "fonts") create(newSet(nextName(hands)));
                else onAdd(newDoc());
              }}
            >
              <Plus size={16} strokeWidth={1.5} aria-hidden />
              {tab === "fonts" ? "สร้างฟอนต์ใหม่" : "เพิ่มเอกสาร"}
            </Button>
          </div>
        )}
      </div>

      <Notice
        message={message}
        onClose={() => {
          setMessage(null);
        }}
      />

      {tab === "fonts" && (
        <ul className="gn-cards">
          {sets.map((set) => {
            const done = Object.keys(set.hand).length;
            const share = Math.round((done / LETTERS.length) * 100);
            return (
              <li key={set.id}>
                <div className="gn-card-head">
                  {naming === set.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const field = e.currentTarget.elements.namedItem(
                          "name",
                        ) as HTMLInputElement;
                        const name = field.value.trim();
                        if (name) onHands(putSet(hands, { ...set, name: name.slice(0, 40) }));
                        setNaming("");
                      }}
                    >
                      <input
                        name="name"
                        aria-label="ชื่อชุดลายมือ"
                        defaultValue={set.name}
                        maxLength={40}
                        ref={(node) => node?.focus()}
                      />
                      <Button size="sm" type="submit">
                        ตกลง
                      </Button>
                    </form>
                  ) : (
                    <h2>{set.name}</h2>
                  )}
                  <button
                    type="button"
                    aria-label={`เปลี่ยนชื่อ ${set.name}`}
                    onClick={() => {
                      setNaming(set.id);
                    }}
                  >
                    <Pencil size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`ทำสำเนา ${set.name}`}
                    disabled={fullSets}
                    onClick={() => {
                      create(newSet(`${set.name} สำเนา`.slice(0, 40), set.hand));
                    }}
                  >
                    <Copy size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`ลบ ${set.name}`}
                    onClick={() => {
                      onHands(trashSet(hands, set.id));
                      setMessage({
                        text: `ย้าย ${set.name} ไปถังขยะแล้ว`,
                        undo: () => {
                          onHands(hands);
                        },
                      });
                    }}
                  >
                    <Trash2 size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                </div>
                <p>
                  {done} / {LETTERS.length} อักขระ ({share}%)
                </p>
                <progress value={done} max={LETTERS.length} aria-label={`เขียนแล้ว ${share}%`} />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onWrite(set.id);
                  }}
                >
                  เปิดเขียน
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {tab === "docs" && (
        <ul className="gn-cards">
          {docs.map((doc) => (
            <li key={doc.id} className="gn-doc-card">
              <button
                type="button"
                className="gn-doc-face"
                onClick={() => {
                  onOpen(doc.id);
                }}
              >
                <span aria-hidden>{doc.text.slice(0, 160)}</span>
                <strong>{titleOf(doc)}</strong>
                <time dateTime={new Date(doc.updatedAt).toISOString()}>
                  {day.format(doc.updatedAt)}
                </time>
              </button>
              <button
                type="button"
                aria-label={`ลบ ${titleOf(doc)}`}
                onClick={() => {
                  onShelf(trashDoc(shelf, doc.id));
                  setMessage({
                    text: "ย้ายเอกสารไปถังขยะแล้ว",
                    undo: () => {
                      onShelf(shelf);
                    },
                  });
                }}
              >
                <Trash2 size={16} strokeWidth={1.5} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {tab === "trash" && (
        <>
          <p className="gn-info">
            <Clock size={16} strokeWidth={1.5} aria-hidden />
            ของในถังขยะจะถูกลบถาวรเองหลังครบ {KEEP_DAYS} วัน
          </p>
          {!gone && (
            <p className="gn-empty">
              <FileText size={28} strokeWidth={1.5} aria-hidden />
              ถังขยะว่าง
            </p>
          )}
          <ul className="gn-cards">
            {goneSets.map((set) => (
              <li key={set.id}>
                <h2>{set.name}</h2>
                <p>ชุดลายมือ · เหลือ {daysLeft(set.deletedAt ?? 0)} วัน</p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={fullSets}
                  onClick={() => {
                    onHands({ ...hands, sets: mark(hands.sets, set.id, null) });
                  }}
                >
                  กู้คืน
                </Button>
              </li>
            ))}
            {goneDocs.map((doc) => (
              <li key={doc.id}>
                <h2>{titleOf(doc)}</h2>
                <p>เอกสาร · เหลือ {daysLeft(doc.deletedAt ?? 0)} วัน</p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={fullDocs}
                  onClick={() => {
                    onShelf({ ...shelf, docs: mark(shelf.docs, doc.id, null) });
                  }}
                >
                  กู้คืน
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Which recorded sets this document writes with. None chosen means all of them. */
export function SetPicker({
  hands,
  chosen,
  onChange,
}: {
  hands: Hands;
  chosen: readonly string[];
  onChange: (ids: string[]) => void;
}) {
  const sets = liveSets(hands);
  const current = sets.filter((set) => chosen.includes(set.id)).map((set) => set.id);
  const [draft, setDraft] = useState<string[]>(current);
  return (
    <Dialog
      label={`ลายมือ ${current.length || sets.length} ชุด`}
      title="ลายมือในเอกสารนี้"
      onOpen={() => {
        setDraft(current);
      }}
    >
      <form method="dialog" className="gn-picker">
        <label>
          <input
            type="checkbox"
            checked={!draft.length}
            onChange={() => {
              setDraft(draft.length ? [] : sets.slice(0, 1).map((set) => set.id));
            }}
          />
          ใช้ทุกชุด
        </label>
        {sets.map((set) => (
          <label key={set.id}>
            <input
              type="checkbox"
              checked={!draft.length || draft.includes(set.id)}
              onChange={(e) => {
                const all = draft.length ? draft : sets.map((each) => each.id);
                setDraft(e.target.checked ? [...all, set.id] : all.filter((id) => id !== set.id));
              }}
            />
            {set.name}
            <small>{Object.keys(set.hand).length} ตัว</small>
          </label>
        ))}
        <p className="gn-note">เลือกแล้ว {draft.length || sets.length} ชุด</p>
        <Button
          size="sm"
          type="submit"
          onClick={() => {
            onChange(draft);
          }}
        >
          ใช้ลายมือนี้
        </Button>
      </form>
    </Dialog>
  );
}
