/** Version history: saved by itself while writing, and any version can be brought back. */
import { History as HistoryIcon } from "lucide-react";
import { Button } from "@empire/ui";
import { useEffect } from "react";
import type { Doc } from "@/lib/doc";
import { lang, tr } from "@/lib/lang";
import { useStored } from "@/lib/stored";
import { changes, EVERY, record, toVersions } from "@/lib/versions";
import { Dialog } from "./controls";

const moment = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function History({ doc, onRestore }: { doc: Doc; onRestore: (doc: Doc) => void }) {
  const [all, setAll, failed] = useStored("crocnotes-versions", toVersions);
  const mine = all.filter((v) => v.id === doc.id);
  const last = mine.at(-1);

  // the first version is kept at once, later ones when typing rests and two minutes have passed
  useEffect(() => {
    const wait = last ? Math.max(4000, last.at + EVERY - Date.now()) : 0;
    const timer = setTimeout(() => {
      const next = record(all, doc, Date.now());
      if (next !== all) setAll(next);
    }, wait);
    return () => {
      clearTimeout(timer);
    };
  });

  return (
    <Dialog
      label={tr("ประวัติ", "History")}
      icon={<HistoryIcon size={16} aria-hidden />}
      title={tr("ประวัติการแก้ไข", "Version history")}
    >
      {failed && (
        <p role="alert" className="gn-error">
          {tr("พื้นที่เต็ม เก็บประวัติเพิ่มไม่ได้", "Storage is full. No more versions are kept")}
        </p>
      )}
      <ol className="gn-versions">
        {mine
          .map((version, i) => (
            <li key={version.at}>
              <span>
                <time dateTime={new Date(version.at).toISOString()}>
                  {moment.format(version.at)}
                </time>
                <small>{changes(mine[i - 1]?.data, version.data)}</small>
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  // what is on the page now is kept first, so restoring can be undone
                  setAll(record(all, doc, Date.now()));
                  onRestore({ ...doc, ...version.data });
                }}
              >
                {tr("กู้คืน", "Restore")}
              </Button>
            </li>
          ))
          .reverse()}
      </ol>
    </Dialog>
  );
}
