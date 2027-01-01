import { Button, cn } from "@empire/ui";
import { useState, type ReactNode, type Ref, type RefObject } from "react";
import { Link } from "react-router";
import { useTarotData } from "@/lib/data";
import { DECK_SIZE } from "@/lib/pack";
import type { TableHandle } from "./card-table";

export type RitualStage = "shuffle" | "cut" | "fan" | "save" | "failed";

export function Title({
  heading,
  small,
  children,
}: {
  heading: Ref<HTMLHeadingElement>;
  /** the phone has little room beside the table */
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <h1
      ref={heading}
      tabIndex={-1}
      className={cn(
        "leading-tight font-semibold text-balance outline-none lg:text-5xl lg:leading-[1.2]",
        small ? "text-2xl" : "text-3xl",
      )}
    >
      {children}
    </h1>
  );
}

const fine = "pointer-coarse:hidden";
const coarse = "hidden pointer-coarse:inline";

/** What to do now, and the same thing as a control for everyone who does not use the table. */
export function Ritual({
  stage,
  heading,
  question,
  positions,
  cost,
  taken,
  cut,
  onCut,
  at,
  onAt,
  mixed,
  poor,
  table,
  onStage,
  onBack,
  onRetry,
}: {
  stage: RitualStage;
  heading: Ref<HTMLHeadingElement>;
  question: string;
  positions: readonly string[];
  cost: number;
  taken: number;
  cut: number;
  onCut: (cards: number) => void;
  at: number;
  onAt: (at: number) => void;
  mixed: boolean;
  poor: boolean;
  table: RefObject<TableHandle | null>;
  onStage: (stage: "cut" | "fan" | "read") => void;
  onBack: () => void;
  onRetry: () => void;
}) {
  const { status } = useTarotData();
  const left = positions.length - taken;
  const strong = "tt-ink h-11 px-5";
  const back = (
    <Button variant="ghost" className="h-11 px-3" onClick={onBack}>
      แก้คำถาม
    </Button>
  );
  return (
    <section className="tt-arrive">
      {question && (
        <p className="mb-1 truncate text-sm lg:mb-4 lg:text-base lg:whitespace-normal">
          “{question}”
        </p>
      )}
      {stage === "shuffle" && (
        <>
          <Title heading={heading} small>
            สับไพ่ด้วยมือคุณ
          </Title>
          <p className="mt-2 text-base leading-relaxed text-pretty lg:mt-4" role="status">
            {mixed ? (
              "ไพ่คละกันดีแล้ว รวมไพ่ได้เลย"
            ) : (
              <>
                <span className={fine}>ลากเมาส์ผ่านไพ่ หรือกดค้างให้ไพ่วนรอบมือ</span>
                <span className={coarse}>ลากนิ้วผ่านไพ่ กดค้างให้ไพ่วน หรือเขย่าโทรศัพท์</span>
              </>
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 lg:mt-7">
            <Button
              className={strong}
              onClick={() => {
                onStage("cut");
              }}
            >
              รวมไพ่
            </Button>
            <Button
              variant="outline"
              className="h-11 bg-card px-5"
              onClick={() => table.current?.wash()}
            >
              สับให้ฉัน
            </Button>
            <ShakeSwitch />
            {back}
          </div>
        </>
      )}
      {stage === "cut" && (
        <>
          <Title heading={heading} small>
            ตัดไพ่
          </Title>
          <p className="mt-2 hidden text-base leading-relaxed text-pretty lg:mt-4 lg:block">
            ลากสำรับขึ้นแล้วปล่อยตรงที่อยากตัด หรือเลื่อนขอบสำรับข้างล่างนี้
          </p>
          <label className="mt-1 block lg:mt-6">
            <span className="flex justify-between text-base">
              <span>
                ยกขึ้น <span className="tabular-nums">{cut}</span> ใบ
              </span>
              <span className="text-muted-foreground lg:hidden">ลากสำรับขึ้นก็ได้</span>
            </span>
            <input
              type="range"
              min={4}
              max={DECK_SIZE - 4}
              value={cut}
              className="tt-range mt-1.5 w-full"
              onChange={(e) => {
                onCut(e.currentTarget.valueAsNumber);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") onStage("fan");
              }}
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2 lg:mt-5">
            <Button
              className={strong}
              onClick={() => {
                onStage("fan");
              }}
            >
              ตัดตรงนี้
            </Button>
            <Button
              variant="outline"
              className="h-11 bg-card px-5"
              onClick={() => {
                onCut(0);
                onStage("fan");
              }}
            >
              เคาะสำรับ ไม่ตัด
            </Button>
            {back}
          </div>
        </>
      )}
      {stage === "fan" && (
        <>
          <Title heading={heading} small>
            เลือกไพ่อีก {left} ใบ
          </Title>
          <p className="mt-1 text-base leading-relaxed lg:mt-4" role="status">
            {positions.length > 1
              ? `ใบต่อไปคือ ${positions[taken] ?? ""}`
              : "เลือกใบที่รู้สึกว่าใช่"}
          </p>
          <label className="mt-1 block lg:mt-6">
            <span className="hidden text-base lg:inline">
              ใบที่ <span className="tabular-nums">{at + 1}</span> จาก {DECK_SIZE - taken}
            </span>
            <span className="sr-only lg:hidden">เลื่อนไปตามพัดไพ่</span>
            <input
              type="range"
              min={1}
              max={DECK_SIZE - taken}
              value={at + 1}
              className="tt-range mt-1.5 w-full"
              onChange={(e) => {
                onAt(e.currentTarget.valueAsNumber - 1);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") table.current?.take();
              }}
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2 lg:mt-5">
            <Button className={strong} onClick={() => table.current?.take()}>
              หยิบใบนี้
            </Button>
            <Button
              variant="outline"
              className="h-11 bg-card px-5"
              onClick={() => table.current?.takeRest()}
            >
              {left > 1 ? "หยิบที่เหลือให้ฉัน" : "หยิบให้ฉัน"}
            </Button>
            {back}
          </div>
          {cost > 0 && (
            <p className="mt-3 text-sm">หัก {cost} เหรียญเมื่อเลือกครบ ก่อนหน้านั้นยังไม่หัก</p>
          )}
        </>
      )}
      {stage === "save" && (
        <>
          <Title heading={heading} small>
            นกฮูกกำลังจดไพ่ของคุณ
          </Title>
          <p className="mt-2 text-base leading-relaxed lg:mt-4" role="status">
            จดลงสมุดเสร็จแล้วค่อยเปิดไพ่
          </p>
        </>
      )}
      {stage === "failed" && (
        <div role="alert">
          <Title heading={heading} small>
            {poor ? "เหรียญไม่พอ" : "จดไพ่ไม่สำเร็จ"}
          </Title>
          <p className="mt-2 text-base leading-relaxed text-pretty lg:mt-4">
            {poor
              ? `กระดานนี้ใช้ ${String(cost)} เหรียญ ยังไม่มีการหักเหรียญ`
              : cost > 0
                ? "ไพ่ที่เลือกยังอยู่บนโต๊ะ ลองใหม่ได้เลย เหรียญจะไม่ถูกหักซ้ำ"
                : "ไพ่ที่เลือกยังอยู่บนโต๊ะ ลองใหม่ได้เลย"}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 lg:mt-7">
            {poor ? (
              <>
                {!status?.checked_today && (
                  <Button asChild className={strong}>
                    <Link to="/#coins">เช็กอินรับเหรียญ</Link>
                  </Button>
                )}
                <Button variant="outline" className="h-11 bg-card px-5" onClick={onBack}>
                  เลือกกระดานอื่น
                </Button>
              </>
            ) : (
              <>
                <Button className={strong} onClick={onRetry}>
                  ลองอีกครั้ง
                </Button>
                {cost === 0 && (
                  <Button
                    variant="outline"
                    className="h-11 bg-card px-5"
                    onClick={() => {
                      onStage("read");
                    }}
                  >
                    เปิดโดยไม่บันทึก
                  </Button>
                )}
                {back}
              </>
            )}
          </div>
        </div>
      )}
      {positions.length > 1 && (
        <ol className="mt-9 hidden max-w-xs lg:block">
          {positions.map((name, i) => (
            <li
              key={name}
              aria-current={stage === "fan" && i === taken ? "step" : undefined}
              className={cn(
                "flex gap-3 border-t border-[color-mix(in_oklab,var(--foreground)_10%,transparent)] py-1.5 text-sm",
                stage === "fan" && i === taken ? "font-semibold" : "text-muted-foreground",
              )}
            >
              <span className="w-5 tabular-nums">{i + 1}</span>
              {name}
              {i < taken && <span className="ml-auto font-normal text-foreground">หยิบแล้ว</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** iPhones ask before a page may feel that it is shaken; other phones need no button. */
function ShakeSwitch() {
  const [answer, setAnswer] = useState<"granted" | "denied">();
  const motion =
    "DeviceMotionEvent" in window
      ? (DeviceMotionEvent as { requestPermission?: () => Promise<"granted" | "denied"> })
      : undefined;
  if (!motion?.requestPermission || answer === "granted") return null;
  if (answer)
    return (
      <p className="self-center text-sm pointer-fine:hidden">เขย่าไม่ได้ ใช้นิ้วลากแทนได้เลย</p>
    );
  return (
    <Button
      variant="outline"
      className="h-11 bg-card px-5 pointer-fine:hidden"
      onClick={() => {
        motion.requestPermission?.().then(setAnswer, () => {
          setAnswer("denied");
        });
      }}
    >
      เปิดใช้การเขย่า
    </Button>
  );
}
