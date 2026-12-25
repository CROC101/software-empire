import { Button, cn } from "@empire/ui";
import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { GENDERS, profileSchema, saveProfile, type Profile } from "@/lib/api";
import { birthday } from "@/lib/birthday";
import { useTarotData } from "@/lib/data";
import { useSession } from "@/lib/session";
import { signOf } from "@/lib/zodiac";
import { RadioChip } from "./radio-chip";

const monthName = new Intl.DateTimeFormat("th-TH", { month: "long", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("th-TH", { weekday: "long", timeZone: "UTC" });
const two = (n: number) => String(n).padStart(2, "0");

const DAYS = Array.from({ length: 31 }, (_, i) => [two(i + 1), String(i + 1)] as const);
const MONTHS = Array.from(
  { length: 12 },
  (_, i) => [two(i + 1), monthName.format(Date.UTC(2000, i, 1))] as const,
);
// Buddhist-era years, a hundred of them back from this one
const YEARS = Array.from({ length: 100 }, (_, i) => {
  const year = new Date().getFullYear() - i;
  return [String(year), String(year + 543)] as const;
});

/** What a line is about on the left, its control on the right; one above the other when narrow. */
export const LINE = "grid gap-x-8 gap-y-2 @lg:grid-cols-[9rem_minmax(0,1fr)]";

const FIELD =
  "h-11 w-full rounded-[3px] border border-input bg-card px-3.5 text-base text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60 aria-invalid:border-destructive";

function Choice({
  options,
  children,
  ...select
}: ComponentProps<"select"> & { options: readonly (readonly [value: string, label: string])[] }) {
  return (
    <span className="relative">
      <select {...select} className={cn(FIELD, "cursor-pointer appearance-none truncate pr-8")}>
        <option value="">{children}</option>
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.5}
        aria-hidden
      />
    </span>
  );
}

const Wrong = ({ id, children }: { id: string; children: ReactNode }) => (
  <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-destructive">
    {children}
  </p>
);

export type Draft = Pick<Profile, "nickname" | "birth_date">;

/** Nickname, birthday and gender: what personal readings are tuned by. */
export function ProfileForm({
  onSaved,
  onDraft,
}: {
  onSaved?: () => void;
  /** hears every change, before it is saved */
  onDraft?: (draft: Draft) => void;
}) {
  const { user } = useSession();
  const { profile, loaded, setProfile } = useTarotData();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState(() => {
    const [year = "", month = "", day = ""] = profile?.birth_date?.split("-") ?? [];
    return {
      nickname: profile?.nickname ?? "",
      year,
      month,
      day,
      gender: profile?.gender ?? "unspecified",
    };
  });
  const [wrong, setWrong] = useState<{ at: "nickname" | "birthday" | "saving"; text: string }>();
  const [stage, setStage] = useState<"open" | "saving" | "saved">("open");
  const birth = birthday(fields.year, fields.month, fields.day);

  const change = (part: Partial<typeof fields>) => {
    const next = { ...fields, ...part };
    setFields(next);
    setWrong(undefined);
    setStage("open");
    onDraft?.({
      nickname: next.nickname.trim(),
      birth_date: birthday(next.year, next.month, next.day).date,
    });
  };

  const submit = async () => {
    if (!user || stage === "saving") return;
    const parsed = profileSchema.safeParse({
      nickname: fields.nickname,
      birth_date: birth.date,
      gender: fields.gender,
    });
    const name = parsed.error?.issues.find((issue) => issue.path[0] === "nickname");
    const at = name ? "nickname" : "birthday";
    if (!parsed.success || birth.wrong) {
      setWrong({ at, text: name?.message ?? birth.wrong ?? "วันเกิดไม่ถูกต้อง" });
      form.current?.querySelector<HTMLElement>(`[data-field="${at}"]`)?.focus();
      return;
    }
    setStage("saving");
    setWrong(undefined);
    try {
      await saveProfile(user.id, parsed.data, profile !== null);
      setProfile(parsed.data);
      setStage("saved");
      onSaved?.();
    } catch (err) {
      console.error(err);
      setStage("open");
      setWrong({ at: "saving", text: "บันทึกไม่สำเร็จ ที่กรอกไว้ยังอยู่ ลองกดบันทึกอีกครั้ง" });
    }
  };

  const describe = (at: string) =>
    wrong?.at === at ? { "aria-invalid": true, "aria-describedby": `${id}-${at}` } : {};

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="@container"
      noValidate
    >
      <fieldset disabled={!loaded} className="space-y-6">
        <div className={LINE}>
          <label htmlFor={`${id}-name`} className="font-medium @lg:pt-2.5">
            ชื่อเล่น
          </label>
          <div>
            <input
              id={`${id}-name`}
              data-field="nickname"
              className={FIELD}
              value={fields.nickname}
              onChange={(e) => {
                change({ nickname: e.target.value });
              }}
              maxLength={30}
              autoComplete="nickname"
              placeholder="อย่างน้อย 2 ตัวอักษร"
              required
              {...describe("nickname")}
            />
            {wrong?.at === "nickname" && <Wrong id={`${id}-nickname`}>{wrong.text}</Wrong>}
          </div>
        </div>

        <div role="group" aria-labelledby={`${id}-birth`} className={LINE}>
          <p id={`${id}-birth`} className="font-medium @lg:pt-2.5">
            วันเกิด{" "}
            <span className="font-normal text-muted-foreground @lg:block @lg:text-sm">
              ไม่บังคับ
            </span>
          </p>
          <div>
            <div className="grid grid-cols-[1fr_1.65fr_1.25fr] gap-2">
              <Choice
                aria-label="วัน"
                data-field="birthday"
                value={fields.day}
                options={DAYS}
                onChange={(e) => {
                  change({ day: e.target.value });
                }}
                {...describe("birthday")}
              >
                วัน
              </Choice>
              <Choice
                aria-label="เดือน"
                value={fields.month}
                options={MONTHS}
                onChange={(e) => {
                  change({ month: e.target.value });
                }}
                {...describe("birthday")}
              >
                เดือน
              </Choice>
              <Choice
                aria-label="ปี พ.ศ."
                value={fields.year}
                options={YEARS}
                onChange={(e) => {
                  change({ year: e.target.value });
                }}
                {...describe("birthday")}
              >
                ปี พ.ศ.
              </Choice>
            </div>
            {wrong?.at === "birthday" ? (
              <Wrong id={`${id}-birthday`}>{wrong.text}</Wrong>
            ) : (
              <p className="mt-1.5 text-sm text-muted-foreground" aria-live="polite">
                {birth.date
                  ? `เกิด${weekday.format(new Date(`${birth.date}T00:00:00Z`))} ราศี${signOf(birth.date).th}`
                  : "ใช้หาราศีของคุณ"}
              </p>
            )}
          </div>
        </div>

        <div role="radiogroup" aria-labelledby={`${id}-gender`} className={LINE}>
          <p id={`${id}-gender`} className="font-medium @lg:pt-2">
            เพศ
          </p>
          <div className="flex flex-wrap gap-1.5">
            {GENDERS.map((g) => (
              <RadioChip
                key={g.id}
                name={`${id}-gender`}
                value={g.id}
                checked={fields.gender === g.id}
                onChange={() => {
                  change({ gender: g.id });
                }}
              >
                {g.label}
              </RadioChip>
            ))}
          </div>
        </div>

        <div className={LINE}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 @lg:col-start-2">
            <Button type="submit" className="tt-ink h-11 min-w-28 px-5">
              {stage === "saving" ? "กำลังบันทึก" : "บันทึก"}
            </Button>
            <p role="status" className="text-sm">
              {stage === "saved" && "บันทึกแล้ว"}
            </p>
            {wrong?.at === "saving" && <Wrong id={`${id}-saving`}>{wrong.text}</Wrong>}
          </div>
        </div>
      </fieldset>
    </form>
  );
}
