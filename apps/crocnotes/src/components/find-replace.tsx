import { useState, type ReactNode } from "react";
import { Button } from "@empire/ui";
import { tr } from "../lib/lang";
import { Dialog } from "./controls";

export function FindReplace({
  icon,
  onReplace,
}: {
  icon: ReactNode;
  onReplace: (find: string, to: string) => void;
}) {
  const [find, setFind] = useState("");
  const [to, setTo] = useState("");
  return (
    <Dialog label={tr("ค้นหาและแทนที่", "Find and replace")} icon={icon}>
      <label className="gn-field">
        {tr("ค้นหา", "Find")}
        <input
          value={find}
          onChange={(e) => {
            setFind(e.target.value);
          }}
        />
      </label>
      <label className="gn-field">
        {tr("แทนที่ด้วย", "Replace with")}
        <input
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
          }}
        />
      </label>
      <Button
        size="sm"
        disabled={!find}
        onClick={() => {
          onReplace(find, to);
        }}
      >
        {tr("แทนที่ทั้งหมด", "Replace all")}
      </Button>
    </Dialog>
  );
}
