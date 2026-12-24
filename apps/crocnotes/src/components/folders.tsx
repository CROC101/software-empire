/** The documents shelf: folders, and a menu on every document by right click or its button. */
import { Button } from "@empire/ui";
import { Ellipsis, Files, Folder, FolderPlus, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { newDoc, titleOf, type Doc } from "@/lib/doc";
import {
  foldersOf,
  liveDocs,
  MAX_DOCS,
  MAX_FOLDERS,
  moveDocs,
  trashDoc,
  type Shelf,
} from "@/lib/docs";
import type { Hand } from "@/lib/ink";
import { lang, tr } from "@/lib/lang";
import { useStored } from "@/lib/stored";
import { ContextMenu } from "./desk";
import { Strip } from "./strip";

const day = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "th-TH", { dateStyle: "medium" });

export function Folders({
  shelf,
  hand,
  onShelf,
  onOpen,
  onAdd,
  onTrashed,
}: {
  shelf: Shelf;
  hand: Hand;
  onShelf: (next: Shelf) => void;
  onOpen: (docId: string) => void;
  onAdd: (doc: Doc) => void;
  onTrashed: () => void;
}) {
  // shortcut: an empty folder is remembered on this device only. A filed document syncs its folder
  const [made, setMade] = useStored("crocnotes-folders", (raw) =>
    Array.isArray(raw) ? raw.filter((name) => typeof name === "string") : [],
  );
  const [here, setHere] = useState("");
  const [typing, setTyping] = useState<"new" | "rename" | null>(null);
  const [draft, setDraft] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number; doc: Doc } | null>(null);
  const folders = foldersOf(shelf, made);
  const folder = folders.includes(here) ? here : "";
  const all = liveDocs(shelf).sort((a, b) => b.updatedAt - a.updatedAt);
  const docs = folder ? all.filter((doc) => doc.folder === folder) : all;
  const full = all.length >= MAX_DOCS;

  const type = (kind: "new" | "rename") => {
    setTyping(kind);
    setDraft(kind === "rename" ? folder : "");
  };
  const name = () => {
    const next = draft.trim().slice(0, 40);
    setTyping(null);
    if (!next) return;
    const kept = made.filter((each) => typing !== "rename" || each !== folder);
    setMade([...new Set([...kept, next])]);
    if (typing === "rename") onShelf(moveDocs(shelf, (doc) => doc.folder === folder, next));
    setHere(next);
  };
  const removeFolder = () => {
    setMade(made.filter((each) => each !== folder));
    onShelf(moveDocs(shelf, (doc) => doc.folder === folder, ""));
    setHere("");
  };
  const copy = (doc: Doc) =>
    newDoc({ ...doc, id: crypto.randomUUID(), title: titleOf(doc), updatedAt: Date.now() });
  const remove = (doc: Doc) => {
    onShelf(trashDoc(shelf, doc.id));
    onTrashed();
  };

  return (
    <>
      <div className="gn-pills" role="group" aria-label={tr("โฟลเดอร์", "Folders")}>
        {["", ...folders].map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={each === folder}
            onClick={() => {
              setHere(each);
              setTyping(null);
            }}
          >
            {each ? <Folder aria-hidden size={16} /> : <Files aria-hidden size={16} />}
            {each || tr("ทั้งหมด", "All")} (
            {each ? all.filter((doc) => doc.folder === each).length : all.length})
          </button>
        ))}
        <button
          type="button"
          disabled={folders.length >= MAX_FOLDERS}
          onClick={() => {
            type("new");
          }}
        >
          <FolderPlus aria-hidden size={16} />
          {tr("โฟลเดอร์ใหม่", "New folder")}
        </button>
      </div>
      {typing && (
        <form
          className="gn-row"
          onSubmit={(e) => {
            e.preventDefault();
            name();
          }}
        >
          <input
            className="gn-folder-name"
            aria-label={tr("ชื่อโฟลเดอร์", "Folder name")}
            placeholder={tr("ชื่อโฟลเดอร์", "Folder name")}
            maxLength={40}
            autoFocus
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
            }}
          />
          <Button size="sm" type="submit">
            {tr("ตกลง", "OK")}
          </Button>
        </form>
      )}
      {folder && !typing && (
        <div className="gn-row">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              type("rename");
            }}
          >
            <Pencil aria-hidden size={16} />
            {tr("เปลี่ยนชื่อโฟลเดอร์", "Rename folder")}
          </Button>
          <Button size="sm" variant="ghost" onClick={removeFolder}>
            <Trash2 aria-hidden size={16} />
            {tr("ลบโฟลเดอร์ (เอกสารยังอยู่)", "Remove folder (keeps documents)")}
          </Button>
        </div>
      )}
      <ul className="gn-cards">
        {docs.map((doc) => (
          <li
            key={doc.id}
            className="gn-doc-card"
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ x: e.clientX, y: e.clientY, doc });
            }}
          >
            <button
              type="button"
              className="gn-doc-face"
              onClick={() => {
                onOpen(doc.id);
              }}
            >
              <Strip doc={doc} hand={hand} height={760} />
              <strong>{titleOf(doc)}</strong>
              <time dateTime={new Date(doc.updatedAt).toISOString()}>
                {day.format(doc.updatedAt)}
              </time>
            </button>
            <div className="gn-doc-tools">
              <button
                type="button"
                aria-haspopup="menu"
                aria-label={tr(`เมนูของ ${titleOf(doc)}`, `Menu for ${titleOf(doc)}`)}
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  setMenu({ x: box.left, y: box.bottom, doc });
                }}
              >
                <Ellipsis size={16} strokeWidth={1.5} aria-hidden />
              </button>
              <button
                type="button"
                aria-label={tr(`ลบ ${titleOf(doc)}`, `Delete ${titleOf(doc)}`)}
                onClick={() => {
                  remove(doc);
                }}
              >
                <Trash2 size={16} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {folder && !docs.length && (
        <p className="gn-empty">
          {tr(
            "โฟลเดอร์ว่าง กดเมนูบนเอกสารเพื่อย้ายเข้ามา",
            "Empty. Use a document's menu to move it here",
          )}
        </p>
      )}
      {menu && (
        <ContextMenu
          at={menu}
          onClose={() => {
            setMenu(null);
          }}
          items={[
            { label: tr("เปิด", "Open"), run: () => onOpen(menu.doc.id) },
            { label: tr("ทำสำเนา", "Duplicate"), disabled: full, run: () => onAdd(copy(menu.doc)) },
            ...folders
              .filter((each) => each !== menu.doc.folder)
              .map((each) => ({
                label: tr(`ย้ายไป ${each}`, `Move to ${each}`),
                run: () => onShelf(moveDocs(shelf, (doc) => doc.id === menu.doc.id, each)),
              })),
            ...(menu.doc.folder
              ? [
                  {
                    label: tr("นำออกจากโฟลเดอร์", "Take out of folder"),
                    run: () => onShelf(moveDocs(shelf, (doc) => doc.id === menu.doc.id, "")),
                  },
                ]
              : []),
            { label: tr("ลบ", "Delete"), run: () => remove(menu.doc) },
          ]}
        />
      )}
    </>
  );
}
