/// The owner's studio: change heroes, foes, maps, skill numbers and hit effects, and repaint any
/// sprite pixel by pixel. Edits are a draft until "save", which writes the mod and reloads.
import { cn } from "@empire/ui";
import { useMemo, useState, type ReactNode } from "react";
import { H, paintFoe, paintHero, runs, W, type Grid } from "@/art/paint";
import { ELEMENT_INFO, ELEMENTS, type Foe, type Hero } from "@/game/data";
import { DEFAULTS, emptyMod, loadMod, parseMod, writeMod, type Mod } from "@/game/mod";
import type { Fx } from "@/game/tuning";
import { HitBurst } from "./hit-burst";
import { Backdrop } from "./sprite";

type Tab = "heroes" | "foes" | "maps" | "skills" | "fx" | "paint" | "file";
const TABS: { id: Tab; label: string }[] = [
  { id: "heroes", label: "ตัวละคร" },
  { id: "foes", label: "ศัตรู/บอส" },
  { id: "maps", label: "แมพ" },
  { id: "skills", label: "สกิล" },
  { id: "fx", label: "เอฟเฟกต์" },
  { id: "paint", label: "วาดสไปรต์" },
  { id: "file", label: "ไฟล์" },
];
const ULTS = ["blast", "strike", "heal", "guard", "rally", "timestop"] as const;
const WEAPONS = ["sword", "staff", "bow", "fist", "spear", "scythe", "daggers"] as const;
const HAIRS = ["spiky", "long", "short", "ponytail", "twin", "hood", "bob", "wild"] as const;
const SHAPES = ["slime", "wisp", "golem", "bat", "knight"] as const;
const ALL_FOES = [...DEFAULTS.FOES, ...DEFAULTS.BOSSES];

/** shipped data with the draft laid over it (same merge as applyMod, without touching the game) */
function heroOf(mod: Mod, id: string): Hero | undefined {
  const h = DEFAULTS.HEROES.find((x) => x.id === id);
  const e = mod.heroes[id];
  if (!h || !e) return h;
  return { ...h, ...e, base: { ...h.base, ...e.base }, look: { ...h.look, ...e.look } } as Hero;
}
function foeOf(mod: Mod, id: string): Foe | undefined {
  const f = ALL_FOES.find((x) => x.id === id);
  const e = mod.foes[id];
  if (!f || !e) return f;
  const { ultName, ...rest } = e;
  return {
    ...f,
    ...rest,
    base: { ...f.base, ...e.base },
    boss: f.boss && { ...f.boss, ultName: ultName ?? f.boss.ultName },
  };
}
function gridFor(mod: Mod, id: string): Grid {
  const own = mod.sprites[id];
  if (own) return own;
  const h = heroOf(mod, id);
  if (h) return paintHero(h.look);
  const f = foeOf(mod, id);
  return f ? paintFoe(f) : [];
}

function Pixels({ grid, className }: { grid: Grid; className?: string }) {
  const r = useMemo(() => runs(grid), [grid]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" className={className} aria-hidden>
      {r.map((p) => (
        <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={p.w} height={1} fill={p.c} />
      ))}
    </svg>
  );
}

const input = "mt-1 block w-full bg-(--em-ink-900) p-1.5 text-sm text-white";
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs text-white/70">
      {label}
      {children}
    </label>
  );
}
function Num({
  label,
  value,
  set,
  step = 1,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  step?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        step={step}
        min={0}
        value={value}
        onChange={(e) => set(Number(e.target.value) || 0)}
        className={cn(input, "tabular-nums")}
      />
    </Field>
  );
}
function Color({ label, value, set }: { label: string; value: string; set: (c: string) => void }) {
  return (
    <Field label={label}>
      <input
        type="color"
        value={value}
        onChange={(e) => set(e.target.value)}
        className="mt-1 block h-8 w-full"
      />
    </Field>
  );
}
function Pick<T extends string>({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: T;
  options: readonly T[];
  set: (v: T) => void;
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => set(e.target.value as T)} className={input}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </Field>
  );
}
function Text({ label, value, set }: { label: string; value: string; set: (s: string) => void }) {
  return (
    <Field label={label}>
      <input value={value} maxLength={40} onChange={(e) => set(e.target.value)} className={input} />
    </Field>
  );
}
function List({
  items,
  pick,
  onPick,
}: {
  items: { id: string; name: string }[];
  pick: string;
  onPick: (id: string) => void;
}) {
  return (
    <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto md:max-h-[28rem]">
      {items.map((x) => (
        <li key={x.id}>
          <button
            type="button"
            aria-pressed={pick === x.id}
            onClick={() => onPick(x.id)}
            className="w-full bg-(--em-ink-900) px-2 py-1.5 text-left text-sm aria-pressed:bg-(--em-blue-600)"
          >
            {x.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function StudioPanel() {
  const [tab, setTab] = useState<Tab>("heroes");
  const [mod, setMod] = useState<Mod>(loadMod);
  const [note, setNote] = useState("");
  const [hid, setHid] = useState(DEFAULTS.HEROES[0]?.id ?? "");
  const [fid, setFid] = useState(ALL_FOES[0]?.id ?? "");
  const [ci, setCi] = useState(0);
  const [sid, setSid] = useState(DEFAULTS.HEROES[0]?.id ?? "");
  const [ver, setVer] = useState(0);

  const editHero = (patch: Mod["heroes"][string]) =>
    setMod((m) => {
      const old = m.heroes[hid] ?? {};
      return {
        ...m,
        heroes: {
          ...m.heroes,
          [hid]: {
            ...old,
            ...patch,
            base: { ...old.base, ...patch.base },
            look: { ...old.look, ...patch.look },
          },
        },
      };
    });
  const editFoe = (patch: Mod["foes"][string]) =>
    setMod((m) => {
      const old = m.foes[fid] ?? {};
      return {
        ...m,
        foes: { ...m.foes, [fid]: { ...old, ...patch, base: { ...old.base, ...patch.base } } },
      };
    });
  const editChapter = (patch: Mod["chapters"][string]) =>
    setMod((m) => ({ ...m, chapters: { ...m.chapters, [ci]: { ...m.chapters[ci], ...patch } } }));
  const skills = (k: keyof Mod["skills"], key: string, v: number) =>
    setMod((m) => ({ ...m, skills: { ...m.skills, [k]: { ...m.skills[k], [key]: v } } }));
  const fx: Fx = { ...DEFAULTS.FX, ...mod.fx };
  const setFx = (p: Partial<Fx>) => setMod((m) => ({ ...m, fx: { ...m.fx, ...p } }));

  const save = () => {
    if (writeMod(mod)) location.reload();
    else setNote("บันทึกไม่ได้ (พื้นที่เต็มหรือหน้าต่างส่วนตัว)");
  };

  const h = heroOf(mod, hid);
  const f = foeOf(mod, fid);
  const chapter = {
    ...DEFAULTS.CHAPTERS[ci],
    ...mod.chapters[ci],
  } as (typeof DEFAULTS.CHAPTERS)[number];

  return (
    <div className="grid gap-3 text-white">
      <div className="flex flex-wrap items-center gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("px-key px-3 py-1.5 text-sm", tab === t.id && "px-key-gold")}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          onClick={save}
          className="px-key px-key-gold ml-auto px-3 py-1.5 text-sm"
        >
          บันทึกและเริ่มใหม่
        </button>
      </div>
      {note && <p className="text-sm text-(--em-coral-500)">{note}</p>}

      {tab === "heroes" && h && (
        <div className="grid gap-3 md:grid-cols-[10rem_1fr_9rem]">
          <List
            items={DEFAULTS.HEROES.map((x) => ({
              id: x.id,
              name: heroOf(mod, x.id)?.name ?? x.id,
            }))}
            pick={hid}
            onPick={setHid}
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Text label="ชื่อ" value={h.name} set={(name) => editHero({ name })} />
            <Text label="ฉายา" value={h.title} set={(title) => editHero({ title })} />
            <Pick
              label="ธาตุ"
              value={h.element}
              options={ELEMENTS}
              set={(element) => editHero({ element })}
            />
            <Pick
              label="แถว"
              value={h.role}
              options={["front", "back"] as const}
              set={(role) => editHero({ role })}
            />
            <Pick
              label="ดาว"
              value={String(h.stars) as "3" | "4" | "5"}
              options={["3", "4", "5"] as const}
              set={(s) => editHero({ stars: Number(s) as 3 | 4 | 5 })}
            />
            <Pick label="ท่าไม้ตาย" value={h.ult} options={ULTS} set={(ult) => editHero({ ult })} />
            <Text label="ชื่อท่า" value={h.ultName} set={(ultName) => editHero({ ultName })} />
            <Num label="พลังชีวิต" value={h.base.hp} set={(hp) => editHero({ base: { hp } })} />
            <Num label="โจมตี" value={h.base.atk} set={(atk) => editHero({ base: { atk } })} />
            <Num label="ป้องกัน" value={h.base.def} set={(def) => editHero({ base: { def } })} />
            <Num label="ความเร็ว" value={h.base.spd} set={(spd) => editHero({ base: { spd } })} />
            <Pick
              label="อาวุธ"
              value={h.look.weapon}
              options={WEAPONS}
              set={(weapon) => editHero({ look: { weapon } })}
            />
            <Pick
              label="ทรงผม"
              value={h.look.hairStyle}
              options={HAIRS}
              set={(hairStyle) => editHero({ look: { hairStyle } })}
            />
            <Color label="ผิว" value={h.look.skin} set={(skin) => editHero({ look: { skin } })} />
            <Color label="ผม" value={h.look.hair} set={(hair) => editHero({ look: { hair } })} />
            <Color
              label="ชุด"
              value={h.look.outfit}
              set={(outfit) => editHero({ look: { outfit } })}
            />
            <Color
              label="ขอบชุด"
              value={h.look.trim}
              set={(trim) => editHero({ look: { trim } })}
            />
            <Color label="ตา" value={h.look.eyes} set={(eyes) => editHero({ look: { eyes } })} />
            <Color
              label="ผ้าคลุม"
              value={h.look.cape ?? "#000000"}
              set={(cape) => editHero({ look: { cape } })}
            />
          </div>
          <div className="px-panel grid place-items-center p-2">
            <Pixels grid={gridFor(mod, hid)} className="px-idle h-40 w-32" />
            <p className="text-xs" style={{ color: ELEMENT_INFO[h.element].color }}>
              {ELEMENT_INFO[h.element].th}
            </p>
          </div>
        </div>
      )}

      {tab === "foes" && f && (
        <div className="grid gap-3 md:grid-cols-[10rem_1fr_9rem]">
          <List
            items={ALL_FOES.map((x) => ({
              id: x.id,
              name: (x.boss ? "บอส · " : "") + (foeOf(mod, x.id)?.name ?? x.id),
            }))}
            pick={fid}
            onPick={setFid}
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Text label="ชื่อ" value={f.name} set={(name) => editFoe({ name })} />
            <Pick
              label="ธาตุ"
              value={f.element}
              options={ELEMENTS}
              set={(element) => editFoe({ element })}
            />
            <Pick
              label="รูปร่าง"
              value={f.shape}
              options={SHAPES}
              set={(shape) => editFoe({ shape })}
            />
            <Pick
              label="แถว"
              value={f.role}
              options={["front", "back"] as const}
              set={(role) => editFoe({ role })}
            />
            {f.boss && (
              <Text
                label="ชื่อท่าบอส"
                value={f.boss.ultName}
                set={(ultName) => editFoe({ ultName })}
              />
            )}
            <Num label="พลังชีวิต" value={f.base.hp} set={(hp) => editFoe({ base: { hp } })} />
            <Num label="โจมตี" value={f.base.atk} set={(atk) => editFoe({ base: { atk } })} />
            <Num label="ป้องกัน" value={f.base.def} set={(def) => editFoe({ base: { def } })} />
            <Num label="ความเร็ว" value={f.base.spd} set={(spd) => editFoe({ base: { spd } })} />
            <Color label="สีหลัก" value={f.color} set={(color) => editFoe({ color })} />
            <Color label="สีเงา" value={f.shade} set={(shade) => editFoe({ shade })} />
          </div>
          <div className="px-panel grid place-items-center p-2">
            <Pixels grid={gridFor(mod, fid)} className="px-idle h-40 w-32 -scale-x-100" />
          </div>
        </div>
      )}

      {tab === "maps" && (
        <div className="grid gap-3 md:grid-cols-[10rem_1fr]">
          <List
            items={DEFAULTS.CHAPTERS.map((c, i) => ({
              id: String(i),
              name: `บท ${i + 1} · ${mod.chapters[i]?.name ?? c.name}`,
            }))}
            pick={String(ci)}
            onPick={(i) => setCi(Number(i))}
          />
          <div className="grid gap-2">
            <Backdrop chapter={chapter} className="aspect-video w-full" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Text label="ชื่อบท" value={chapter.name} set={(name) => editChapter({ name })} />
              <Pick
                label="แสง"
                value={chapter.light}
                options={["sun", "moon"] as const}
                set={(light) => editChapter({ light })}
              />
              {chapter.sky.map((c, i) => (
                <Color
                  key={`s${i}`}
                  label={`ฟ้า ${i + 1}`}
                  value={c}
                  set={(v) =>
                    editChapter({
                      sky: chapter.sky.map((x, j) => (j === i ? v : x)) as [string, string, string],
                    })
                  }
                />
              ))}
              {chapter.hills.map((c, i) => (
                <Color
                  key={`h${i}`}
                  label={`เขา ${i + 1}`}
                  value={c}
                  set={(v) =>
                    editChapter({
                      hills: chapter.hills.map((x, j) => (j === i ? v : x)) as [string, string],
                    })
                  }
                />
              ))}
              {chapter.ground.map((c, i) => (
                <Color
                  key={`g${i}`}
                  label={`พื้น ${i + 1}`}
                  value={c}
                  set={(v) =>
                    editChapter({
                      ground: chapter.ground.map((x, j) => (j === i ? v : x)) as [string, string],
                    })
                  }
                />
              ))}
              <Pick
                label="บอส"
                value={chapter.boss}
                options={DEFAULTS.BOSSES.map((b) => b.id)}
                set={(boss) => editChapter({ boss })}
              />
            </div>
            <fieldset className="flex flex-wrap gap-2 text-sm">
              <legend className="text-xs text-white/70">ศัตรูที่ออกในบทนี้</legend>
              {DEFAULTS.FOES.map((x) => (
                <label key={x.id} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={chapter.foes.includes(x.id)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...chapter.foes, x.id]
                        : chapter.foes.filter((y) => y !== x.id);
                      if (next.length) editChapter({ foes: next });
                    }}
                  />
                  {foeOf(mod, x.id)?.name}
                </label>
              ))}
            </fieldset>
          </div>
        </div>
      )}

      {tab === "skills" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(Object.keys(DEFAULTS.SKILLS) as (keyof typeof DEFAULTS.SKILLS)[]).map((k) => (
            <section key={k} className="px-panel grid gap-1.5 p-2">
              <h4 className="font-heading font-bold">{k}</h4>
              {Object.entries(DEFAULTS.SKILLS[k]).map(([key, v]) => (
                <Num
                  key={key}
                  label={key}
                  step={0.05}
                  value={(mod.skills[k] as Record<string, number> | undefined)?.[key] ?? v}
                  set={(n) => skills(k, key, n)}
                />
              ))}
            </section>
          ))}
        </div>
      )}

      {tab === "fx" && <FxEditor fx={fx} setFx={setFx} />}

      {tab === "paint" && (
        <div className="grid gap-3 md:grid-cols-[10rem_1fr]">
          <List
            items={[...DEFAULTS.HEROES, ...ALL_FOES].map((x) => ({
              id: x.id,
              name: (mod.sprites[x.id] ? "(วาดเอง) " : "") + x.name,
            }))}
            pick={sid}
            onPick={setSid}
          />
          <PixelEditor
            key={`${sid}-${ver}`}
            grid={gridFor(mod, sid)}
            name={sid}
            onChange={(g) => setMod((m) => ({ ...m, sprites: { ...m.sprites, [sid]: g } }))}
            onReset={() => {
              setMod((m) => ({
                ...m,
                sprites: Object.fromEntries(Object.entries(m.sprites).filter(([k]) => k !== sid)),
              }));
              setVer((v) => v + 1);
            }}
          />
        </div>
      )}

      {tab === "file" && (
        <div className="grid max-w-md gap-2 text-sm">
          <p className="text-white/70">
            ไฟล์ JSON เก็บทุกอย่างที่แก้: ตัวละคร ศัตรู แมพ สกิล เอฟเฟกต์ สไปรต์
          </p>
          <button
            type="button"
            className="px-key py-2"
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(mod, null, 2)], { type: "application/json" }),
              );
              a.download = "pixel-mod.json";
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            ส่งออกไฟล์
          </button>
          <label className="px-key cursor-pointer py-2 text-center">
            นำเข้าไฟล์
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void file.text().then((text) => {
                  try {
                    const m = parseMod(JSON.parse(text));
                    if (m) {
                      setMod(m);
                      setNote("นำเข้าแล้ว กดบันทึกเพื่อใช้");
                    } else setNote("ไฟล์ไม่ถูกรูปแบบ");
                  } catch {
                    setNote("อ่านไฟล์ไม่ได้");
                  }
                });
              }}
            />
          </label>
          <button type="button" className="px-key py-2" onClick={() => setMod(emptyMod())}>
            กลับเป็นค่าเดิมทั้งหมด (ยังไม่บันทึก)
          </button>
        </div>
      )}
    </div>
  );
}

function FxEditor({ fx, setFx }: { fx: Fx; setFx: (p: Partial<Fx>) => void }) {
  const [shot, setShot] = useState(0);
  const [big, setBig] = useState(true);
  const [el, setEl] = useState<(typeof ELEMENTS)[number]>("fire");
  return (
    <div className="grid gap-3 md:grid-cols-[1fr_16rem]">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Num label="ประกาย (ตีปกติ)" value={fx.sparks} set={(sparks) => setFx({ sparks })} />
        <Num
          label="ประกาย (ท่าใหญ่)"
          value={fx.sparksBig}
          set={(sparksBig) => setFx({ sparksBig })}
        />
        <Num label="รัศมี (ปกติ)" value={fx.radius} set={(radius) => setFx({ radius })} />
        <Num label="รัศมี (ใหญ่)" value={fx.radiusBig} set={(radiusBig) => setFx({ radiusBig })} />
        {(["ring", "slash", "shake", "embers", "pixel"] as const).map((k) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={fx[k]}
              onChange={(e) => setFx({ [k]: e.target.checked })}
            />
            {
              {
                ring: "วงแรงกระแทก",
                slash: "รอยฟัน",
                shake: "สั่น",
                embers: "ถ่านลอย",
                pixel: "ประกายพิกเซล",
              }[k]
            }
          </label>
        ))}
      </div>
      <div className="px-panel grid gap-2 p-2">
        <div className="relative grid h-40 place-items-center overflow-hidden bg-(--em-ink-975)">
          <span key={shot} className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
            <HitBurst color={ELEMENT_INFO[el].color} big={big} fx={fx} />
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-sm">
          <select
            value={el}
            onChange={(e) => setEl(e.target.value as typeof el)}
            className="bg-(--em-ink-900) p-1"
          >
            {ELEMENTS.map((x) => (
              <option key={x} value={x}>
                {ELEMENT_INFO[x].th}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={big} onChange={(e) => setBig(e.target.checked)} />
            ท่าใหญ่
          </label>
          <button
            type="button"
            className="px-key ml-auto px-3 py-1"
            onClick={() => setShot((s) => s + 1)}
          >
            ลองตี
          </button>
        </div>
      </div>
    </div>
  );
}

type Tool = "pen" | "erase" | "pick";
function PixelEditor({
  grid,
  name,
  onChange,
  onReset,
}: {
  grid: Grid;
  name: string;
  onChange: (g: Grid) => void;
  onReset: () => void;
}) {
  const [g, setG] = useState<Grid>(() => grid.map((r) => [...r]));
  const [color, setColor] = useState("#ffffff");
  const [tool, setTool] = useState<Tool>("pen");
  const [mirror, setMirror] = useState(false);
  const [down, setDown] = useState(false);
  const palette = useMemo(
    () => [...new Set(g.flat().filter((c): c is string => !!c))].slice(0, 24),
    [g],
  );

  const paint = (x: number, y: number) => {
    if (tool === "pick") {
      const c = g[y]?.[x];
      if (c) setColor(c);
      setTool("pen");
      return;
    }
    const c = tool === "erase" ? null : color;
    if (g[y]?.[x] === c && (!mirror || g[y][W - 1 - x] === c)) return;
    const next = g.map((r) => [...r]);
    const row = next[y];
    if (!row) return;
    row[x] = c;
    if (mirror) row[W - 1 - x] = c;
    setG(next);
    onChange(next);
  };

  const png = () => {
    const cv = document.createElement("canvas");
    cv.width = W * 8;
    cv.height = H * 8;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    g.forEach((r, y) =>
      r.forEach((c, x) => {
        if (!c) return;
        ctx.fillStyle = c;
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }),
    );
    const a = document.createElement("a");
    a.href = cv.toDataURL("image/png");
    a.download = `${name}.png`;
    a.click();
  };

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_12rem]">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        shapeRendering="crispEdges"
        className="max-h-[70vh] w-full touch-none select-none bg-[repeating-conic-gradient(#2a2438_0_25%,#1d1828_0_50%)] bg-[length:12px_12px]"
        onPointerDown={() => setDown(true)}
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
        role="img"
        aria-label={`ภาพ ${name} ขนาด ${W}x${H}`}
      >
        {g.map((r, y) =>
          r.map((c, x) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={c ?? "transparent"}
              stroke="#ffffff10"
              strokeWidth={0.04}
              onPointerDown={(e) => {
                const el = e.target as Element;
                if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
                paint(x, y);
              }}
              onPointerEnter={() => down && paint(x, y)}
            />
          )),
        )}
      </svg>
      <div className="grid h-fit gap-2 text-sm">
        <div className="px-panel grid place-items-center p-2">
          <Pixels grid={g} className="px-idle h-24 w-20" />
        </div>
        <div className="flex gap-1">
          {(["pen", "erase", "pick"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tool === t}
              onClick={() => setTool(t)}
              className={cn("px-key flex-1 py-1", tool === t && "px-key-gold")}
            >
              {{ pen: "ปากกา", erase: "ยางลบ", pick: "ดูดสี" }[t]}
            </button>
          ))}
        </div>
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-9 w-full"
          aria-label="สี"
        />
        <div className="flex flex-wrap gap-1">
          {palette.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={cn(
                "size-6 border border-black",
                c === color && "outline outline-2 outline-white",
              )}
              style={{ background: c }}
              aria-label={c}
            />
          ))}
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
          วาดสมมาตรซ้ายขวา
        </label>
        <button type="button" className="px-key py-1" onClick={png}>
          ส่งออก PNG
        </button>
        <button type="button" className="px-key py-1" onClick={onReset}>
          กลับเป็นภาพเดิม
        </button>
      </div>
    </div>
  );
}
