/** Learn any language: trace it, write it again, hear it and see what it means. */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Download, Eraser, Languages, Undo2, Volume2 } from "lucide-react";
import { Button } from "@empire/ui";
import { MAX_TEXT } from "@/lib/doc";
import { exportSvg, type Format } from "@/lib/export";
import { INKS } from "@/lib/ink";
import { lang as mine, tr } from "@/lib/lang";
import {
  CODES,
  measurer,
  PAGE,
  sheets,
  translatable,
  translator,
  voicesFor,
  words,
  wrap,
} from "@/lib/learn";
import { PEN, withStrokes, type Stroke } from "@/lib/pen";
import { useStored } from "@/lib/stored";
import { Formats } from "./formats";
import { Ink } from "./ink";

const names = new Intl.DisplayNames([mine], { type: "language" });
const LANGUAGES = CODES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
  a.name.localeCompare(b.name, mine),
);

// voices arrive after the page does, and the list is only new when it has changed
let heard: SpeechSynthesisVoice[] = [];
const voiceList = () => {
  const now = "speechSynthesis" in window ? speechSynthesis.getVoices() : [];
  if (now.map((v) => v.voiceURI).join() !== heard.map((v) => v.voiceURI).join()) heard = now;
  return heard;
};
const onVoices = (changed: () => void) => {
  if (!("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener("voiceschanged", changed);
  return () => {
    speechSynthesis.removeEventListener("voiceschanged", changed);
  };
};

export default function Learn() {
  const voices = useSyncExternalStore(onVoices, voiceList);
  const [picked, setPicked] = useState("");
  const [text, setText] = useStored("crocnotes-learn-text", (raw) =>
    typeof raw === "string" ? raw.slice(0, MAX_TEXT) : "こんにちは、元気ですか。",
  );
  const [code, setCode] = useStored("crocnotes-learn-lang", (raw) =>
    typeof raw === "string" && CODES.includes(raw) ? raw : "ja",
  );
  // the ones that can be translated come first; without a translator the order stays
  const [can, setCan] = useState<Set<string | null> | null>(null);
  useEffect(() => {
    void translatable(CODES, mine).then(setCan);
  }, []);
  const lacks = (l: { code: string }) => Number(can !== null && !can.has(l.code));
  const ordered = [...LANGUAGES].sort((a, b) => lacks(a) - lacks(b));
  const spoken = ordered.filter((l) => voicesFor(voices, l.code).length);
  const mute = ordered.filter((l) => !spoken.includes(l));
  const here = voicesFor(voices, code);
  const voice = here.find((v) => v.voiceURI === picked) ?? here[0];
  const lines = useMemo(() => wrap(text, code, measurer()), [text, code]);
  const pages = useMemo(() => sheets(lines, code), [lines, code]);
  // traced lines belong to the words under them: new words start on clean paper
  const [traced, setTraced] = useState<{ key: string; strokes: Stroke[] }>({
    key: "",
    strokes: [],
  });
  const key = `${code}\n${text}`;
  const strokes = traced.key === key ? traced.strokes : [];
  const keep = (next: Stroke[]) => {
    setTraced({ key, strokes: next });
  };
  const [meaning, setMeaning] = useState<{ key: string; text: string }>({ key: "", text: "" });
  const [note, setNote] = useState("");
  const [format, setFormat] = useState<Format>("pdf");
  const whole = (page: number) =>
    withStrokes(
      pages[page] ?? "",
      strokes.filter((s) => s.page === page),
    );

  const say = (words: string) => {
    speechSynthesis.cancel();
    if (!voice && voices.length) {
      setNote(
        tr(
          "เครื่องนี้ยังไม่มีเสียงอ่านภาษานี้ เพิ่มได้ในการตั้งค่าเสียงของเครื่อง",
          "This device has no voice for this language. Add one in its speech settings",
        ),
      );
      return;
    }
    const utterance = new SpeechSynthesisUtterance(words);
    utterance.lang = code;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.85;
    speechSynthesis.speak(utterance);
  };

  async function explain(what: string) {
    const target = code === mine ? (mine === "th" ? "en" : "th") : mine;
    setNote(tr("กำลังแปล ครั้งแรกต้องโหลดตัวแปลก่อน", "Translating. The first time downloads it"));
    try {
      const engine = await translator(code, target);
      if (!engine) {
        setNote(
          tr(
            "เบราว์เซอร์นี้แปลภาษานี้ไม่ได้ ใช้ Chrome รุ่นใหม่บนคอม หรือกดลิงก์ Google แปลภาษา",
            "This browser can't translate this language. Use a recent desktop Chrome, or the Google Translate link",
          ),
        );
        return;
      }
      const out: string[] = [];
      for (const line of what.split("\n")) out.push(line && (await engine.translate(line)));
      setMeaning({ key, text: (what === text ? "" : `${what} = `) + out.join("\n") });
      setNote("");
    } catch {
      setNote(tr("แปลไม่สำเร็จ ลองอีกครั้ง", "Translation failed. Try again"));
    }
  }

  return (
    <div className="gn-learn">
      <section>
        <h1>{tr("เรียนภาษา", "Learn a language")}</h1>
        <label>
          {tr("ภาษา", "Language")}
          <select
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setNote("");
            }}
          >
            {[
              { label: tr("มีเสียงอ่านในเครื่องนี้", "Can be read aloud here"), list: spoken },
              { label: tr("คัดเขียนได้ ยังไม่มีเสียง", "Writing only, no voice yet"), list: mute },
            ]
              .filter((group) => group.list.length)
              .map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.list.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                      {lacks(l) ? tr(" (แปลไม่ได้)", " (no translation)") : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
        </label>
        {voice && (
          <label>
            {tr("เสียง AI ที่อ่าน", "AI voice")}
            <select
              value={voice.voiceURI}
              onChange={(e) => {
                setPicked(e.target.value);
              }}
            >
              {here.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {tr("คำหรือประโยคที่อยากฝึก", "Words or sentences to practise")}
          <textarea
            rows={5}
            value={text}
            maxLength={MAX_TEXT}
            lang={code}
            dir="auto"
            onChange={(e) => {
              setText(e.target.value);
            }}
          />
        </label>
        <div className="gn-row">
          <Button size="sm" onClick={() => say(text)}>
            <Volume2 aria-hidden size={16} />
            {tr("อ่านให้ฟัง", "Read it to me")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => void explain(text)}>
            <Languages size={16} aria-hidden />

            {tr("แปลว่าอะไร", "What does it mean")}
          </Button>
          <a
            className="gn-link"
            href={`https://translate.google.com/?sl=${code}&tl=${mine}&text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            title={tr("ส่งข้อความนี้ไปที่ Google", "Sends this text to Google")}
          >
            {tr("เปิดใน Google แปลภาษา", "Open in Google Translate")}
          </a>
        </div>
        <p role="status" className="gn-note">
          {note}
        </p>
        {meaning.key === key && <p className="gn-meaning">{meaning.text}</p>}
        <fieldset className="gn-words">
          <legend>{tr("ทีละคำ: กดเพื่อฟังและดูความหมาย", "Word by word: press to hear it")}</legend>
          {words(text, code)
            .slice(0, 60)
            .map((word) => (
              <button
                key={word}
                type="button"
                lang={code}
                onClick={() => {
                  say(word);
                  void explain(word);
                }}
              >
                {word}
              </button>
            ))}
        </fieldset>
        <Formats
          value={format}
          choices={["pdf", "png", "jpg", "svg", "share", "copy"]}
          onChange={setFormat}
        />
        <Button
          onClick={() => {
            exportSvg(
              pages.map((_, i) => whole(i)),
              PAGE,
              format as Exclude<Format, "video" | "txt" | "md">,
              "CrocNotes-practice",
            ).catch(() => {
              setNote(tr("ทำไฟล์ไม่สำเร็จ", "Couldn't make the file"));
            });
          }}
        >
          <Download size={16} aria-hidden />

          {tr("เก็บใบคัด", "Save the sheet")}
        </Button>
      </section>
      <div className="gn-learn-desk">
        <div className="gn-row">
          <p className="gn-note">
            {tr(
              "ลากเมาส์หรือปากกาทับตัวจาง แล้วเขียนเองในบรรทัดว่าง",
              "Trace the faint letters, then write them on the empty line",
            )}
          </p>
          <Button
            size="sm"
            variant="ghost"
            disabled={!strokes.length}
            onClick={() => keep(strokes.slice(0, -1))}
          >
            <Undo2 size={16} aria-hidden />

            {tr("เลิกทำ", "Undo")}
          </Button>
          <Button size="sm" variant="ghost" disabled={!strokes.length} onClick={() => keep([])}>
            <Eraser size={16} aria-hidden />

            {tr("ลบรอยปากกา", "Clear")}
          </Button>
        </div>
        {pages.map((_, page) => (
          <div
            key={page}
            className="gn-paper"
            style={{ aspectRatio: `${PAGE.width} / ${PAGE.height}` }}
          >
            {/* sheets() escapes the text */}
            <div
              aria-hidden
              className="gn-page"
              dangerouslySetInnerHTML={{ __html: whole(page) }}
            />
            <Ink
              box={[0, 0, PAGE.width, PAGE.height]}
              step={1.5}
              width={PEN}
              color={INKS.blue}
              label={tr(`ใบคัดหน้า ${page + 1}`, `Practice page ${page + 1}`)}
              onLine={(d, press) => keep([...strokes, { page, ink: "blue", d, press }])}
            >
              {null}
            </Ink>
          </div>
        ))}
      </div>
    </div>
  );
}
