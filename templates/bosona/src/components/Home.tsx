"use client";
import { base } from "@/lib/base";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  NotebookText,
  Eye,
  Sparkles,
  Cpu,
  Play,
  Pause,
  Check,
} from "lucide-react";
import { blogs, features, films, news, posters, type Create, type Open } from "@/lib/content";
import { art } from "@/lib/art";
import Collection from "./Collection";
import "./home.css";

type Props = {
  go: (path: string) => void;
  create: Create;
  open: Open;
  start: () => void;
  pricing: () => void;
  favoriteIds: number[];
  onFavorite: (id: number) => void;
  th: boolean;
  tasks: number[] | null;
};
function Rail({
  children,
  label,
  small = false,
}: {
  children: ReactNode;
  label: string;
  small?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState([true, false]);
  useEffect(() => {
    const track = el.current!;
    const sync = () =>
      setAt([track.scrollLeft < 3, track.scrollLeft + track.clientWidth >= track.scrollWidth - 3]);
    const ro = new ResizeObserver(sync);
    ro.observe(track);
    track.addEventListener("scroll", sync);
    return () => {
      ro.disconnect();
      track.removeEventListener("scroll", sync);
    };
  }, []);
  function slide(dir: number) {
    const track = el.current!;
    const unit = track.children[0].getBoundingClientRect().width + 16;
    track.scrollBy({ left: dir * unit * Math.max(1, Math.floor(track.clientWidth / unit)) });
  }
  return (
    <div className={"rail " + (small ? "small" : "")} role="region" aria-label={label}>
      <div
        className="rail-track"
        ref={el}
        style={{
          maskImage:
            "linear-gradient(to right," +
            (at[0] ? "black" : "transparent") +
            " 0%,black var(--fade),black calc(100% - var(--fade))," +
            (at[1] ? "black" : "transparent") +
            " 100%)",
        }}
      >
        {children}
      </div>
      {[-1, 1].map((dir, i) => (
        <button
          type="button"
          key={dir}
          className={"rail-arrow " + (dir < 0 ? "prev" : "next")}
          disabled={at[i]}
          aria-label={(dir < 0 ? "Previous " : "Next ") + label}
          onClick={() => slide(dir)}
        >
          {dir < 0 ? <ChevronLeft /> : <ChevronRight />}
        </button>
      ))}
    </div>
  );
}

function HighlightPoster({
  frames,
  index,
  playing,
}: {
  frames: number[];
  index: number;
  playing: boolean;
}) {
  const poster = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [frame, setFrame] = useState(0);
  const [mounted, setMounted] = useState(1);
  useEffect(() => {
    if (!playing) return;
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const watch = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    watch.observe(poster.current!);
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      watch.disconnect();
      setVisible(false);
    };
  }, [playing]);
  useEffect(() => {
    if (!playing || !visible) return;
    const next = (frame + 1) % frames.length;
    // Keep the current poster in place until its replacement is decoded.
    let stopped = false;
    const prepare = window.setTimeout(() => setMounted((n) => Math.max(n, next + 1)), 1500);
    const advance = window.setTimeout(async () => {
      const image = poster.current?.querySelectorAll("img")[next];
      if (!image) return;
      try {
        await image.decode();
        if (!stopped && !document.hidden) setFrame(next);
      } catch {
        // A missing frame should leave the last working poster visible.
      }
    }, 3600);
    return () => {
      stopped = true;
      clearTimeout(prepare);
      clearTimeout(advance);
    };
  }, [frame, frames, playing, visible]);
  return (
    <span className="poster" ref={poster}>
      {frames.slice(0, mounted).map((n, i) => (
        <img
          key={n}
          alt=""
          loading={i === 0 && index > 1 ? "lazy" : "eager"}
          fetchPriority={i === 0 && index === 0 ? "high" : "auto"}
          className={i === frame ? "visible" : ""}
          src={art(n)}
        />
      ))}
    </span>
  );
}

function Highlights({ create, open }: Pick<Props, "create" | "open">) {
  const [play, setPlay] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlay(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return (
    <section className="headlines">
      <Rail label="highlights">
        {news.map(({ frames, title, mode, model }, index) => (
          <button
            className="highlight"
            key={title}
            onClick={() => (mode ? create(mode, model) : open(frames[0], title))}
          >
            <HighlightPoster frames={frames} index={index} playing={!!play && index < 3} />
            <strong>{title}</strong>
          </button>
        ))}
      </Rail>
      <button
        className="motion"
        onClick={() => setPlay(!play)}
        aria-label={play ? "Pause highlights" : "Play highlights"}
      >
        {play ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
      </button>
    </section>
  );
}
function Promo({ start, pricing, tasks, th, create, open }: Props) {
  const cta = th ? "เริ่มต้นใช้งาน" : "Get started";
  return (
    <section className="promo-row" aria-label="Featured models">
      <div className={"deal" + (tasks ? " tasks" : "")}>
        {tasks ? (
          <>
            <div>
              <h2>
                {tasks.length === 3 ? "All tasks complete" : "Complete 3 tasks"}
                <br />& get <mark>63% off</mark>
              </h2>
              <p>{tasks.length}/3 tasks completed · Local demo</p>
              <button className="hf-btn white" onClick={pricing}>
                See plans
              </button>
            </div>
            <div className="checklist">
              {["Try Tiny Mango 3", "Explore MCP", "Explore Driftline 2.6"].map((x, i) => (
                <button
                  key={x}
                  onClick={() =>
                    i === 1
                      ? open(63, "Bosona MCP")
                      : create(i ? "Video" : "Image", i ? "Driftline 2.6" : "Tiny Mango 3")
                  }
                >
                  <i>{tasks.includes(i) && <Check size={14} />}</i>
                  {x}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2>
              <span>
                Tiny Mango 3{" "}
                <span className="iconstack" aria-hidden="true">
                  {["74.png", "mango.svg", "parley.svg"].map((x) => (
                    <i key={x}>
                      <img src={base + "/art/" + x} alt="" />
                    </i>
                  ))}
                </span>
              </span>{" "}
              <span>+ Parley Image 2.6</span>
              <br />
              {th ? "รับ" : "With"} <mark>{th ? "ส่วนลดพิเศษ" : "Extra discount"}</mark>
            </h2>
            <button className="hf-btn white" onClick={start}>
              {cta}
            </button>
          </>
        )}
      </div>
      <div className="model-grid">
        {features.map((item) => (
          <button
            key={item.name}
            className="model"
            onClick={() => (item.mode ? create(item.mode, item.name) : open(item.art, item.name))}
          >
            <span className="model-icon">
              <img alt="" src={base + "/art/" + item.icon} />
            </span>
            {item.badge && (
              <span className={"flag " + (item.badge === "4K" ? "blue" : "")}>{item.badge}</span>
            )}
            <b>
              {item.art === 63 ? (
                <>
                  <span>Bosona </span>MCP for Sage
                </>
              ) : (
                item.name
              )}
            </b>
            <small>{item.description}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
function SectionTitle({
  children,
  click,
  th,
  expanded,
}: {
  children: ReactNode;
  click: () => void;
  th: boolean;
  expanded: boolean;
}) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      <button onClick={click} aria-expanded={expanded}>
        {expanded ? (th ? "ย่อ" : "Show less") : th ? "ดูทั้งหมด" : "See all"}
      </button>
    </div>
  );
}
function Blog({
  first = false,
  open,
  th,
  go,
}: Pick<Props, "open" | "th" | "go"> & { first?: boolean }) {
  const ordered = first ? blogs : [...blogs.slice(4), ...blogs.slice(0, 4)];
  return (
    <section id={first ? "mcp" : "learn"} className="articles">
      <SectionTitle th={th} expanded={false} click={() => go(first ? "/community/blogs" : "/blog")}>
        {first
          ? "Bosona MCP just leveled up"
          : th
            ? "เรียนรู้จากบล็อกของเรา"
            : "Learn from our blogs"}
      </SectionTitle>
      <div className="blogs-list">
        {ordered.slice(0, 4).map(({ title, id }) => (
          <button key={id} onClick={() => open(id, title)}>
            <img src={art(id)} loading="lazy" alt="" />
            <span>
              <NotebookText size={16} /> Blog
            </span>
            <h3>{title}</h3>
          </button>
        ))}
      </div>
    </section>
  );
}
function Anime({ create, open, th, go }: Pick<Props, "create" | "open" | "th" | "go">) {
  const [active, setActive] = useState(0);
  const [id, title, , summary] = films[active];
  const cards = posters.map((name, i) => (
    <button className="film-poster" key={name} aria-label={name} onClick={() => open(i + 90, name)}>
      <img src={art(i + 90)} loading="lazy" alt="" />
    </button>
  ));
  return (
    <section className="anime" id="anime">
      <SectionTitle th={th} expanded={false} click={() => go("/community/projects")}>
        {th ? "สร้างอนิเมะเรื่องแรกของคุณ" : "Make your first anime"}
      </SectionTitle>
      <div className="anime-layout">
        <button className="feature-film" onClick={() => open(id, title)}>
          <img loading="lazy" key={id} alt="" src={art(id)} />
          <strong>{title}</strong>
          <span>{summary}</span>
        </button>
        <div className="play-list">
          <h3>Anime Studio</h3>
          <p>Make your first anime, start to finish</p>
          {films.map(([n, name, views], i) => (
            <button key={name} aria-pressed={i === active} onClick={() => setActive(i)}>
              <img loading="lazy" src={art(n)} alt="" />
              <span>
                {name}
                <small>
                  <Eye size={15} />
                  {views} views
                </small>
              </span>
            </button>
          ))}
          <div>
            <button className="hf-btn" onClick={() => create("Studios", "Anime Studio", summary)}>
              <Sparkles size={18} fill="currentColor" />
              Generate in Anime Studio
            </button>
            <span>
              Created by <b>Bosona</b>
            </span>
          </div>
        </div>
      </div>
      <Rail label="anime posters" small>
        {cards}
      </Rail>
    </section>
  );
}
export default function Home(props: Props) {
  const { create, open, th, favoriteIds, onFavorite } = props;
  return (
    <main className="hf-main" id="home">
      <h1 className="hf-screen-reader">Bosona creative suite</h1>
      <div className="hf-stack">
        <Highlights {...props} />
        <Promo {...props} />
        <section id="contests" className="contest">
          <img className="contest-bg" src={art(75)} alt="" />
          <div className="contest-mark">
            <img src={base + "/art/wordmark.svg"} alt="Bosona" />
            <h2>
              Animation
              <br />
              <span>Contest</span>
            </h2>
          </div>
          <div className="winners">
            Prize pool <span>✦　25 Winners</span>
          </div>
          <img className="prize" src={base + "/art/prize.svg"} alt="Sample prize" />
          <button className="hf-btn" onClick={() => open(75, "Bosona Animation Contest")}>
            {th ? "เข้าร่วม" : "Participate"}
          </button>
        </section>
        <Blog go={props.go} open={open} th={th} first />
        <Anime {...props} />
        <section className="orrin">
          <div>
            <img className="orrin-art" src={art(108)} loading="lazy" alt="" />
            <img className="orrin-logo" src={art(110)} alt="ORRIN 2.5" loading="lazy" />
            <p>
              High quality　 <span>Full HD</span>　 |　30s
            </p>
            <h3>Create cinematic videos with the new ORRIN 2.5</h3>
            <div>
              <button className="hf-btn" onClick={() => create("Video", "ORRIN 2.5")}>
                <Sparkles size={16} />
                Try Orrin 2.5
              </button>
              <button className="hf-btn glass" onClick={() => open(119, blogs[7].title)}>
                Read article
              </button>
            </div>
          </div>
          <div>
            <img className="orrin-art" src={art(111)} loading="lazy" alt="" />
            <h2>
              <span>ORRIN-2</span>
              <br />
              Open weight now
            </h2>
            <p>Train a LoRA on Bosona GPUs to keep your style consistent across videos</p>
            <div>
              <button className="hf-btn white" onClick={() => create("Agentic", "GPU")}>
                <Cpu size={16} />
                Run on GPU
              </button>
              <button className="hf-btn glass" onClick={() => open(111, "ORRIN-2")}>
                Explore and download
              </button>
            </div>
          </div>
        </section>
        <Blog go={props.go} open={open} th={th} />
        <Collection
          onOpen={open}
          onCreate={create}
          favoriteIds={favoriteIds}
          onFavorite={onFavorite}
        />
      </div>
    </main>
  );
}
