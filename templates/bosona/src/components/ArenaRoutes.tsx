"use client";
import { base } from "@/lib/base";
import { useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  ArrowUp,
  Award,
  ChartNoAxesColumn,
  Check,
  CodeXml,
  Equal,
  ImageIcon,
  Maximize2,
  Swords,
  Trophy,
  Video,
  X,
} from "lucide-react";
import { art } from "@/lib/art";
import { arenaTypes } from "@/lib/directory";
import { Jump, useRemember, type ProductProps } from "./RouteUI";
import "./arena-routes.css";

type Model = [name: string, mark: string, points: number, percent: number, count: number];
type Match = [description: string, first: number, second: number];
type Vote = { round: number; choice: "A" | "B" | "Tie" };
const video: Model[] = [
  ["Happy Tidal", "tidal.svg", 1140, 68.8, 67157],
  ["Lyra Video 2", "lyra.svg", 1103, 65.7, 25029],
  ["Comet 4.5 Preview", "comet.svg", 1073, 61.1, 21396],
  ["Driftline 2.5", "74.png", 1066, 56.4, 61976],
  ["ORRIN-2.5", "113.svg", 1050, 55.5, 5781],
  ["Driftline 2.0", "74.png", 980, 48.1, 72697],
  ["ORRIN-2", "113.svg", 980, 47.6, 72743],
  ["Tidal 3.0", "tidal.svg", 944, 45.3, 72648],
  ["Quarry 3.1 Video", "Q", 937, 42, 32599],
  ["Comet 4.0", "comet.svg", 889, 39.8, 72481],
];
const images: Model[] = [
  ["Parley Image 2.6", "parley.svg", 1182, 71.5, 35801],
  ["Tiny Mango 3", "mango.svg", 1164, 67.3, 42845],
  ["Bosona Echo", "mark.svg", 1128, 62.8, 19583],
  ["Stillwater 4.5", "74.png", 1104, 59.7, 31500],
  ["Quill 2", "F", 1052, 54.1, 26733],
  ["Comet Image", "comet.svg", 989, 46.1, 17564],
];
const code: Model[] = [
  ["Parley-ADA", "parley.svg", 1159, 68.3, 12645],
  ["Sage Large 5", "sage.svg", 1143, 65.6, 19982],
  ["Twin", "mango.svg", 1116, 59.7, 16283],
  ["Sage Medium 5", "sage.svg", 1066, 54.4, 5846],
  ["Parley-5", "parley.svg", 1048, 51.6, 16982],
  ["Lyra Text", "lyra.svg", 968, 42.4, 17654],
];
const topics: Record<string, { question: string; intro: string; cover: number; rounds: Match[] }> =
  {
    Video: {
      question: "Which AI makes the best videos?",
      intro: "Compare how different models handle camera movement, lighting and action.",
      cover: 272,
      rounds: [
        ["A late-night chase on city streets", 80, 272],
        ["A confrontation in the mountains", 81, 136],
        ["A character caught in a moment of doubt", 318, 320],
      ],
    },
    Image: {
      question: "Which AI makes the best images?",
      intro: "Compare framing, texture and visual detail across still images.",
      cover: 295,
      rounds: [
        ["Expressive close-up with a dramatic red palette", 295, 191],
        ["A city avenue in the morning light", 237, 239],
        ["A manga close-up before the action starts", 304, 128],
      ],
    },
    LLM: {
      question: "Which LLM codes the best videos?",
      intro: "Explore how code translates a visual idea into a finished scene.",
      cover: 210,
      rounds: [
        ["An unexpected encounter in a stylized landscape", 210, 226],
        ["A character in fast motion", 220, 224],
        ["A busy urban intersection", 239, 237],
      ],
    },
    Motion: {
      question: "Which code model makes motion feel natural?",
      intro: "Judge composition and rhythm in a selection of motion graphics.",
      cover: 116,
      rounds: [
        ["A punchy poster with oversized typography", 163, 166],
        ["A character in a burst of color", 116, 224],
        ["A striking title for an action film", 156, 283],
      ],
    },
    Film: {
      question: "Which model tells the strongest story?",
      intro: "Look at the mood, shot choice and lighting behind a film still.",
      cover: 320,
      rounds: [
        ["A character alone in the evening", 320, 318],
        ["A tense meeting", 285, 289],
        ["A narrow escape", 80, 272],
      ],
    },
    Blender: {
      question: "Which model builds the best 3D scenes?",
      intro: "Compare depth, materials and lighting in rendered environments.",
      cover: 81,
      rounds: [
        ["A towering creature faces a tiny opponent", 81, 83],
        ["An armored fighter in a fantasy world", 136, 283],
        ["The sun cutting across the city", 237, 239],
      ],
    },
  };
const listFor = (kind: string) => (kind === "Video" ? video : kind === "Image" ? images : code);
const arenaUrl = (kind: string) => "/arena/" + kind.toLowerCase();
const categoryLinks = ["Video", "LLM", "Image"];
const icons = [Video, CodeXml, ImageIcon];
const format = (v: number) => v.toLocaleString("en-US");
function Mark({ model }: { model: Model }) {
  return (
    <span className={"ar-mark" + (model[1] === "mark.svg" ? " ar-hf" : "")}>
      {model[1].includes(".") ? <img src={base + "/art/" + model[1]} alt="" /> : model[1]}
    </span>
  );
}
function ModeLinks({ go, path }: ProductProps) {
  return (
    <nav aria-label="Arena modes" className="ar-links">
      {arenaTypes.map((name) => (
        <Jump key={name} go={go} href={arenaUrl(name)} current={path === arenaUrl(name)}>
          {name}
        </Jump>
      ))}
    </nav>
  );
}

function Battle({ props, kind }: { props: ProductProps; kind: string }) {
  const topic = topics[kind];
  const models = listFor(kind);
  const [votes, save] = useRemember<Vote[]>("arena-votes-" + kind, []);
  const [cursor, setCursor] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Vote["choice"] | null>(null);
  const [zoom, setZoom] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const round = cursor ?? (votes.length ? votes[0].round + 1 : 0);
  const [brief, first, second] = topic.rounds[round % topic.rounds.length];
  const pair = round % 2 ? [second, first] : [first, second];
  const entries = [
    models[round % models.length],
    models[(round + 1 + (round % (models.length - 1))) % models.length],
  ];
  function vote(choice: Vote["choice"]) {
    if (outcome) return;
    setCursor(round);
    setOutcome(choice);
    save([{ round, choice }, ...votes].slice(0, 100));
  }
  function next() {
    setOutcome(null);
    setCursor(round + 1);
  }
  return (
    <main className="ar-page ar-battle">
      <div className="ar-upper">
        <Jump href="/arena" go={props.go}>
          <ArrowLeft size={16} />
          Leaderboard
        </Jump>
        <ModeLinks {...props} />
        <span>
          <Award size={17} />
          {votes.length} local votes
        </span>
      </div>
      <div className="ar-match-title">
        <span>
          {kind} Arena · Round {round + 1}
        </span>
        <h1>{brief}</h1>
        <p aria-live="polite">
          {outcome
            ? "Vote saved on this device. The model names are now visible."
            : "Choose the stronger frame. The models stay hidden until you vote."}
        </p>
      </div>
      <div className="ar-frames">
        {pair.map((id, i) => {
          const name = i === 0 ? "A" : "B";
          const selected = outcome === name;
          return (
            <article key={name} className={selected ? "ar-win" : ""}>
              <button
                className="ar-photo"
                aria-label={"Enlarge frame " + name}
                onClick={() => {
                  setZoom(i);
                  modal.current?.showModal();
                }}
              >
                <img alt={brief + ", frame " + name} src={art(id)} />
                <span>{name}</span>
                <Maximize2 size={19} />
              </button>
              <button disabled={!!outcome} className="ar-pick" onClick={() => vote(name)}>
                {outcome ? (
                  <>
                    <Mark model={entries[i]} />
                    {entries[i][0]}
                    {selected && <Check size={17} />}
                  </>
                ) : (
                  <>
                    Vote for {name}
                    <ArrowUpRight size={16} />
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>
      <div className="ar-vote-row">
        {!outcome ? (
          <>
            <button className="hf-btn glass" onClick={() => vote("Tie")}>
              <Equal size={16} />
              Tie
            </button>
            <button className="hf-btn glass" onClick={next}>
              Skip
              <ArrowRight size={15} />
            </button>
          </>
        ) : (
          <button className="hf-btn" onClick={next}>
            Next round
            <ArrowRight size={16} />
          </button>
        )}
      </div>
      <p className="ar-fine">
        Demo rounds use still images and sample model pairings. Votes stay in this browser.
      </p>
      {votes.length > 0 && (
        <details className="ar-recent">
          <summary>Recent votes</summary>
          {votes.slice(0, 8).map(({ round, choice }) => (
            <p key={round}>
              <span>#{round + 1}</span>
              {topic.rounds[round % topic.rounds.length][0]}
              <b>{choice}</b>
            </p>
          ))}
        </details>
      )}
      <dialog ref={modal} className="ar-modal" onClick={() => modal.current?.close()}>
        <button aria-label="Close preview">
          <X />
        </button>
        <img src={art(pair[zoom])} alt={brief} />
      </dialog>
    </main>
  );
}

type Rank = {
  model: Model;
  score: number;
  rate: number;
  votes: number;
  index: number;
  cost: number;
  time: number;
};
function rankings(kind: string, filter: number) {
  const models = listFor(kind);
  return models
    .flatMap((model, index) => {
      if (kind === "Video" && filter === 2 && model[0] === "Comet 4.5 Preview") return [];
      const shift = filter ? ((index * 13 + filter * 19) % 39) - 19 : 0;
      return [
        {
          model,
          index,
          score: model[2] + shift,
          rate: model[3] + shift / 10,
          votes: Math.round(model[4] * [1, 0.59, 0.41, 0.3][filter]),
          cost: (((index * 31 + 52) % 79) + 6) / 100,
          time: ((index * 43 + 71) % 109) + 8,
        },
      ];
    })
    .sort((a, b) => b.score - a.score);
}

function Metrics({ rows }: { rows: Rank[] }) {
  const [axis, setAxis] = useState<"cost" | "time">("cost");
  const [log, setLog] = useState(false);
  const peak = Math.max(...rows.map((row) => row[axis]));
  const floor = Math.min(...rows.map((row) => row.score)) - 30;
  const range = rows[0].score + 35 - floor;
  return (
    <div className="ar-box ar-plot">
      <div className="ar-title">
        <h2>Quality, cost and speed</h2>
        <div className="ar-controls">
          <button onClick={() => setAxis("cost")} aria-pressed={axis === "cost"}>
            Cost
          </button>
          <button onClick={() => setAxis("time")} aria-pressed={axis === "time"}>
            Time
          </button>
        </div>
      </div>
      <p>Sample score by {axis === "cost" ? "cost in US dollars" : "generation time in seconds"}</p>
      <div className="ar-graph">
        {[0, 0.25, 0.5, 0.75, 1].map((n) => (
          <span key={n} style={{ bottom: n * 100 + "%" }}>
            {Math.round(floor + n * range)}
          </span>
        ))}
        {rows.map(({ model, score, cost, time }) => {
          const metric = axis === "cost" ? cost : time;
          const x = metric / peak;
          const position = (log ? Math.log10(1 + 9 * x) : x) * 96;
          const note =
            model[0] +
            " · " +
            score +
            " / " +
            (axis === "cost" ? "$" + metric.toFixed(2) : metric + "s");
          return (
            <button
              key={model[0]}
              style={{
                left: position + "%",
                bottom: (100 * (score - floor)) / range + "%",
              }}
              aria-label={note}
            >
              <Mark model={model} />
              <small style={position < 50 ? { left: 0, right: "auto" } : undefined}>{note}</small>
            </button>
          );
        })}
      </div>
      <div className="ar-legend">
        <span>0</span>
        <div className="ar-controls">
          <button onClick={() => setLog(false)} aria-pressed={!log}>
            Linear
          </button>
          <button onClick={() => setLog(true)} aria-pressed={log}>
            Log
          </button>
        </div>
        <span>{axis === "cost" ? "$" + peak : peak + "s"}</span>
      </div>
    </div>
  );
}

function Breakdown({ rows }: { rows: Rank[] }) {
  const [head, setHead] = useState(false);
  const criteria = ["Composition", "Lighting & color", "Detail", "Consistency", "Visual impact"];
  const labels = head ? rows.map((row) => row.model[0]) : criteria;
  return (
    <div className="ar-box">
      <div className="ar-title">
        <h2>{head ? "Head to head" : "By criteria"}</h2>
        <div className="ar-controls">
          <button aria-pressed={!head} onClick={() => setHead(false)}>
            Criteria
          </button>
          <button aria-pressed={head} onClick={() => setHead(true)}>
            Matchups
          </button>
        </div>
      </div>
      <p>
        {head
          ? "How often each row beats the model in each column."
          : "Sample win rates for each creative criterion."}
      </p>
      <div className="ar-scroll">
        <table className="ar-heat">
          <thead>
            <tr>
              <th scope="col">{head ? "Model" : "Criterion"}</th>
              {rows.map((row) => (
                <th key={row.index} scope="col" title={row.model[0]} aria-label={row.model[0]}>
                  <Mark model={row.model} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, i) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {rows.map((r, j) => {
                  const rate = head
                    ? Math.round(100 / (1 + 10 ** ((r.score - rows[i].score) / 400)))
                    : Math.round(r.rate + ((r.index * 7 + i * 5) % 13) - 6);
                  return (
                    <td
                      key={r.index}
                      style={{
                        background:
                          head && i === j
                            ? "#242424"
                            : "rgb(173 223 75 / " + Math.max(0.04, (rate - 25) / 110) + ")",
                      }}
                    >
                      {head && i === j ? "·" : rate + "%"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Board(props: ProductProps) {
  const [kind, setKind] = useState("Video");
  const [filter, setFilter] = useState(0);
  const [sort, setSort] = useState<"score" | "rate" | "votes">("score");
  const [ascending, setAscending] = useState(false);
  const [compare, setCompare] = useState(false);
  const [models, setModels] = useState([0, 1]);
  const rows = rankings(kind, filter);
  const arranged = [...rows].sort((a, b) => (a[sort] - b[sort]) * (ascending ? 1 : -1));
  const change = (value: string) => {
    setKind(value);
    setFilter(0);
    setModels([0, 1]);
    setCompare(false);
  };
  const options =
    kind === "LLM"
      ? ["Overall", "Motion", "Film", "Blender"]
      : ["Overall", "Text to " + kind, "Reference to " + kind];
  const mode = kind === "LLM" && filter ? options[filter] : kind;
  const nextTopic = topics[mode];
  const columns = [
    ["score", "Score"],
    ["rate", "Win rate"],
    ["votes", "Votes"],
  ] as const;
  return (
    <main className="ar-page ar-board">
      <aside>
        <div className="ar-rail">
          <h2>
            <Trophy size={18} />
            Leaderboard
          </h2>
          {categoryLinks.map((name, i) => {
            const Icon = icons[i];
            return (
              <button key={name} onClick={() => change(name)} aria-pressed={name === kind}>
                <Icon size={16} />
                {name === "LLM" ? "Code to Video (LLM)" : name}
              </button>
            );
          })}
          <h3>Explore</h3>
          <button onClick={() => setCompare(!compare)} aria-pressed={compare}>
            <ChartNoAxesColumn size={16} />
            Compare models <small>New</small>
          </button>
        </div>
      </aside>
      <div className="ar-content">
        <section className="ar-hero">
          <img src={art(nextTopic.cover)} alt="" />
          <div>
            <span>
              <Swords size={18} />
              Bosona Arena
            </span>
            <h1>{nextTopic.question}</h1>
            <p>{nextTopic.intro}</p>
            <Jump href={arenaUrl(mode)} className="hf-btn" go={props.go}>
              Start Arena
              <ArrowUpRight size={17} />
            </Jump>
          </div>
        </section>
        <div className="ar-title ar-options">
          <div className="ar-controls">
            {options.map((option, i) => (
              <button
                key={option}
                aria-pressed={i === filter}
                onClick={() => {
                  setFilter(i);
                  setModels([0, 1]);
                }}
              >
                {option}
              </button>
            ))}
          </div>
          <span>Sample leaderboard</span>
        </div>
        {compare && (
          <div className="ar-box ar-compare">
            <div className="ar-title">
              <h2>Compare models</h2>
              <button onClick={() => setCompare(false)} aria-label="Close comparison">
                <X size={18} />
              </button>
            </div>
            <div className="ar-pairs">
              {models.map((which, i) => {
                const row = rows[which] || rows[i];
                return (
                  <section key={i}>
                    <select
                      aria-label={"Model " + (i + 1)}
                      value={which}
                      onChange={(e) =>
                        setModels(models.map((m, j) => (i === j ? Number(e.target.value) : m)))
                      }
                    >
                      {rows.map((r, j) => (
                        <option key={r.index} value={j} disabled={models[1 - i] === j}>
                          {r.model[0]}
                        </option>
                      ))}
                    </select>
                    <b>{row.score}</b>
                    <span>Score</span>
                    <b>{row.rate.toFixed(1)}%</b>
                    <span>Win rate</span>
                    <b>{format(row.votes)}</b>
                    <span>Votes</span>
                  </section>
                );
              })}
            </div>
          </div>
        )}
        <div className="ar-highlights">
          <section className="ar-box">
            <div className="ar-title">
              <h2>{mode} Top 5</h2>
              <Trophy size={17} />
            </div>
            <div className="ar-top">
              {rows.slice(0, 5).map(({ model, score }, i) => (
                <div key={model[0]}>
                  <span>{i + 1}</span>
                  <Mark model={model} />
                  <b>{model[0]}</b>
                  <i>
                    <em style={{ width: ((score - 800) / (rows[0].score - 800)) * 100 + "%" }} />
                  </i>
                  <strong>{score}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="ar-box">
            <div className="ar-title">
              <h2>New releases</h2>
              <Award size={17} />
            </div>
            {[video[4], code[3], code[1]].map((model, i) => (
              <button
                className="ar-release"
                key={model[0]}
                onClick={() => {
                  change(i ? "LLM" : "Video");
                  setModels([i === 0 ? 4 : i === 1 ? 3 : 1, 0]);
                  setCompare(true);
                }}
              >
                <Mark model={model} />
                <span>
                  {model[0]}
                  <small>{i ? "Code to Video (LLM)" : "Video"}</small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </section>
        </div>
        <div className="ar-box ar-ranking">
          <div className="ar-title">
            <h2>{mode} leaderboard</h2>
            <Jump go={props.go} href={arenaUrl(mode)}>
              Start Arena
              <ArrowUpRight size={16} />
            </Jump>
          </div>
          <div className="ar-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Model</th>
                  {columns.map(([key, label]) => (
                    <th
                      scope="col"
                      key={key}
                      aria-sort={sort === key ? (ascending ? "ascending" : "descending") : "none"}
                    >
                      <button
                        onClick={() => {
                          setSort(key);
                          setAscending(sort === key ? !ascending : false);
                        }}
                      >
                        {label}
                        {sort === key ? (
                          ascending ? (
                            <ArrowUp size={12} />
                          ) : (
                            <ArrowDown size={12} />
                          )
                        ) : null}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {arranged.map((row) => (
                  <tr key={row.index}>
                    <td>{rows.indexOf(row) + 1}</td>
                    <th scope="row">
                      <span>
                        <Mark model={row.model} />
                        {row.model[0]}
                      </span>
                    </th>
                    <td>{row.score}</td>
                    <td>{row.rate.toFixed(1)}%</td>
                    <td>{format(row.votes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <Breakdown rows={rows} />
        <Metrics rows={rows} />
        <section className="ar-box">
          <h2>More arenas</h2>
          <ModeLinks {...props} />
        </section>
        <p className="ar-fine">
          Illustrative data for this offline demo.{" "}
          <a href="https://higgsfield.ai" target="_blank" rel="noopener noreferrer">
            Layout modelled on Higgsfield ↗
          </a>
        </p>
      </div>
    </main>
  );
}

export default function ArenaRoutes(props: ProductProps) {
  const kind = arenaTypes.find((name) => arenaUrl(name) === props.path);
  return kind ? <Battle key={kind} kind={kind} props={props} /> : <Board {...props} />;
}
