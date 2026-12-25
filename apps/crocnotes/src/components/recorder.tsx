/** Records a lecture and writes what is said into the note as it goes. */
import { Mic } from "lucide-react";
import { Button } from "@empire/ui";
import { useEffect, useRef, useState } from "react";
import { tr } from "@/lib/lang";
import { recogniser, type Heard, type Recogniser } from "@/lib/speech";
import { Dialog } from "./controls";

const VOICES = { "th-TH": "ไทย", "en-US": "English" };

export function Recorder({ onHeard }: { onHeard: (heard: Heard[]) => void }) {
  const [voice, setVoice] = useState("th-TH");
  const [recording, setRecording] = useState(false);
  const [hearing, setHearing] = useState("");
  const [error, setError] = useState("");
  const [audio, setAudio] = useState<{ url: string; name: string }>();
  const tape = useRef<MediaRecorder>(undefined);
  const ear = useRef<Recogniser>(undefined);
  const wanted = useRef(false);
  // the listener outlives renders, and each phrase must be added to the newest text
  const latest = useRef(onHeard);
  useEffect(() => {
    latest.current = onHeard;
  });

  const stop = () => {
    wanted.current = false;
    ear.current?.stop();
    if (tape.current?.state === "recording") tape.current.stop();
    setRecording(false);
    setHearing("");
  };
  useEffect(
    () => () => {
      wanted.current = false;
      ear.current?.stop();
      if (tape.current?.state === "recording") tape.current.stop();
    },
    [],
  );

  const listen = () => {
    const made = recogniser();
    if (!made) {
      setError(
        tr(
          "เบราว์เซอร์นี้ถอดเสียงไม่ได้ อัดเสียงได้อย่างเดียว (ใช้ Chrome, Edge หรือ Safari)",
          "This browser cannot transcribe; audio only (use Chrome, Edge or Safari)",
        ),
      );
      return;
    }
    made.lang = voice;
    made.continuous = true;
    made.interimResults = true;
    made.onresult = ({ resultIndex, results }) => {
      const done: Heard[] = [];
      let partial = "";
      for (const result of Array.from(results).slice(resultIndex)) {
        const best = result[0];
        if (!best) continue;
        if (result.isFinal) done.push({ text: best.transcript, confidence: best.confidence });
        else partial += best.transcript;
      }
      setHearing(partial);
      if (done.length) latest.current(done);
    };
    made.onerror = ({ error: code }) => {
      // silence is normal in a lecture; onend starts listening again
      if (code === "no-speech" || code === "aborted") return;
      wanted.current = false;
      setError(
        tr(
          `ถอดเสียงหยุด (${code}) เสียงยังอัดอยู่`,
          `Transcription stopped (${code}). Audio is still recording`,
        ),
      );
    };
    // browsers end a session by themselves after a pause
    made.onend = () => {
      if (wanted.current) made.start();
    };
    ear.current = made;
    made.start();
  };

  const start = async () => {
    setError("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(tr("เปิดไมค์ไม่ได้ ตรวจสิทธิ์ไมโครโฟน", "Cannot open the microphone"));
      return;
    }
    // shortcut: the audio lives in memory until saved; write it to IndexedDB if lectures get lost
    const parts: Blob[] = [];
    const made = new MediaRecorder(stream);
    made.ondataavailable = (e) => {
      parts.push(e.data);
    };
    made.onstop = () => {
      for (const track of stream.getTracks()) track.stop();
      const type = made.mimeType;
      setAudio({
        url: URL.createObjectURL(new Blob(parts, { type })),
        name: `lecture.${type.includes("mp4") ? "m4a" : "webm"}`,
      });
    };
    made.start(1000);
    tape.current = made;
    wanted.current = true;
    setRecording(true);
    listen();
  };

  return (
    <Dialog
      label={tr("อัดเสียง", "Record")}
      icon={<Mic size={16} aria-hidden />}
      title={tr("อัดเสียงแล้วถอดเป็นข้อความ", "Record and transcribe")}
      onClose={stop}
    >
      <p>
        <small>
          {tr(
            "คำที่ระบบไม่แน่ใจจะถูกเน้นสีในโน้ต การถอดเสียงใช้บริการของเบราว์เซอร์ ซึ่งอาจส่งเสียงไปยังผู้ผลิตเบราว์เซอร์",
            "Unsure phrases are highlighted in the note. Transcription uses the browser's service, which may send audio to the browser maker",
          )}
        </small>
      </p>
      <label>
        <span>{tr("ภาษาที่พูด", "Spoken language")}</span>{" "}
        <select
          value={voice}
          disabled={recording}
          onChange={(e) => {
            setVoice(e.target.value);
          }}
        >
          {Object.entries(VOICES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <Button
        size="sm"
        onClick={() => {
          if (recording) stop();
          else void start();
        }}
      >
        {recording ? tr("หยุด", "Stop") : tr("เริ่มอัด", "Start recording")}
      </Button>
      <p aria-live="polite">{recording ? hearing || tr("กำลังฟัง…", "Listening…") : ""}</p>
      {error && (
        <p role="alert" className="gn-error">
          {error}
        </p>
      )}
      {audio && !recording && (
        <>
          <audio controls src={audio.url} />
          <a href={audio.url} download={audio.name}>
            {tr("บันทึกไฟล์เสียง (หายเมื่อปิดหน้า)", "Save the audio (lost when the page closes)")}
          </a>
        </>
      )}
    </Dialog>
  );
}
