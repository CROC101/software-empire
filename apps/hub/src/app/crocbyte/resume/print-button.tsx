"use client";

import { Printer } from "lucide-react";

/** The browser's own print dialog: "Save as PDF" there gives the A4 file. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => {
        window.print();
      }}
      className="cw-btn-blue inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold"
    >
      <Printer aria-hidden className="size-4" />
      บันทึกเป็น PDF / พิมพ์
    </button>
  );
}
