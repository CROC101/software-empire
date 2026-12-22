import { Button } from "@empire/ui";
import { useState } from "react";

export function CopyBox({ label, text, action }: { label: string; text: string; action: string }) {
  const [copied, setCopied] = useState("");
  return (
    <>
      <textarea readOnly spellCheck={false} aria-label={label} value={text} />
      <Button
        onClick={() => {
          navigator.clipboard.writeText(text).then(
            () => {
              setCopied("คัดลอกแล้ว");
            },
            () => {
              setCopied("คัดลอกไม่ได้ เลือกข้อความแล้วกด Ctrl+C");
            },
          );
        }}
      >
        {action}
      </Button>
      <span role="status" className="vs-note ml-3">
        {copied}
      </span>
    </>
  );
}
