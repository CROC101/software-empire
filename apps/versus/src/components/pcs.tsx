import { Button, Input, Label, buttonVariants, cn } from "@empire/ui";
import { Download, FileUp, RefreshCw } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { sharePc, stopSharing, type SharedPc } from "@/lib/api";
import { Rig } from "@/components/rig";
import { count } from "@/lib/compare";
import { isSample, nameOf } from "@/lib/sample";
import { readScanFile, type Kind, type Pc, type Scan } from "@/lib/scan";
import { signInUrl, useSession } from "@/lib/session";

const day = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium" });
const counts = ({ plugins, mcp, skills }: Scan) =>
  `ปลั๊กอิน ${count(plugins)} ตัว, MCP ${count(mcp)} ตัว, สกิล ${count(skills)} ตัว`;

/** A card that takes a scan file by button or by drop. */
function Slot({
  title,
  who,
  pc,
  right,
  onScan,
  onPick,
  children,
}: {
  title: string;
  who: string;
  pc: Pc;
  right?: boolean;
  onScan: (scan: Scan) => void;
  onPick: (k: Kind) => void;
  children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const read = async (file: File | undefined) => {
    if (!file) return;
    try {
      onScan(await readScanFile(file));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "เปิดไฟล์ไม่ได้");
    }
  };
  return (
    <section
      aria-label={`${title} ${who}`}
      className={cn("vs-sheet vs-slot", over && "vs-over")}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => {
        setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void read(e.dataTransfer.files[0]);
      }}
    >
      <h2>
        <span className="vs-hand">{title}</span> {who}
      </h2>
      <p className="vs-now">
        <strong>{nameOf(pc)}</strong>
      </p>
      <Rig pc={pc} right={right} onPick={onPick} />
      {children}
      <label className={cn(buttonVariants({ variant: "outline" }), "vs-file")}>
        <FileUp aria-hidden className="size-4" />
        เปิดไฟล์ pc-scan.json
        <input
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(e) => {
            void read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="vs-bad">
          {error}
        </p>
      )}
    </section>
  );
}

export function MyPc({
  pc,
  shared,
  onChange,
  onPick,
  onShared,
}: {
  pc: Pc;
  shared: SharedPc | undefined;
  onChange: (pc: Pc) => void;
  onPick: (k: Kind) => void;
  onShared: () => Promise<void>;
}) {
  const { user, ready } = useSession();
  const field = useId();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const label = pc.label.trim();
  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    setNote("");
    try {
      await work();
      await onShared();
      setNote(done);
    } catch (error) {
      console.warn(error);
      setNote("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Slot
      title="PC1"
      onPick={onPick}
      who="เครื่องเรา"
      pc={pc}
      onScan={(scan) => {
        onChange({ id: "file-a", label: isSample(pc) ? "PC1" : pc.label, scan });
      }}
    >
      <ol className="vs-steps">
        <li>
          <a href="/scan-pc.mjs" download>
            <Download aria-hidden className="inline size-4" /> ดาวน์โหลด scan-pc.mjs
          </a>{" "}
          เปิดอ่านโค้ดได้ก่อนรัน
        </li>
        <li>
          เปิด terminal ในโฟลเดอร์นั้น พิมพ์ <code>node scan-pc.mjs</code>
        </li>
        <li>ลาก pc-scan.json ที่ได้มาวางในกรอบนี้</li>
      </ol>
      {!isSample(pc) && (
        <div className="vs-share">
          <Label htmlFor={field}>ชื่อที่คนอื่นเห็น</Label>
          <Input
            id={field}
            value={pc.label}
            maxLength={24}
            onChange={(e) => {
              onChange({ ...pc, label: e.target.value });
            }}
          />
          <p>
            ถ้าแชร์ คนที่ล็อกอินเว็บนี้จะเห็นชื่อนี้ รายชื่อปลั๊กอิน MCP สกิล ชื่อโมเดล
            และเห็นว่าออนไลน์อยู่ไหม ไม่มีอีเมลหรือคีย์ เลิกแชร์แล้วข้อมูลถูกลบจากเว็บทันที
          </p>
          {user ? (
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy || !label}
                onClick={() => {
                  void run(
                    () => sharePc(user.id, label, pc.scan),
                    "แชร์แล้ว คนอื่นเทียบกับเครื่องนี้ได้",
                  );
                }}
              >
                {shared ? "อัปเดตข้อมูลที่แชร์" : "แชร์เครื่องนี้"}
              </Button>
              {shared && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    onChange({ ...pc, id: "file-a" }); // keep it on screen after the row is gone
                    void run(() => stopSharing(user.id), "เลิกแชร์แล้ว ข้อมูลถูกลบจากเว็บ");
                  }}
                >
                  เลิกแชร์
                </Button>
              )}
            </div>
          ) : (
            ready && (
              <Button asChild>
                <a href={signInUrl(location.href)}>เข้าสู่ระบบเพื่อแชร์</a>
              </Button>
            )
          )}
        </div>
      )}
      <p role="status" className="vs-note">
        {note}
      </p>
    </Slot>
  );
}

export function OtherPc({
  pc,
  rows,
  ready,
  failed,
  refresh,
  onChange,
  onPick,
}: {
  pc: Pc;
  rows: SharedPc[];
  ready: boolean;
  failed: boolean;
  refresh: () => Promise<void>;
  onChange: (pc: Pc) => void;
  onPick: (k: Kind) => void;
}) {
  const session = useSession();
  const online = rows.filter((r) => r.online).length;
  return (
    <Slot
      title="PC2"
      right
      onPick={onPick}
      who="เครื่องคนอื่น"
      pc={pc}
      onScan={(scan) => {
        onChange({ id: "file-b", label: "PC2", scan });
      }}
    >
      {session.user ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <p>
              ออนไลน์อยู่ {online} เครื่อง จากที่แชร์ไว้ {rows.length} เครื่อง
            </p>
            <Button
              variant="ghost"
              size="icon"
              aria-label="โหลดรายชื่อใหม่"
              onClick={() => void refresh()}
            >
              <RefreshCw aria-hidden className="size-4" />
            </Button>
          </div>
          {failed && (
            <p role="alert" className="vs-bad">
              โหลดรายชื่อไม่สำเร็จ กดโหลดใหม่อีกครั้ง
            </p>
          )}
          <ul className="vs-people">
            {rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={r.id === pc.id}
                  onClick={() => {
                    onChange({ id: r.id, label: r.label, scan: r.scan });
                  }}
                >
                  <b>{r.label}</b>
                  <span>
                    {r.online ? (
                      <mark className="g">ออนไลน์</mark>
                    ) : (
                      `แชร์เมื่อ ${day.format(new Date(r.updated_at))}`
                    )}
                  </span>
                  <small>{counts(r.scan)}</small>
                </button>
              </li>
            ))}
          </ul>
          {ready && !failed && !rows.length && (
            <p className="vs-note">
              ยังไม่มีใครแชร์เครื่อง ส่งลิงก์หน้านี้ให้เพื่อน หรือเปิดไฟล์ที่เพื่อนส่งมา
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            เลือกเครื่องของคนที่ออนไลน์อยู่ได้เมื่อล็อกอิน ถ้าเพื่อนส่งไฟล์มาให้
            เปิดได้เลยไม่ต้องล็อกอิน
          </p>
          {session.ready && (
            <Button asChild className="self-start">
              <a href={signInUrl(location.href)}>เข้าสู่ระบบ</a>
            </Button>
          )}
        </>
      )}
    </Slot>
  );
}
