"use client";
import { useEffect, useRef, type CSSProperties } from "react";

// A file the visitor chose is drawn on a canvas, so its address never reaches the markup.
export function LocalImage({
  src,
  alt,
  style,
  onError,
}: {
  src: string;
  alt: string;
  style?: CSSProperties;
  onError?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const failed = useRef(onError);
  useEffect(() => {
    failed.current = onError;
  });
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      const out = ref.current;
      if (!out) return;
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      out.width = Math.max(1, Math.round(image.naturalWidth * scale));
      out.height = Math.max(1, Math.round(image.naturalHeight * scale));
      out.getContext("2d")?.drawImage(image, 0, 0, out.width, out.height);
    };
    image.onerror = () => failed.current?.();
    image.src = src;
    return () => {
      image.onload = image.onerror = null;
    };
  }, [src]);
  return <canvas ref={ref} role="img" aria-label={alt} style={style} />;
}
