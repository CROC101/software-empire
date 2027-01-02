"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Eye,
  Heart,
  Layers,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { art } from "@/lib/art";
import { cinema, films, projects, moreProjects, type Work } from "../lib/social";
import "./collection.css";

type CollectionProps = {
  onOpen: (id: number, title: string) => void;
  onCreate: (mode: "Image" | "Video" | "Studios", model: string, prompt: string) => void;
  favoriteIds: number[];
  onFavorite: (id: number, title?: string) => void;
};

type Example = [id: number, title: string, model: string, prompt: string];

const examples: Example[] = [
  [
    122,
    "Unbothered",
    "Lyra 2",
    "In a crowded living room a guest stays perfectly still as the party blurs around her. Handheld, warm tungsten light.",
  ],
  [
    124,
    "Mirror Swap",
    "Otherworld",
    "Two friends in a bathroom mirror transform into animated versions of themselves. Keep their surprised expressions.",
  ],
  [
    126,
    "Football Showstopper",
    "Mirage",
    "Track a striker in red through a packed stadium. A sudden slow-motion volley sends the ball into the top corner.",
  ],
  [
    128,
    "Sea Cliff",
    "Overrun",
    "Animated close-up of a windswept face on a sea cliff. Rough black linework against an ochre sky.",
  ],
  [
    130,
    "Rooftop duel",
    "Anime Studio",
    "Two martial artists face off on a temple rooftop. A low camera catches the first strike under a deep blue sky.",
  ],
  [
    132,
    "Burning 2026 Into 2027",
    "Lyra 2",
    "A figure runs along a beach at dusk. Orange sparks trace the turning year across the sky.",
  ],
  [
    134,
    "Anime Squad Closeups",
    "Otherworld",
    "Intercut close-ups of three friends preparing for a mission. Cold, high-contrast ink shading.",
  ],
];
const effects = [
  "Classroom Brawl",
  "A shield maiden holds the mountain",
  "Every touch explodes",
  "A stolen hat",
  "I’ll protect you",
  "Wasteland clash",
  "A duel at dawn",
  "Crowd rush",
  "Secret mission",
  "Fight at sundown",
  "Escape the arena",
  "Winning point",
  "Dinner is served",
];
const effectIds = [209, 210, 212, 214, 216, 218, 220, 222, 224, 226, 228, 230, 232];
const tools = [
  [332, "Short Drama"],
  [333, "Mirage"],
  [334, "Control Room"],
] as const;
const views = (n: number) => (n >= 1000 ? n / 1000 + "K" : n) + " views";

function Header({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="cf-head">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

function Rail({
  title,
  children,
  styleName,
}: {
  title: string;
  children: ReactNode;
  styleName: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<"start" | "middle" | "end">("start");
  function move(direction: number) {
    const el = ref.current;
    if (el)
      el.scrollBy({
        left: direction * el.clientWidth * 0.85,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  return (
    <div className={"cf-rail " + styleName}>
      <div
        className="cf-scroll"
        ref={ref}
        role="region"
        aria-label={title}
        onScroll={(e) => {
          const el = e.currentTarget;
          setEdge(
            el.scrollLeft <= 2
              ? "start"
              : el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
                ? "end"
                : "middle",
          );
        }}
      >
        {children}
      </div>
      <button
        type="button"
        className="cf-prev"
        disabled={edge === "start"}
        aria-label={"Previous " + title}
        onClick={() => move(-1)}
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        className="cf-next"
        disabled={edge === "end"}
        aria-label={"More " + title}
        onClick={() => move(1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}

function Remixes({ onCreate, onOpen }: Pick<CollectionProps, "onCreate" | "onOpen">) {
  const [filter, setFilter] = useState("Popular");
  const [expanded, setExpanded] = useState(false);
  const list = examples.filter(([, , model]) => filter === "Popular" || model === filter);
  const cards = list.map(([id, title, model, prompt]) => (
    <article className="cf-remix" key={id}>
      <button type="button" className="cf-cover" onClick={() => onOpen(id, title)}>
        <img loading="lazy" src={art(id)} alt="" />
        <span>
          <b>{title}</b>
          <small>{model}</small>
        </span>
      </button>
      <button
        type="button"
        className="cf-copy"
        aria-label={"Recreate " + title}
        onClick={() => onCreate(model === "Anime Studio" ? "Studios" : "Video", model, prompt)}
      >
        <Layers size={14} /> Recreate
      </button>
    </article>
  ));
  return (
    <section id="recreate">
      <Header title="Recreate">
        <div className="cf-filters">
          {["Popular", "Overrun", "Anime Studio", "Mirage", "Otherworld", "Lyra 2"].map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cf-btn"
          aria-expanded={expanded}
          onClick={() => {
            setFilter("Popular");
            setExpanded(!expanded);
          }}
        >
          {expanded ? "Show less" : "See all"}
        </button>
      </Header>
      {expanded || filter !== "Popular" ? (
        <div className="cf-inline">{cards}</div>
      ) : (
        <Rail title="recreations" styleName="cf-tall">
          {cards}
        </Rail>
      )}
    </section>
  );
}

function Showcase({ onOpen }: Pick<CollectionProps, "onOpen">) {
  const [film, setFilm] = useState(0);
  const [id, title, author] = films[film];
  return (
    <div className="cf-feature">
      <button
        type="button"
        className="cf-main"
        onClick={() => onOpen(id, title)}
        aria-label={"View " + title}
      >
        <img loading="lazy" src={art(id)} alt="" />
        <span>
          <b>{title}</b>
          <small>Created by {author}</small>
        </span>
      </button>
      <div className="cf-playlist">
        {films.map(([item, label, , count], i) => (
          <button type="button" key={item} aria-pressed={film === i} onClick={() => setFilm(i)}>
            <img loading="lazy" src={art(item)} alt="" />
            <span>
              <b>{label}</b>
              <small>
                <Eye size={14} />
                {views(count)}
              </small>
            </span>
          </button>
        ))}
        <button type="button" className="cf-action" onClick={() => onOpen(id, title)}>
          Watch &amp; Explore <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function Projects({
  items,
  title,
  onOpen,
  onFavorite,
  favoriteIds,
  featured = false,
}: { items: Work[]; title: string; featured?: boolean } & Omit<CollectionProps, "onCreate">) {
  const [filter, setFilter] = useState("Featured");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const visible = items.filter(
    ([id, name, author]) =>
      (filter !== "Saved" || favoriteIds.includes(id)) &&
      (name + " " + author).toLowerCase().includes(query.trim().toLowerCase()),
  );
  if (filter === "Most viewed") visible.sort((a, b) => b[3] - a[3]);
  return (
    <section aria-label={title}>
      <Header title={title}>
        <div className="cf-commands">
          <button
            type="button"
            aria-expanded={showSearch}
            aria-label={"Search " + title}
            className="cf-btn"
            onClick={() => {
              setShowSearch(!showSearch);
              setQuery("");
            }}
          >
            {showSearch ? <X size={16} /> : <Search size={16} />}
          </button>
          <select
            aria-label={"Filter " + title}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>Featured</option>
            <option>Most viewed</option>
            <option>Saved</option>
          </select>
          <button
            type="button"
            aria-expanded={expanded}
            className="cf-btn"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Show less" : "See all"}
          </button>
        </div>
      </Header>
      {showSearch && (
        <input
          type="search"
          className="cf-field"
          autoFocus
          aria-label={"Find films in " + title}
          placeholder="Search by title or creator"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setShowSearch(false);
              setQuery("");
            }
          }}
        />
      )}
      {featured && !showSearch && filter === "Featured" && <Showcase onOpen={onOpen} />}
      <div className="cf-grid">
        {visible
          .slice(0, expanded || query.trim() || filter === "Saved" ? visible.length : 8)
          .map(([id, name, author, count]) => {
            const saved = favoriteIds.includes(id);
            return (
              <article key={id}>
                <button
                  type="button"
                  className="cf-project"
                  aria-label={"View " + name + " by " + author}
                  onClick={() => onOpen(id, name)}
                >
                  <span>
                    <img loading="lazy" src={art(id)} alt="" />
                  </span>
                  <b>{author}</b>
                  <small>{views(count)}</small>
                </button>
                <button
                  type="button"
                  className="cf-like"
                  aria-label={(saved ? "Unsave " : "Save ") + name}
                  aria-pressed={saved}
                  onClick={() => onFavorite(id, name)}
                >
                  <Heart size={16} fill={saved ? "currentColor" : "none"} />
                </button>
              </article>
            );
          })}
      </div>
      {!visible.length && (
        <div role="status" className="cf-empty">
          {query.trim() ? "No matching projects" : "No projects saved in this collection."}{" "}
          <button
            type="button"
            className="cf-btn"
            onClick={() => {
              setQuery("");
              setFilter("Featured");
            }}
          >
            Show featured
          </button>
        </div>
      )}
    </section>
  );
}

function Arena({ onCreate }: Pick<CollectionProps, "onCreate">) {
  const [vote, setVote] = useState<string>();
  const options = ["Happy Tidal", "Lyra 2"];
  return (
    <section id="arena">
      <Header title="Arena" />
      <div className="cf-compare">
        {options.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={vote === name}
            aria-label={"Vote for " + name}
            onClick={() => setVote(vote === name ? undefined : name)}
          >
            <img loading="lazy" src={art(i ? 239 : 237)} alt="" />
            <span>
              {vote === name ? <Check size={16} /> : null}
              {vote ? name : "Vote for this model"}
            </span>
          </button>
        ))}
        <b>VS</b>
      </div>
      <div className="cf-result" aria-live="polite">
        {vote ? (
          <>
            <span>
              Selected <b>{vote}</b>
            </span>
            <button
              type="button"
              className="cf-btn"
              onClick={() =>
                onCreate(
                  "Video",
                  vote,
                  "Rush through the streets of Manhattan from a low angle, morning light between skyscrapers.",
                )
              }
            >
              Try this model
            </button>
            <button type="button" className="cf-btn" onClick={() => setVote(undefined)}>
              Reset
            </button>
          </>
        ) : (
          <span>Which city shot feels more cinematic?</span>
        )}
      </div>
    </section>
  );
}

export default function Collection({ onOpen, onCreate, onFavorite, favoriteIds }: CollectionProps) {
  const gallery = { onOpen, onFavorite, favoriteIds };
  return (
    <div id="community" className="cf-feed">
      <Remixes onOpen={onOpen} onCreate={onCreate} />
      <Projects title="Community Highlights" items={projects} featured {...gallery} />
      <section id="driftline" aria-label="Driftline 2.6">
        <div className="cf-promo">
          <img loading="lazy" src={art(191)} alt="" />
          <div>
            <strong>Driftline 2.6</strong>
            <p>
              Sci-Fi Thriller <span>4K Ultra HD</span> 2026
            </p>
            <button
              type="button"
              className="cf-action"
              onClick={() =>
                onCreate(
                  "Video",
                  "Driftline 2.6",
                  "The camera closes in on a face in crimson light. A thin beam catches the eyes as the room goes dark.",
                )
              }
            >
              <Sparkles size={16} /> Try Driftline 2.6
            </button>
          </div>
        </div>
        <Rail title="films" styleName="cf-posters">
          {cinema.map((name, i) => (
            <button type="button" key={name} onClick={() => onOpen(i + 194, name)}>
              <img loading="lazy" alt={name} src={art(i + 194)} />
            </button>
          ))}
        </Rail>
      </section>
      <section id="comet">
        <Header title="Comet 4.5">
          <button
            type="button"
            className="cf-btn"
            onClick={() => onCreate("Video", "Comet 4.5", "")}
          >
            Try Comet 4.5
          </button>
        </Header>
        <Rail title="Comet 4.5 examples" styleName="cf-effects">
          {effectIds.map((id, i) => (
            <button
              type="button"
              key={id}
              aria-label={"Recreate " + effects[i]}
              onClick={() =>
                onCreate(
                  "Video",
                  "Comet 4.5",
                  effects[i] +
                    ". Fast-cut anime action, dynamic perspective and detailed painted backgrounds.",
                )
              }
            >
              <img loading="lazy" src={art(id)} alt="" />
              <span>
                <Layers size={15} /> Recreate
              </span>
            </button>
          ))}
        </Rail>
      </section>
      <Arena onCreate={onCreate} />
      <section>
        <Header title="New on Bosona" />
        <div className="cf-tools">
          {["Overrun", "Lyra 2", "Comet 4.5"].map((model, i) => (
            <button type="button" key={model} onClick={() => onCreate("Video", model, "")}>
              <img loading="lazy" src={art(257 + i)} alt={model} />
            </button>
          ))}
        </div>
      </section>
      <Projects title="Made by the Community" items={moreProjects} {...gallery} />
      <section id="recommended">
        <Header title="Recommended for you" />
        <div className="cf-tools">
          {tools.map(([id, model]) => (
            <button
              type="button"
              key={id}
              onClick={() => onCreate(model === "Mirage" ? "Video" : "Studios", model, "")}
            >
              <img loading="lazy" src={art(id)} alt={model} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
