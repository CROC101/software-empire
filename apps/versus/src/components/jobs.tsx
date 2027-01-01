import { useRef, useState, type CSSProperties } from "react";
import { JOBS, MODELS, type Bench, type Job } from "@/lib/bench";
import { benchOf, guessModel, level, need, ranking, score, type Ready } from "@/lib/compare";
import { nameOf } from "@/lib/sample";
import type { Pc } from "@/lib/scan";

type Side = { pc: Pc; model: string; tone: string | undefined };
const READY: Record<Ready, string> = {
  ready: "พร้อมใช้",
  half: "มี แต่ยังใช้ไม่ได้ทันที",
  none: "ไม่มี",
};
const show = (value: number, { unit }: Bench) =>
  value.toLocaleString("en-US", { minimumFractionDigits: unit ? 1 : 0 }) + unit;
const bar = (n: number) => ({ "--n": n }) as CSSProperties;

function rivals(sides: Side[], job: Job) {
  const near = sides.map(({ model }) => {
    const l = level(model, benchOf(job));
    return l ? (l.near?.model ?? "ไม่มีค่ายอื่นในสนามนี้") : "ไม่มีคะแนน";
  });
  const same = near.every((n) => n === near[0]);
  const text = same ? near[0] : sides.map(({ pc }, i) => `${pc.label} ${near[i]}`).join(", ");
  return `${text}${job.exact ? "" : "\u00a0*"}`;
}

export function Jobs({ a, b }: { a: Pc; b: Pc }) {
  const [models, setModels] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState(0);
  const modelOf = (pc: Pc) => models[pc.id] ?? guessModel(pc.scan.model);
  const sides: Side[] = [
    { pc: a, model: modelOf(a), tone: undefined },
    { pc: b, model: modelOf(b), tone: "g" },
  ];
  const job = JOBS[picked];
  const answer = useRef<HTMLDivElement>(null);

  return (
    <section aria-labelledby="h-job" className="vs-part">
      <div className="vs-bar">
        <h2 id="h-job">ทุกสายงาน DEV</h2>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
          {sides.map(({ pc, model }) => (
            <label key={pc.id} className="vs-pick">
              โมเดลของ {pc.label}
              <select
                value={model}
                onChange={(e) => {
                  setModels({ ...models, [pc.id]: e.target.value });
                }}
              >
                <option value="">ไม่ทราบ</option>
                {MODELS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <div className="vs-tray">
        <div className="vs-sheet">
          <div className="vs-strip text-sm">
            {sides.map(({ pc, tone }) => (
              <mark key={pc.id} className={tone}>
                {nameOf(pc)}
              </mark>
            ))}
            พร้อมใช้กี่เรื่องจาก 5
          </div>
          <div className="vs-jobs">
            {JOBS.map((j, i) => (
              <button
                key={j.name}
                type="button"
                aria-pressed={i === picked}
                onClick={() => {
                  setPicked(i);
                  // on a phone the answer is below all the jobs; side by side this moves nothing
                  requestAnimationFrame(() => answer.current?.scrollIntoView({ block: "nearest" }));
                }}
              >
                <span>
                  {j.name}
                  <small>{rivals(sides, j)}</small>
                </span>
                <span className="vs-scores">
                  {sides.map(({ pc, tone }) => (
                    <span key={pc.id}>
                      <i className={tone} style={bar(score(pc.scan, j) / 5)} />
                      <em aria-label={`${pc.label} ${score(pc.scan, j)} จาก 5`}>
                        {score(pc.scan, j)}/5
                      </em>
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </div>
          <p className="vs-foot">
            ใต้ชื่อสายงานคือโมเดลค่ายอื่นที่คะแนนใกล้โมเดลของเครื่องนั้นที่สุด เครื่องหมาย *
            คือยังไม่พบสนามสอบตรงสาย จึงใช้สนามใกล้เคียง
          </p>
        </div>
        <div className="vs-sheet" ref={answer}>
          {job && <Detail job={job} sides={sides} />}
        </div>
      </div>
    </section>
  );
}

function Detail({ job, sides }: { job: Job; sides: Side[] }) {
  const bench = benchOf(job);
  const [low, high] = bench.axis ?? [0, 100];
  const levels = sides.map(({ model }) => level(model, bench));
  return (
    <div className="vs-job" aria-live="polite">
      <h3 className="vs-hand">{job.name}</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">เรื่อง</th>
            {sides.map(({ pc }) => (
              <th key={pc.id} scope="col">
                {nameOf(pc)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {job.needs.map((n) => (
            <tr key={n.label}>
              <th scope="row">{n.label}</th>
              {sides.map(({ pc }) => (
                <td key={pc.id} data-ready={need(pc.scan, n)}>
                  {READY[need(pc.scan, n)]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <h4>โมเดลที่ใช้อยู่ระดับไหน</h4>
      {sides.map(({ pc, model }, i) => {
        const l = levels[i];
        if (!model)
          return <p key={pc.id}>{pc.label} ไม่ได้บอกชื่อโมเดล เลือกได้ที่หัวของส่วนนี้</p>;
        if (!l)
          return (
            <p key={pc.id}>
              {pc.label} ใช้ {model} ซึ่งไม่มีคะแนนในตารางนี้
            </p>
          );
        return (
          <p key={pc.id}>
            {nameOf(pc)} ใช้ {model}{" "}
            {l.model !== model && `ยังไม่มีคะแนนในตารางนี้ จึงดูรุ่นก่อนคือ ${l.model} `}
            ได้ {show(l.value, bench)} อันดับ {l.rank} จาก {l.of}{" "}
            {l.near ? (
              <>
                ค่ายอื่นที่คะแนนใกล้สุดคือ{" "}
                <mark>
                  {l.near.model} {show(l.near.value, bench)}
                </mark>
              </>
            ) : (
              "ไม่มีค่ายอื่นในตารางนี้"
            )}
          </p>
        );
      })}
      {sides.some((s) => s.pc.scan.model.includes("opusplan")) && (
        <p className="vs-note">
          opusplan คือ Opus วางแผน Sonnet เขียนโค้ด หน้านี้จึงเริ่มเทียบด้วย Sonnet รุ่นล่าสุด
        </p>
      )}
      <ol className="vs-rank">
        {ranking(bench).map((r) => (
          <li key={r.model} data-me={levels.some((l) => l?.model === r.model) || undefined}>
            <span>{r.rank}</span>
            <span>{r.model}</span>
            <i
              className={bench.axis ? "dot" : undefined}
              style={bar((r.value - low) / (high - low))}
            />
            <span>{show(r.value, bench)}</span>
          </li>
        ))}
      </ol>
      <p className="vs-note">
        {!job.exact && "สายนี้ยังไม่พบสนามสอบที่ตรงสาย จึงใช้สนามที่ใกล้เคียง "}
        <a href={bench.src} target="_blank" rel="noopener noreferrer">
          {bench.name}
        </a>{" "}
        ({bench.by})
        {bench.axis &&
          ` จุดวางบนช่วง ${show(low, bench)} ถึง ${show(high, bench)} เพราะคะแนนแบบนี้ไม่ได้เริ่มจากศูนย์`}
      </p>
    </div>
  );
}
