/** A QR code as SVG, always black on white so that a phone can read it. */
import { QRCodeSVG } from "qrcode.react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

export function qr(value: string, box: { w: number; h: number }): string {
  if (!value.trim()) return "";
  const size = Math.min(box.w, box.h);
  return renderToStaticMarkup(createElement(QRCodeSVG, { value, size, level: "M", marginSize: 2 }));
}
