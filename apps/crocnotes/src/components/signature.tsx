/** Sign once with a finger, pen or mouse, then put the signature on any page. */
import { Button } from "@empire/ui";
import { useRef, useState, type PointerEvent } from "react";
import { tr } from "@/lib/lang";

const KEY = "crocnotes.signature";
const [W, H, PAD] = [600, 220, 8];

export type Signature = { src: string; w: number; h: number };

function saved(): Signature | null {
  try {
    const found = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Signature> | null;
    return found?.src?.startsWith("data:image/png;base64,") && found.w && found.h
      ? { src: found.src, w: found.w, h: found.h }
      : null;
  } catch {
    return null;
  }
}

export function SignaturePad({ onUse }: { onUse: (signature: Signature) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  /** the rectangle the ink covers, so that the picture has no empty edges */
  const box = useRef<[number, number, number, number] | null>(null);
  const [mine, setMine] = useState(saved);
  const [drawn, setDrawn] = useState(false);

  function ink(e: PointerEvent<HTMLCanvasElement>, start: boolean) {
    const canvas = e.currentTarget;
    const brush = canvas.getContext("2d");
    if (!brush || (!start && !canvas.hasPointerCapture(e.pointerId))) return;
    const frame = canvas.getBoundingClientRect();
    const x = ((e.clientX - frame.left) / (frame.width || W)) * W;
    const y = ((e.clientY - frame.top) / (frame.height || H)) * H;
    if (start) {
      canvas.setPointerCapture(e.pointerId);
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineCap = brush.lineJoin = "round";
      brush.strokeStyle = "#111827";
      setDrawn(true);
    }
    brush.lineWidth = e.pointerType === "pen" ? 2 + e.pressure * 5 : 4;
    brush.lineTo(x + 0.01, y);
    brush.stroke();
    brush.beginPath();
    brush.moveTo(x, y);
    const [left, top, right, bottom] = box.current ?? [x, y, x, y];
    box.current = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
  }

  function clear() {
    ref.current?.getContext("2d")?.clearRect(0, 0, W, H);
    box.current = null;
    setDrawn(false);
  }

  function use() {
    if (!ref.current || !box.current) return;
    const [left, top, right, bottom] = box.current;
    const x = Math.max(0, Math.floor(left - PAD));
    const y = Math.max(0, Math.floor(top - PAD));
    const w = Math.min(W, Math.ceil(right + PAD)) - x;
    const h = Math.min(H, Math.ceil(bottom + PAD)) - y;
    const cut = document.createElement("canvas");
    [cut.width, cut.height] = [w, h];
    cut.getContext("2d")?.drawImage(ref.current, x, y, w, h, 0, 0, w, h);
    const next = { src: cut.toDataURL("image/png"), w, h };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage is full or blocked: the signature still goes on this page
    }
    setMine(next);
    onUse(next);
    clear();
  }

  return (
    <details className="gn-sign">
      <summary>{tr("ลายเซ็น", "Signature")}</summary>
      <canvas
        ref={ref}
        width={W}
        height={H}
        aria-label={tr("ช่องเซ็นชื่อ", "Signing box")}
        onPointerDown={(e) => {
          ink(e, true);
        }}
        onPointerMove={(e) => {
          ink(e, false);
        }}
      />
      <span>
        <Button size="sm" disabled={!drawn} onClick={use}>
          {tr("ใส่ลงหน้า", "Put on the page")}
        </Button>
        <Button size="sm" variant="outline" disabled={!drawn} onClick={clear}>
          {tr("เซ็นใหม่", "Clear")}
        </Button>
        {mine && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onUse(mine);
            }}
          >
            {tr("ใช้ลายเซ็นเดิม", "Use my last one")}
          </Button>
        )}
      </span>
    </details>
  );
}
