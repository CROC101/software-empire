/** Choose the picture that becomes the sheet, and how strong it is. */
import { useEffect, useState } from "react";
import { tr } from "@/lib/lang";
import { shrink } from "./look";
import { Finder } from "./scenery";

export function PaperPhoto({
  solid,
  failed,
  onSolid,
  onPhoto,
}: {
  solid: number;
  failed: boolean;
  onSolid: (solid: number) => void;
  onPhoto: (photo: string) => void;
}) {
  const [error, setError] = useState(false);
  async function take(file: File) {
    try {
      onPhoto(await shrink(file));
      setError(false);
    } catch {
      setError(true);
    }
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (!file) return;
      e.preventDefault();
      void take(file);
    };
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("paste", paste);
    };
  });
  return (
    <div
      className="gn-scenery"
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) void take(file);
      }}
    >
      <label className="gn-drop">
        {tr(
          "เลือกรูปกระดาษ ลากมาวาง หรือก๊อปรูปแล้วกด Ctrl+V",
          "Choose a paper picture, drop it here, or copy one and press Ctrl+V",
        )}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void take(file);
            e.target.value = "";
          }}
        />
      </label>
      <label className="gn-slide">
        {tr("ความเข้มของรูป", "Picture strength")}
        <input
          type="range"
          min={10}
          max={100}
          value={solid}
          onChange={(e) => {
            onSolid(Number(e.target.value));
          }}
        />
      </label>
      <Finder topic="paper background texture" />
      {(error || failed) && (
        <p role="alert" className="gn-error">
          {error
            ? tr("เปิดไฟล์นี้ไม่ได้ ลองเป็น JPG หรือ PNG", "Can't open this file. Try a JPG or PNG")
            : tr("รูปใหญ่เกินกว่าจะจำไว้ได้", "Too big to remember")}
        </p>
      )}
    </div>
  );
}
