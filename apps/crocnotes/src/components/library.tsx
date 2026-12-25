import { tr } from "../lib/lang";
/** Everything kept in this browser: handwriting sets, documents and the trash. */
import { Button } from "@empire/ui";
import { Archive, Clock, Copy, FileText, Files, PenLine, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { MAX_TEXT, newDoc, titleOf, type Doc } from "@/lib/doc";
import { liveDocs, MAX_DOCS, type Shelf } from "@/lib/docs";
import {
  addSet,
  blend,
  liveSets,
  MAX_SETS,
  newSet,
  nextName,
  putSet,
  trashSet,
  type Hands,
  type HandSet,
} from "@/lib/hands";
import { LETTERS, type Hand } from "@/lib/ink";
import { toHand } from "@/lib/pen";
import { daysLeft, KEEP_DAYS, mark } from "@/lib/trash";
import { fontHand } from "@/lib/font";
import { F0nt, FONT_FILES } from "./f0nt";
import { Folders } from "./folders";
import { Invent } from "./invent";
import { Strip } from "./strip";
import { Dialog, FileButton, Notice, type Message } from "./controls";

const TABS = [
  ["fonts", tr("คลังฟอนต์", "Fonts"), PenLine],
  ["docs", tr("คลังเอกสาร", "Documents"), Files],
  ["trash", tr("ถังขยะ", "Trash"), Trash2],
] as const;
type Tab = (typeof TABS)[number][0];

const LOOK = { ...newDoc().look, size: 44 };

/** What a set looks like on paper; pale while nothing in it is written yet. */
function Specimen({ set }: { set: HandSet }) {
  const hand = useMemo(() => blend({ sets: [set], active: set.id }), [set]);
  const doc = useMemo(
    () => ({ text: tr("สวัสดี นี่คือลายมือของฉัน", "Hello, this is my writing"), look: LOOK }),
    [],
  );
  return <Strip doc={doc} hand={hand} height={200} faint={!Object.keys(hand).length} />;
}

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
  const docs = liveDocs(shelf);
  const hand = useMemo(() => blend(hands), [hands]);
  const goneSets = hands.sets.filter((set) => set.deletedAt !== null);
  const goneDocs = shelf.docs.filter((doc) => doc.deletedAt !== null);
  const gone = goneSets.length + goneDocs.length;
  const count = { fonts: sets.length, docs: docs.length, trash: gone };
  const fullSets = sets.length >= MAX_SETS;
  const fullDocs = docs.length >= MAX_DOCS;

  const create = (set: HandSet) => {
    onHands(addSet(hands, set));
  };
  const importFont = (files: File[]) => {
    const [file] = files;
    if (!file) return;
    if (fullSets) {
      setMessage({
        text: tr(
          `มีชุดลายมือครบ ${MAX_SETS} ชุดแล้ว ลบสักชุดก่อน`,
          `You already have ${MAX_SETS} sets. Delete one first`,
        ),
      });
      return;
    }
    setMessage({ text: tr(`กำลังแปลง ${file.name}`, `Converting ${file.name}`) });
    // one at a time: every conversion registers its font under the same family name
    const read = async () => {
      const hands: Hand[] = [];
      for (const each of files) hands.push(await fontHand(each).catch((): Hand => ({})));
      return hands;
    };
    void read().then((hands) => {
      // the first font wins; the rest only fill what it lacks
      const hand = hands.reduce<Hand>((all, next) => ({ ...next, ...all }), {});
      const lacking = LETTERS.filter((char) => !hand[char]).length;
      const name = file.name.replace(/\.[^.]+$/, "").slice(0, 40);
      if (Object.keys(hand).length) {
        create({ ...newSet(name, hand), font: true });
        setMessage({
          text: tr(
            `เพิ่มฟอนต์ ${name} แล้ว เปิดสตูดิโอพิมพ์ได้เลย` +
              (lacking ? ` (ขาด ${lacking} ตัว ใช้ลายมือตั้งต้นแทน)` : ""),
            `Added ${name}. Open the studio and type` +
              (lacking ? ` (${lacking} letters missing, the built-in hand writes them)` : ""),
          ),
        });
      } else
        setMessage({
          text: tr(
            `${file.name} ไม่ใช่ไฟล์ฟอนต์ที่เปิดได้`,
            `${file.name} is not a font that can be opened`,
          ),
        });
    });
  };
  const importHand = (file: File) => {
    if (!/\.json$/i.test(file.name)) {
      importFont([file]);
      return;
    }
    void file
      .text()
      .then((text) => toHand(JSON.parse(text)))
      .catch(() => ({}))
      .then((hand) => {
        if (Object.keys(hand).length) create(newSet(nextName(hands), hand));
        else
          setMessage({
            text: tr(
              `${file.name} ไม่มีลายมือที่เปิดได้`,
              `${file.name} has no handwriting that can be opened`,
            ),
          });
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
          {tr("คลัง", "Library")} <Archive size={24} strokeWidth={1.5} aria-hidden />
        </h1>
        <div className="gn-pills" role="group" aria-label={tr("ประเภท", "Type")}>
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
              accept={tab === "fonts" ? `.json,application/json,${FONT_FILES}` : ".txt,text/plain"}
              onFile={tab === "fonts" ? importHand : importDoc}
            >
              {tr("นำเข้า", "Import")}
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
              {tab === "fonts"
                ? tr("สร้างฟอนต์ใหม่", "New font")
                : tr("เพิ่มเอกสาร", "Add document")}
            </Button>
            {tab === "fonts" && (
              <F0nt
                onFiles={importFont}
                message={message}
                onClose={() => {
                  setMessage(null);
                }}
              />
            )}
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
        <ul className="gn-cards gn-sets">
          <li className="gn-invent-cell">
            <Invent hands={hands} onHands={onHands} />
          </li>
          {sets.map((set) => {
            const done = Object.keys(set.hand).length;
            const share = Math.round((done / LETTERS.length) * 100);
            return (
              <li key={set.id}>
                <Specimen set={set} />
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
                        aria-label={tr("ชื่อชุดลายมือ", "Handwriting set name")}
                        defaultValue={set.name}
                        maxLength={40}
                        ref={(node) => node?.focus()}
                      />
                      <Button size="sm" type="submit">
                        {tr("ตกลง", "OK")}
                      </Button>
                    </form>
                  ) : (
                    <h2>{set.name}</h2>
                  )}
                  <button
                    type="button"
                    aria-label={tr(`เปลี่ยนชื่อ ${set.name}`, `Rename ${set.name}`)}
                    onClick={() => {
                      setNaming(set.id);
                    }}
                  >
                    <Pencil size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={tr(`ทำสำเนา ${set.name}`, `Duplicate ${set.name}`)}
                    disabled={fullSets}
                    onClick={() => {
                      create({
                        ...newSet(
                          tr(`${set.name} สำเนา`, `${set.name} copy`).slice(0, 40),
                          set.hand,
                        ),
                        ...(set.writer ? { writer: set.writer } : {}),
                      });
                    }}
                  >
                    <Copy size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={tr(`ลบ ${set.name}`, `Delete ${set.name}`)}
                    onClick={() => {
                      onHands(trashSet(hands, set.id));
                      setMessage({
                        text: tr(`ย้าย ${set.name} ไปถังขยะแล้ว`, `Moved ${set.name} to trash`),
                        undo: () => {
                          onHands(hands);
                        },
                      });
                    }}
                  >
                    <Trash2 size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                </div>
                {set.writer ? (
                  <p>
                    {tr(
                      `จระเข้คิดให้ครบทุกตัว เขียนเอง ${done} ตัว`,
                      `Invented by the crocodile, ${done} written by you`,
                    )}
                  </p>
                ) : (
                  <>
                    <p>
                      {done} / {LETTERS.length} {tr("อักขระ (", "Characters (")}
                      {share}%)
                    </p>
                    <progress
                      value={done}
                      max={LETTERS.length}
                      aria-label={tr(`เขียนแล้ว ${share}%`, `${share}% written`)}
                    />
                  </>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onWrite(set.id);
                  }}
                >
                  <PenLine size={16} aria-hidden />

                  {tr("เปิดเขียน", "Open to write")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {tab === "docs" && (
        <Folders
          shelf={shelf}
          hand={hand}
          onShelf={onShelf}
          onOpen={onOpen}
          onAdd={onAdd}
          onTrashed={() => {
            setMessage({
              text: tr("ย้ายเอกสารไปถังขยะแล้ว", "Moved the document to trash"),
              undo: () => {
                onShelf(shelf);
              },
            });
          }}
        />
      )}

      {tab === "trash" && (
        <>
          <p className="gn-info">
            <Clock size={16} strokeWidth={1.5} aria-hidden />
            {tr(
              "ของในถังขยะจะถูกลบถาวรเองหลังครบ",
              "Items in the trash are deleted for good after",
            )}{" "}
            {KEEP_DAYS} {tr("วัน", "days")}
          </p>
          {!gone && (
            <p className="gn-empty">
              <FileText size={28} strokeWidth={1.5} aria-hidden />
              {tr("ถังขยะว่าง", "The trash is empty")}
            </p>
          )}
          <ul className="gn-cards">
            {goneSets.map((set) => (
              <li key={set.id}>
                <h2>{set.name}</h2>
                <p>
                  {tr("ชุดลายมือ · เหลือ", "Handwriting set · left:")}{" "}
                  {daysLeft(set.deletedAt ?? 0)} {tr("วัน", "days")}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={fullSets}
                  onClick={() => {
                    onHands({ ...hands, sets: mark(hands.sets, set.id, null) });
                  }}
                >
                  {tr("กู้คืน", "Restore")}
                </Button>
              </li>
            ))}
            {goneDocs.map((doc) => (
              <li key={doc.id}>
                <h2>{titleOf(doc)}</h2>
                <p>
                  {tr("เอกสาร · เหลือ", "Document · left:")} {daysLeft(doc.deletedAt ?? 0)}{" "}
                  {tr("วัน", "days")}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={fullDocs}
                  onClick={() => {
                    onShelf({ ...shelf, docs: mark(shelf.docs, doc.id, null) });
                  }}
                >
                  {tr("กู้คืน", "Restore")}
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
      icon={<PenLine size={16} aria-hidden />}
      label={tr(
        `ลายมือ ${current.length || sets.length} ชุด`,
        `${current.length || sets.length} handwriting ${(current.length || sets.length) === 1 ? "set" : "sets"}`,
      )}
      title={tr("ลายมือในเอกสารนี้", "Handwriting in this document")}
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
          {tr("ใช้ทุกชุด", "Use all sets")}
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
            <small>
              {Object.keys(set.hand).length} {tr("ตัว", "letters")}
            </small>
          </label>
        ))}
        <p className="gn-note">
          {tr("เลือกแล้ว", "selected")} {draft.length || sets.length} {tr("ชุด", "sets")}
        </p>
        <Button
          size="sm"
          type="submit"
          onClick={() => {
            onChange(draft);
          }}
        >
          {tr("ใช้ลายมือนี้", "Use this handwriting")}
        </Button>
      </form>
    </Dialog>
  );
}
