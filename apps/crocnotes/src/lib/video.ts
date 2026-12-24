/** A video behind a card: one still of it, or the whole thing recorded with the words on top. */
import { CARD, type Card } from "./card";
import { toPng } from "./pen";

export function frameOf(video: HTMLVideoElement): string {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight, 1));
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Where a picture of this size lands on the card: the same rule as the SVG and the preview. */
export function placed({ fit, zoom, x, y }: Card, width: number, height: number) {
  const pick = fit === "cover" ? Math.max : Math.min;
  const scale = pick(CARD.width / width, CARD.height / height) * (zoom / 100);
  const [w, h] = [width * scale, height * scale];
  return {
    x: CARD.width * (0.5 + x / 100) - w / 2,
    y: CARD.height * (0.5 + y / 100) - h / 2,
    w,
    h,
  };
}

/** H.264 first: asked only for "mp4", Chrome may put VP9 inside, which many players refuse. */
export function recorderType() {
  const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm"].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
  if (!type) throw new Error("this browser cannot record video");
  return type;
}

export const extension = (type: string) => (type.startsWith("video/mp4") ? "mp4" : "webm");

/** Plays the video once over the canvas and records it. `overlay` is the card with a clear backdrop. */
export async function recordCard(video: HTMLVideoElement, overlay: string, card: Card) {
  const url = URL.createObjectURL(await toPng(overlay, CARD));
  const words = new Image();
  words.src = url;
  await words.decode();
  URL.revokeObjectURL(url);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [CARD.width, CARD.height];
  const brush = canvas.getContext("2d");
  if (!brush) throw new Error("no canvas");
  const type = recorderType();
  const box = placed(card, video.videoWidth, video.videoHeight);
  let frame = 0;
  const draw = () => {
    brush.fillStyle = "#fffaf0";
    brush.fillRect(0, 0, CARD.width, CARD.height);
    brush.drawImage(video, box.x, box.y, box.w, box.h);
    brush.drawImage(words, 0, 0, CARD.width, CARD.height);
    frame = requestAnimationFrame(draw);
  };
  video.currentTime = 0;
  await video.play();
  draw();
  const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type });
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => parts.push(e.data);
  const stopped = new Promise((done) => (recorder.onstop = done));
  recorder.start();
  const seconds = Number.isFinite(video.duration) ? Math.min(video.duration, 15) : 15;
  await new Promise((done) => setTimeout(done, seconds * 1000));
  recorder.stop();
  await stopped;
  cancelAnimationFrame(frame);
  return { blob: new Blob(parts, { type }), ext: extension(type) };
}
