import { cn } from "@empire/ui";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { count, guessModel } from "@/lib/compare";
import type { Kind, Pc } from "@/lib/scan";

const CARDS = 5;
const STICKS = 8;
const PORTS = 10;
const PER_STICK = 10;

/** What is drawn inside the case. Only what fits is drawn, the numbers below the case are exact. */
export function parts({ plugins, mcp, skills }: Pc["scan"]) {
  const names = [...new Set([...plugins].sort((x, y) => +y.on - +x.on).map((p) => p.name))];
  const shown = names.length > CARDS ? names.slice(0, CARDS - 1) : names;
  return {
    cards: shown,
    more: names.length - shown.length,
    sticks: Math.min(STICKS, Math.ceil(count(skills) / PER_STICK)),
    ports: mcp.slice(0, PORTS).map((m) => m.status === "ok"),
  };
}

const at = (vars: Record<`--${string}`, number>) => vars as CSSProperties;

/** A block standing on the board: its front, its top and both sides. */
function Block({
  className,
  y,
  children,
}: {
  className: string;
  y?: number;
  children?: ReactNode;
}) {
  return (
    <div className={cn("vs-block", className)} style={at({ "--y": y ?? 0 })}>
      <i className="top" />
      <i className="l" />
      <i className="r" />
      <span>{children}</span>
    </div>
  );
}

const lean = (e: PointerEvent<HTMLDivElement>) => {
  if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = e.currentTarget.getBoundingClientRect();
  const { style } = e.currentTarget;
  style.setProperty("--px", String((e.clientX - box.left) / box.width - 0.5));
  style.setProperty("--py", String((e.clientY - box.top) / box.height - 0.5));
};

/** The computer drawn as an open case. Each part stands for one thing Claude Code has on it. */
export function Rig({ pc, right, onPick }: { pc: Pc; right?: boolean; onPick: (k: Kind) => void }) {
  const { scan } = pc;
  const { cards, more, sticks, ports } = parts(scan);
  const model = guessModel(scan.model);
  const [family, version] = model.split(" ");
  const links: { part: Kind; name: string; is: string }[] = [
    { part: "plugins", name: "ปลั๊กอิน", is: "การ์ดที่เสียบเพิ่ม ให้ Claude มีเครื่องมือใหม่" },
    { part: "mcp", name: "MCP", is: "สายที่ต่อไปหาโปรแกรมอื่น" },
    { part: "skills", name: "สกิล", is: "แรม 1 แท่งคือวิธีทำงาน 10 เรื่องที่สอนไว้" },
  ];
  return (
    <div className={cn("vs-rig", right && "vs-right")}>
      <div
        className="vs-scene"
        aria-hidden
        onPointerMove={lean}
        onPointerLeave={(e) => {
          e.currentTarget.removeAttribute("style");
        }}
      >
        <div className="vs-case">
          <i className="vs-wall back" />
          <i className="vs-wall floor" />
          <i className="vs-wall roof" />
          <i className="vs-wall far" />
          <div className="vs-wall face">
            <b />
            {ports.map((ok, i) => (
              <i key={i} data-on={ok} style={at({ "--x": i % 2, "--y": i >> 1 })} />
            ))}
          </div>
          <div className="vs-board">
            <Block className="vs-chip">
              <small>โมเดล</small>
              {family || "ไม่ทราบ"}
              {version && <em>{version}</em>}
            </Block>
            <div className="vs-ram">
              {Array.from({ length: STICKS }, (_, i) =>
                i < sticks ? <Block key={i} className="vs-stick" /> : <i key={i} />,
              )}
            </div>
            {cards.map((name, i) => (
              <Block key={name} className="vs-card" y={i}>
                {name}
              </Block>
            ))}
            {more > 0 && (
              <Block className="vs-card" y={cards.length}>
                อีก {more} ตัว
              </Block>
            )}
          </div>
        </div>
      </div>
      <ul className="vs-parts">
        <li>
          <a href="#h-job" data-part="model">
            <b>{model || "ไม่ทราบโมเดล"}</b>
            <small>ชิปกลางเครื่อง คือโมเดลที่คิดและเขียนโค้ด</small>
          </a>
        </li>
        {links.map(({ part, name, is }) => (
          <li key={part}>
            <a
              href="#h-diff"
              data-part={part}
              onClick={() => {
                onPick(part);
              }}
            >
              <b>
                {name} {count(scan[part])} ตัว
              </b>
              <small>{is}</small>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
