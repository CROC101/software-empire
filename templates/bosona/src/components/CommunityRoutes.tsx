"use client";
import { base, link } from "@/lib/base";
import { titles as socialHeadings } from "@/lib/social-titles";
import { useRef, useState, useEffect, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Eye,
  Heart,
  Maximize2,
  Search,
  Clapperboard,
  Check,
  Plus,
  Layers2,
  X,
  BookOpen,
  Trophy,
} from "lucide-react";
import { art } from "../lib/art";
import { blogs, type Create, type Open } from "../lib/content";
import {
  communityTabs,
  profiles,
  programs,
  contests,
  activeContests,
  socialProjects,
  genres,
} from "../lib/social";
import "./community-routes.css";

type Project = (typeof socialProjects)[number];
type Props = {
  path: string;
  go: (url: string) => void;
  open: Open;
  create: Create;
  favorite: (id: number, title?: string) => void;
  favoriteIds: number[];
};
type Go = Props["go"];
const catalog = socialProjects.filter((p) => p.author !== "bosona.studio");
const originals = socialProjects.filter((p) => p.author === "bosona.studio");
const views = (n: number) =>
  n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "K" : String(n);
const features = catalog.filter((p) => [144, 147, 148].includes(p.id));
const premieres = originals.filter((p) => [83, 193, 106].includes(p.id));
const descriptions: Record<number, string> = {
  144: "A folded boat leaves the kitchen sink and follows the gutter down to the river.",
  147: "The town rents daylight by the hour. Tonight nobody has paid, and one clerk goes looking for the switch.",
  148: "Twelve orders, one stove and a cook who promised to close early.",
  83: "The harbour lamps go out one by one, and the keeper rows out to see who is doing it.",
  106: "The river splits the town. Two ferry pilots have one night to swap sides.",
  193: "A new fighter enters the arena. On the other side of the gate, a world is watching.",
  260: "A message reaches a remote outpost just as the sky opens.",
  262: "An exceptional dinner service takes a fiery turn.",
};
const shotIds = [
  122, 124, 126, 128, 130, 132, 134, 209, 210, 212, 214, 216, 218, 220, 222, 224, 226, 228, 230,
  232, 304, 318, 320, 324,
];
const followingKey = "hf-community-following-v1";

function LinkTo({
  to,
  go,
  children,
  className,
  active,
}: {
  to: string;
  go: Go;
  children: ReactNode;
  className?: string;
  active?: boolean;
}) {
  return (
    <a
      href={link(to)}
      className={className}
      aria-current={active ? "page" : undefined}
      onClick={(e) => {
        if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
function Head({ children, to, go }: { children: ReactNode; to?: string; go: Go }) {
  return (
    <div className="soc-row">
      <h2>{children}</h2>
      {to && (
        <LinkTo to={to} go={go}>
          See all <ChevronRight size={16} />
        </LinkTo>
      )}
    </div>
  );
}
function Avatar({ user }: { user: string }) {
  const hue = Array.from(user).reduce((sum, c) => sum + c.charCodeAt(0) * 7, 0) % 360;
  return (
    <i
      className="soc-avatar"
      style={{
        background: "linear-gradient(145deg,hsl(" + hue + " 55% 68%),hsl(" + hue + " 59% 23%))",
      }}
    >
      {user[0].toUpperCase()}
    </i>
  );
}
function Feature({ list, go }: { list: Project[]; go: Go }) {
  const [index, setIndex] = useState(0);
  const item = list[index];
  return (
    <div className="soc-feature">
      <img key={item.id} src={art(item.id)} alt="" />
      <div>
        <h2>{item.title}</h2>
        <p>{descriptions[item.id]}</p>
        <div className="soc-tools">
          <LinkTo className="soc-button soc-primary" to={item.path} go={go}>
            <Clapperboard size={17} /> Watch & Explore
          </LinkTo>
          <LinkTo className="soc-credit" to={"/@" + item.author} go={go}>
            <Avatar user={item.author} />
            <span>
              Created by<b>{item.author}</b>
            </span>
          </LinkTo>
        </div>
      </div>
      <div className="soc-playlist">
        {list.map((p, i) => (
          <button key={p.id} aria-pressed={i === index} onClick={() => setIndex(i)}>
            <img src={art(p.id)} alt="" />
            <b>{p.title}</b>
          </button>
        ))}
      </div>
    </div>
  );
}
function Filter({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="soc-filter">
      {items.map((label) => (
        <button key={label} aria-pressed={label === value} onClick={() => onChange(label)}>
          {label}
        </button>
      ))}
    </div>
  );
}
export default function CommunityRoutes(props: Props) {
  return <Social key={props.path} {...props} />;
}
function Social({ path, go, create, open, favoriteIds, favorite }: Props) {
  const [following, setFollowing] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Featured");
  const [scope, setScope] = useState("All projects");
  const [genre, setGenre] = useState("All genres");
  const [choice, setChoice] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<Project | null>(null);
  const detail = socialProjects.find((p) => p.path === path);
  const contest = contests.find((c) => path === "/contests/" + c[0]);
  const program = programs.find((p) => path === p.path);
  const profile = profiles.find((u) => path === "/@" + u);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(followingKey) ?? "[]");
      if (Array.isArray(saved)) setFollowing(saved.filter((c) => profiles.includes(c)));
    } catch {}
    if (contest) {
      const tab = new URLSearchParams(location.search).get("tab");
      if (tab === "winners" || tab === "submissions") setChoice("Submissions");
      if (tab === "rules") setChoice("Rules");
    }
  }, [contest]);
  useEffect(() => {
    if (preview) dialog.current?.showModal();
  }, [preview]);
  function follow(user: string) {
    const next = following.includes(user)
      ? following.filter((u) => u !== user)
      : [...following, user];
    setFollowing(next);
    try {
      localStorage.setItem(followingKey, JSON.stringify(next));
    } catch {}
  }
  const followControl = (user: string) => (
    <button
      className="soc-button"
      aria-pressed={following.includes(user)}
      onClick={() => follow(user)}
    >
      {following.includes(user) ? (
        <>
          <Check size={14} /> Following
        </>
      ) : (
        <>
          <Plus size={14} /> Follow
        </>
      )}
    </button>
  );
  function save(id: number, title: string) {
    const liked = favoriteIds.includes(id);
    return (
      <button
        className="soc-like"
        aria-label={(liked ? "Unsave " : "Save ") + title}
        aria-pressed={liked}
        onClick={() => favorite(id, title)}
      >
        <Heart size={17} fill={liked ? "currentColor" : "none"} />
      </button>
    );
  }
  const projectGrid = (list: Project[]) => (
    <div className="soc-grid">
      {list.map((item) => (
        <article key={item.id}>
          <LinkTo go={go} to={item.path}>
            <img src={art(item.id)} loading="lazy" alt="" />
            <strong>{item.title}</strong>
          </LinkTo>
          <div className="soc-by">
            <LinkTo go={go} to={"/@" + item.author}>
              <Avatar user={item.author} />
              {item.author}
            </LinkTo>
            <span>
              {item.views ? (
                <>
                  <Eye size={13} />
                  {views(item.views)}
                </>
              ) : (
                item.genre
              )}
            </span>
          </div>
          {save(item.id, item.title)}
        </article>
      ))}
      {!list.length && <p className="soc-muted">No projects match these filters.</p>}
    </div>
  );
  const posterRow = (list: Project[]) => (
    <div className="soc-posters">
      {list.map((item) => (
        <LinkTo go={go} key={item.id} to={item.path}>
          <img loading="lazy" alt={item.title} src={art(item.id)} />
        </LinkTo>
      ))}
    </div>
  );
  const programList = (
    <div className="soc-programs">
      {programs.map((p) => (
        <LinkTo key={p.path} go={go} to={p.path}>
          <img loading="lazy" alt="" src={art(p.id)} />
          <small>{p.title}</small>
          <strong>{p.highlight}</strong>
          <span>
            Learn more <ArrowRight size={15} />
          </span>
        </LinkTo>
      ))}
    </div>
  );
  const matched = (s: string) => s.toLowerCase().includes(search.trim().toLowerCase());
  const sortByViews = sort === "Most viewed";
  const toolbar = (items: string[], withProjectSort = false) => (
    <div className="soc-tools soc-toolbar">
      <Filter items={items} value={choice || items[0]} onChange={setChoice} />
      {withProjectSort && (
        <>
          <select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
            {["All genres", "Short film", "Action", "Fantasy"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select aria-label="Collection" value={scope} onChange={(e) => setScope(e.target.value)}>
            {["All projects", "Following", "Saved"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </>
      )}
      <select value={sort} aria-label="Sort" onChange={(e) => setSort(e.target.value)}>
        <option>Featured</option>
        <option>{path === "/community/blogs" ? "By tool" : "Most viewed"}</option>
        <option>A–Z</option>
      </select>
    </div>
  );
  const clear = (
    <button
      className="soc-button"
      onClick={() => {
        setScope("All projects");
        setChoice("");
        setGenre("All genres");
        setSearch("");
      }}
    >
      Reset filters
    </button>
  );
  const authorById = (id: number) =>
    [116, 119, 318, 320].includes(id) ? "bosona.echo" : "bosona.studio";
  const authorWorks = (u: string) => socialProjects.filter((p) => p.author === u);
  const authorViews = (u: string) => authorWorks(u).reduce((n, p) => n + p.views, 0);
  const creators = profiles.filter(
    (user) =>
      matched(user) &&
      (choice !== "Following" || following.includes(user)) &&
      (choice !== "Talents" || authorWorks(user).length > 1),
  );
  if (sortByViews) creators.sort((a, b) => authorViews(b) - authorViews(a));
  if (sort === "A–Z") creators.sort();
  const articles = blogs.filter(
    (b) => matched(b.title) && (choice !== "Following" || following.includes(authorById(b.id))),
  );
  if (sort === "A–Z") articles.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "By tool") articles.sort((a, b) => a.mode.localeCompare(b.mode));
  const posts = (limit?: number) => (
    <div className="soc-grid">
      {articles.slice(0, limit).map((b) => (
        <article key={b.id}>
          <button onClick={() => open(b.id, b.title)}>
            <img loading="lazy" alt="" src={art(b.id)} />
            <strong>{b.title}</strong>
          </button>
          <div className="soc-by">
            <LinkTo to={"/@" + authorById(b.id)} go={go}>
              <Avatar user={authorById(b.id)} />
              {authorById(b.id)}
            </LinkTo>
            <BookOpen size={14} />
          </div>
        </article>
      ))}
      {!articles.length && clear}
    </div>
  );
  const contestPage = path === "/community/contests";
  const home = path === "/community";
  const shots = path === "/community/generations";
  const works = catalog.filter(
    (p) =>
      matched([p.title, p.author, p.genre].join(" ")) &&
      (!choice || choice === "All" || p.genre === choice) &&
      (scope === "All projects" ||
        (scope === "Following" ? following.includes(p.author) : favoriteIds.includes(p.id))) &&
      (genre === "All genres" ||
        ([260, 272, 283, 293, 158, 179, 156].includes(p.id)
          ? "Action"
          : [264, 274, 270, 147, 148, 176, 171, 188].includes(p.id)
            ? "Fantasy"
            : "Short film") === genre),
  );
  if (sortByViews) works.sort((a, b) => b.views - a.views);
  if (sort === "A–Z") works.sort((a, b) => a.title.localeCompare(b.title));
  const shotList = shotIds.filter(
    (id, i) =>
      matched(authorById(id) + " " + (i % 3 ? "Video" : "Image")) &&
      (!choice ||
        choice === "All" ||
        (choice === "My favorites"
          ? favoriteIds.includes(id)
          : choice === (i % 3 ? "Video" : "Image"))),
  );
  const tab =
    communityTabs.find((t) => t[1] === path)?.[0] ??
    (detail ? "Projects" : profile ? "Creators" : "Home");
  const mainHeading = (first: string, second: string, photo: number) => (
    <div className="soc-hd">
      <img src={art(photo)} alt="" />
      <h1>
        {first} <span>{second}</span>
      </h1>
    </div>
  );
  return (
    <main className="soc">
      {!contest && !program && (
        <div className="soc-sub">
          <nav aria-label="Community">
            {communityTabs.map(([name, url]) => (
              <LinkTo key={url} go={go} to={url} active={tab === name}>
                {name}
              </LinkTo>
            ))}
          </nav>
          {["Projects", "Creators", "Blogs", "Shots"].includes(tab) && !profile && !detail && (
            <label className="soc-search">
              <Search size={16} />
              <input
                type="search"
                aria-label={"Search " + tab}
                placeholder={"Search " + tab.toLowerCase()}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          )}
        </div>
      )}
      {home && (
        <>
          <h1 className="hf-screen-reader">Community</h1>
          <Feature list={features} go={go} />
          <Head go={go} to="/community/creators">
            Featured creators
          </Head>
          <div className="soc-strip">
            {profiles.slice(0, 14).map((u) => (
              <LinkTo key={u} go={go} to={"/@" + u}>
                <Avatar user={u} />
                <b>{u}</b>
                <small>{views(authorViews(u))} views</small>
              </LinkTo>
            ))}
          </div>
          <Head go={go} to="/community/projects">
            Projects
          </Head>
          {projectGrid(catalog.slice(0, 8))}
          <Head go={go}>Creator programs</Head>
          {programList}
          <Head go={go} to="/academy">
            Workshops
          </Head>
          <div className="soc-workshop">
            <img loading="lazy" alt="" src={art(136)} />
            <div>
              <h2>AI Filmmaking Workshop</h2>
              <p>Plan a sequence, build a character reference and test your first camera move.</p>
              <LinkTo className="soc-button" to="/academy" go={go}>
                Explore Academy <ArrowRight size={16} />
              </LinkTo>
            </div>
          </div>
          <Head go={go} to="/community/blogs">
            Learn from our blog
          </Head>
          {posts(4)}
        </>
      )}
      {path === "/community/projects" && (
        <>
          {mainHeading("Creators’ open projects.", "From shorts to films.", 260)}
          {toolbar(["All", ...genres], true)}
          {projectGrid(works)}
          {!works.length && clear}
        </>
      )}
      {path === "/community/creators" && (
        <>
          {mainHeading("Creative minds.", "Worth following.", 285)}
          {toolbar(["All Creators", "Talents", "Following"])}
          <div className="soc-creators">
            {creators.map((u) => (
              <article key={u}>
                <LinkTo to={"/@" + u} go={go}>
                  <img loading="lazy" src={art(authorWorks(u)[0].id)} alt="" />
                  <Avatar user={u} />
                  <b>{u}</b>
                  <small>
                    {authorWorks(u)[0].genre} · {views(authorViews(u))} views
                  </small>
                </LinkTo>
                {followControl(u)}
              </article>
            ))}
            {!creators.length && clear}
          </div>
        </>
      )}
      {path === "/community/blogs" && (
        <>
          {mainHeading("Creators’ playbooks.", "Learn how it’s made.", 80)}
          {toolbar(["All posts", "Following"])}
          {posts()}
        </>
      )}
      {shots && (
        <>
          {mainHeading("Find inspiration.", "Share your best.", 191)}
          <Filter
            items={["All", "Video", "Image", "My favorites"]}
            value={choice || "All"}
            onChange={setChoice}
          />
          <div className="soc-shots">
            {shotList.map((id) => (
              <article key={id}>
                <img alt="" loading="lazy" src={art(id)} />
                {save(id, "Shot by " + authorById(id))}
                <div>
                  <LinkTo go={go} to={"/@" + authorById(id)}>
                    @{authorById(id)}
                  </LinkTo>
                  <button
                    aria-label={"Recreate shot " + id}
                    onClick={() =>
                      create(
                        shotIds.indexOf(id) % 3 ? "Video" : "Image",
                        "",
                        "Cinematic study of light and shadow, textured colors, shot " + id,
                      )
                    }
                  >
                    <Layers2 size={15} /> Recreate
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!shotList.length && clear}
        </>
      )}
      {path === "/community/originals" && (
        <>
          <h1 className="hf-screen-reader">Bosona Originals</h1>
          <Feature list={premieres} go={go} />
          <Head go={go}>Newest movies</Head>
          {posterRow(originals.filter((p) => [201, 198, 197, 199, 195, 202, 203].includes(p.id)))}
          <Head go={go}>Top 10 on Bosona</Head>
          {posterRow(originals.filter((p) => p.id >= 199).slice(0, 10))}
          <Head go={go}>Anime shorts</Head>
          {posterRow(originals.filter((p) => p.id >= 90 && p.id <= 107))}
        </>
      )}
      {profile && (
        <>
          <div className="soc-profile">
            <img src={art(authorWorks(profile)[0].id)} alt="" />
            <Avatar user={profile} />
            <h1>{socialHeadings[path] || profile}</h1>
            <p>@{profile}</p>
            {followControl(profile)}
            <div className="soc-tools">
              <b>{authorWorks(profile).length} projects</b>
              <b>{views(authorViews(profile))} views</b>
            </div>
          </div>
          <Head go={go} to="/community/projects">
            Projects
          </Head>
          {projectGrid(authorWorks(profile))}
        </>
      )}
      {detail && (
        <>
          <LinkTo to="/community/projects" go={go} className="soc-back">
            <ArrowLeft size={16} /> Community / Projects / {detail.title}
          </LinkTo>
          <div className="soc-detail">
            <button aria-label="Expand artwork" onClick={() => setPreview(detail)}>
              <img src={art(detail.id)} alt={detail.title} />
              <Maximize2 size={19} />
            </button>
            <div>
              <h1>{socialHeadings[path] || detail.title}</h1>
              <div className="soc-tools">
                <LinkTo to={"/@" + detail.author} go={go} className="soc-credit">
                  <Avatar user={detail.author} />
                  {detail.author}
                </LinkTo>
                {followControl(detail.author)}
              </div>
              <p>
                {descriptions[detail.id] ||
                  "A " +
                    detail.genre.toLowerCase() +
                    " project by " +
                    detail.author +
                    ". Explore the key art or use its visual direction for your next scene."}
              </p>
              <div className="soc-tools">
                <span>{detail.genre}</span>
                {detail.views > 0 && <span>{views(detail.views)} views</span>}
              </div>
              <div className="soc-tools">
                <button
                  className="soc-button soc-primary"
                  onClick={() =>
                    create(
                      "Studios",
                      detail.genre === "Anime" ? "Anime Studio" : "Cinema Studio",
                      descriptions[detail.id] || detail.title,
                    )
                  }
                >
                  <Layers2 size={16} /> Create in Studio
                </button>
                {save(detail.id, detail.title)}
              </div>
            </div>
          </div>
          <Head go={go} to="/community/projects">
            More projects
          </Head>
          {projectGrid(
            socialProjects
              .filter((p) => p.id !== detail.id && p.genre === detail.genre)
              .slice(0, 4),
          )}
        </>
      )}

      {contestPage && (
        <>
          <div className="soc-row">
            <h1>Contests</h1>
          </div>
          <Filter
            items={["All", "In progress", "Finished"]}
            value={choice || "All"}
            onChange={setChoice}
          />
          <div className="soc-events">
            {contests
              .slice(0, 8)
              .filter(
                ([slug]) =>
                  !choice ||
                  choice === "All" ||
                  activeContests.includes(slug) === (choice === "In progress"),
              )
              .map(([slug, name, id, amount]) => (
                <LinkTo go={go} key={slug} to={"/contests/" + slug}>
                  <img alt="" src={art(id)} />
                  <small>{activeContests.includes(slug) ? "Live" : "Finished"}</small>
                  <strong>{amount}</strong>
                  <b>{name}</b>
                  <span>
                    View details <ChevronRight size={14} />
                  </span>
                </LinkTo>
              ))}
          </div>
          <Head go={go}>Weekly challenges</Head>
          {contests
            .slice(8)
            .filter(
              ([slug]) =>
                !choice ||
                choice === "All" ||
                activeContests.includes(slug) === (choice === "In progress"),
            )
            .map(([slug, name, id, amount]) => (
              <LinkTo className="soc-week" go={go} key={slug} to={"/contests/" + slug}>
                <img alt="" src={art(id)} />
                <b>{name}</b>
                <small>{amount}</small>
                <ChevronRight size={14} />
              </LinkTo>
            ))}
        </>
      )}
      {contest && (
        <>
          <div className="soc-row">
            <LinkTo to="/community/contests" go={go}>
              <ArrowLeft size={16} /> Contests
            </LinkTo>
            <Filter
              items={["General", "Rules", "Submissions"]}
              value={choice || "General"}
              onChange={setChoice}
            />
          </div>
          {!choice || choice === "General" ? (
            <>
              <div className={"soc-event " + (contest[2] === 75 ? "soc-animation" : "")}>
                <img src={art(contest[2])} alt="" />
                <img src={base + "/art/wordmark.svg"} alt="Bosona" />
                <h1>
                  {contest[2] === 75 ? (
                    <>
                      <span className="hf-screen-reader">Bosona </span>
                      {contest[1]}
                    </>
                  ) : path === "/contests/tidewall" ? (
                    "Tidewall Contest"
                  ) : (
                    socialHeadings[path] || contest[1]
                  )}
                </h1>
                {contest[2] === 75 ? (
                  <img src={base + "/art/prize.svg"} alt={contest[3]} />
                ) : (
                  <b>{contest[3]}</b>
                )}
                <div className="soc-tools">
                  <button
                    className="soc-button soc-primary"
                    onClick={() =>
                      create(
                        "Studios",
                        contest[2] === 75 ? "Anime Studio" : "Cinema Studio",
                        contest[4],
                      )
                    }
                  >
                    Create project
                  </button>
                  <button className="soc-button" onClick={() => setChoice("Rules")}>
                    Read the rules
                  </button>
                </div>
              </div>
              <Head go={go}>How it works</Head>
              <div className="soc-steps">
                {["Create your project", "Prepare your entry", "Explore submissions"].map(
                  (title, i) => (
                    <div key={title}>
                      <small>0{i + 1}</small>
                      <h3>{title}</h3>
                      <p>
                        {
                          [
                            contest[4],
                            "Choose a cover frame and give the project a title.",
                            "Open the submissions tab to browse sample projects.",
                          ][i]
                        }
                      </p>
                    </div>
                  ),
                )}
              </div>
            </>
          ) : choice === "Rules" ? (
            <>
              <Head go={go}>{contest[1]} • Rules</Head>
              <div className="soc-rules">
                <Trophy size={28} />
                <h2>{contest[3]}</h2>
                <p>{contest[4]}</p>
                <p>
                  Use original material and add a short description of your process. Only sample
                  entries are shown in this offline demo. No entry or prize is processed here.
                </p>
                <button className="soc-button" onClick={() => setChoice("Submissions")}>
                  Browse submissions
                </button>
              </div>
            </>
          ) : (
            <>
              <Head go={go}>{contest[1]} • Sample submissions</Head>
              {projectGrid(catalog.slice(contests.indexOf(contest), contests.indexOf(contest) + 8))}
            </>
          )}
        </>
      )}
      {program && (
        <>
          <div className="soc-event">
            <img src={art(program.id)} alt="" />
            <small>{program.label}</small>
            <h1>{socialHeadings[path] || program.title}</h1>
            <p>{program.text}</p>
            <div className="soc-tools">
              <button
                className="soc-button soc-primary"
                onClick={() => create("Studios", "Cinema Studio", program.text)}
              >
                Start a project
              </button>
              <button
                className="soc-button"
                onClick={() => setExpanded(!expanded)}
                aria-expanded={expanded}
              >
                How it works
              </button>
            </div>
          </div>
          {expanded && (
            <div className="soc-steps">
              {["Select a concept", "Assemble a portfolio", "Outline your next film"].map(
                (heading, i) => (
                  <div key={heading}>
                    <h3>{heading}</h3>
                    <p>
                      {
                        [
                          "Choose a topic and plan the first scene.",
                          "Save a few sample frames in your personal library.",
                          "Draft a one-paragraph pitch in Studio. This preview keeps your work on this device.",
                        ][i]
                      }
                    </p>
                  </div>
                ),
              )}
            </div>
          )}
          <Head go={go} to="/community/projects">
            Explore projects
          </Head>
          {projectGrid(
            catalog.slice(programs.indexOf(program) * 4, programs.indexOf(program) * 4 + 4),
          )}
          <Head go={go}>More programs</Head>
          {programList}
        </>
      )}
      <dialog
        ref={dialog}
        aria-label="Art preview"
        onClose={() => setPreview(null)}
        onClick={() => dialog.current?.close()}
      >
        {preview && <img src={art(preview.id)} alt={preview.title} />}
        <button aria-label="Close preview">
          <X size={22} />
        </button>
      </dialog>
    </main>
  );
}
