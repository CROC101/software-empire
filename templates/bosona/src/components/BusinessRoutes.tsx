"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleUserRound,
  Folder,
  Heart,
  Minus,
  Pencil,
  Plus,
  Users,
  X,
} from "lucide-react";
import { art } from "@/lib/art";
import { policies } from "@/lib/directory";
import type { ProductProps as Props } from "./RouteUI";
import "./business-routes.css";

type Go = Props["go"];
const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
function Credit() {
  return (
    <a
      className="biz-official"
      href="https://higgsfield.ai"
      target="_blank"
      rel="noopener noreferrer"
    >
      Layout modelled on Higgsfield
      <ArrowUpRight size={14} />
    </a>
  );
}

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className="biz-modal"
      aria-labelledby="biz-dialog-title"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <header className="biz-flex">
          <h2 id="biz-dialog-title">{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

const ultraOptions = [
  { credits: 3000, month: 129, year: 90 },
  { credits: 6000, month: 250, year: 162 },
  { credits: 9000, month: 375, year: 220 },
];
type Plan = {
  name: string;
  month: number;
  year: number;
  credits: number;
  features: string[];
  min?: number;
  max?: number;
};
const individual: Plan[] = [
  {
    name: "Free",
    month: 0,
    year: 0,
    credits: 0,
    features: ["Selected image models", "Explore community projects"],
  },
  {
    name: "Starter",
    month: 19,
    year: 19,
    credits: 270,
    features: [
      "Up to 4 images in parallel",
      "Up to 2 videos in parallel",
      "Driftline Fast and Mini",
    ],
  },
  {
    name: "Plus",
    month: 59,
    year: 45,
    credits: 1200,
    features: ["All Driftline models", "Early access to features", "Discounted credit top-ups"],
  },
];
const business: Plan[] = [
  {
    name: "Team",
    month: 79,
    year: 65,
    credits: 1000,
    min: 2,
    max: 9,
    features: ["2 to 9 people", "Shared workspace and credits", "Priority support"],
  },
  {
    name: "Scale",
    month: 169.01,
    year: 150.01,
    credits: 2500,
    min: 5,
    max: 15,
    features: ["5 to 15 people", "Higher monthly allowance", "Shared credit pool"],
  },
];
function Pricing({ team, go }: { team: boolean; go: Go }) {
  const [annual, setAnnual] = useState(true);
  const [tier, setTier] = useState(0);
  const [selected, setSelected] = useState<Plan | null>(null);
  const [seats, setSeats] = useState(1);
  const plans = team
    ? business
    : [
        ...individual,
        {
          name: "Ultra",
          ...ultraOptions[tier],
          features: [
            "All Driftline models",
            "Parallel generation",
            "Early access to features",
            "Discounted credit top-ups",
          ],
        },
      ];
  const monthly = (plan: Plan) => (annual ? plan.year : plan.month);
  const period = (plan: Plan) =>
    "$" + number(monthly(plan) * seats * (annual ? 12 : 1)) + (annual ? " / year" : " / month");
  return (
    <main className="biz biz-price">
      <header className="biz-center">
        <h1>{team ? "Team plans" : "All plans"}</h1>
        <p>
          {team ? "One workspace for your creative team" : "For individual creators & Enterprises"}
        </p>
      </header>
      <div className="biz-flex biz-controls">
        <div className="biz-switch" role="group" aria-label="Plan type">
          <button aria-pressed={!team} onClick={() => go("/pricing")}>
            <CircleUserRound size={16} />
            Individual
          </button>
          <button aria-pressed={team} onClick={() => go("/team")}>
            <Users size={16} />
            Business
          </button>
        </div>
        <div className="biz-switch" role="group" aria-label="Billing period">
          <button aria-pressed={!annual} onClick={() => setAnnual(false)}>
            Monthly
          </button>
          <button aria-pressed={annual} onClick={() => setAnnual(true)}>
            Yearly
          </button>
        </div>
      </div>
      <div className={"biz-plans" + (team ? " biz-team" : "")}>
        {plans.map((plan) => {
          const featured = ["Plus", "Scale"].includes(plan.name);
          const rate = monthly(plan);
          return (
            <article key={plan.name} className={featured ? "biz-featured" : ""}>
              <header className="biz-flex">
                <h2>{plan.name}</h2>
                {annual && rate < plan.month && (
                  <span className="biz-saving">
                    Save {Math.round((1 - rate / plan.month) * 100)}%
                  </span>
                )}
              </header>
              <div className="biz-rate">
                <b>${number(rate)}</b>
                {team ? " / seat / mo" : " / mo"}
              </div>
              <small>
                {rate === 0
                  ? "No subscription"
                  : annual
                    ? "$" + number(rate * 12) + " billed yearly"
                    : "Billed monthly"}
              </small>
              <button
                className={"hf-btn " + (featured ? "" : "glass")}
                onClick={() => {
                  setSelected(plan);
                  setSeats(plan.min || 1);
                }}
              >
                {rate ? "Preview " + plan.name : "Get started"}
              </button>
              {plan.name === "Ultra" ? (
                <select
                  aria-label="Monthly Ultra credits"
                  value={tier}
                  onChange={(e) => setTier(Number(e.target.value))}
                >
                  {ultraOptions.map(({ credits }, n) => (
                    <option key={credits} value={n}>
                      {number(credits)} credits / mo
                    </option>
                  ))}
                </select>
              ) : (
                <strong>
                  {plan.credits
                    ? number(plan.credits) + (team ? " credits / seat / mo" : " credits / mo")
                    : "Free account"}
                </strong>
              )}
              <ul>
                {plan.features.map((text) => (
                  <li key={text}>
                    <Check size={15} />
                    {text}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
        {team && (
          <article className="biz-custom">
            <h2>Enterprise</h2>
            <div className="biz-rate">
              <b>Custom</b>
            </div>
            <small>For larger organizations</small>
            <button className="hf-btn white" onClick={() => go("/enterprise")}>
              Plan workspace <ArrowRight size={16} />
            </button>
            <strong>Custom capacity</strong>
            <ul>
              {["Campaign production", "Multiple departments", "Team planning"].map((text) => (
                <li key={text}>
                  <Check size={15} />
                  {text}
                </li>
              ))}
            </ul>
          </article>
        )}
      </div>
      <div className="biz-caption">
        Sample USD estimates before promotions, rounded for display. No checkout.{" "}
        <Credit />
      </div>
      {!team && (
        <button className="biz-banner" onClick={() => go("/enterprise")}>
          <img src={art(293)} alt="" />
          <span>Bosona Enterprise</span>
          <ArrowRight />
        </button>
      )}
      {selected && (
        <Modal title={selected.name + " preview"} close={() => setSelected(null)}>
          <p>This local estimate won’t create a subscription or issue credits.</p>
          {selected.min && selected.max && (
            <div className="biz-flex biz-adjust">
              <span>Seats</span>
              <div>
                <button
                  aria-label="Remove seat"
                  disabled={seats <= selected.min}
                  onClick={() => setSeats(seats - 1)}
                >
                  <Minus size={16} />
                </button>
                {seats}
                <button
                  aria-label="Add seat"
                  disabled={seats >= selected.max}
                  onClick={() => setSeats(seats + 1)}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          )}
          <div className="biz-flex">
            <span>Monthly credits</span>
            <b>{number(selected.credits * seats)}</b>
          </div>
          <div className="biz-flex">
            <span>Estimated total</span>
            <b>{period(selected)}</b>
          </div>
          <button className="hf-btn" onClick={() => go(team ? "/ads-studio" : "/ai/image")}>
            Explore demo <ArrowRight size={16} />
          </button>
        </Modal>
      )}
    </main>
  );
}

const workflows = [
  {
    name: "Brand campaigns",
    path: "/marketing-studio",
    tool: "Marketing Studio",
    id: 285,
    step: "Plan your launch around one product photo.",
  },
  {
    name: "Product ads",
    path: "/ads-studio",
    tool: "Ads Studio",
    id: 4,
    step: "Compare backdrops for a new product.",
  },
  {
    name: "Film production",
    path: "/generate",
    tool: "Cinema Studio",
    id: 318,
    step: "Block out the camera and light for your first shot.",
  },
  {
    name: "Social video",
    path: "/shorts-studio",
    tool: "Shorts Studio",
    id: 295,
    step: "Cut a long-form idea into a vertical clip.",
  },
];
const teams = ["2–4", "5–9", "10–15", "16–50", "51+"];
function Enterprise({ go }: { go: Go }) {
  const [work, setWork] = useState(0);
  const [size, setSize] = useState(2);
  const [count, setCount] = useState(6);
  const [review, setReview] = useState(false);
  const current = workflows[work];
  const more = useRef<HTMLElement>(null);
  return (
    <main className="biz biz-enterprise">
      <section className="biz-hero">
        <img src={art(237)} alt="" />
        <div className="biz-lead">
          <div>
            <button onClick={() => go("/")}>Bosona.AI</button> / Enterprise
          </div>
          <h1>AI creative production built for the enterprise</h1>
          <p>Plan a campaign, make a first cut and review the next version in one workspace.</p>
          <button
            className="hf-btn glass"
            onClick={() => more.current?.scrollIntoView({ block: "start" })}
          >
            Learn more <ArrowDown size={15} />
          </button>
        </div>
        <div className="biz-planner">
          <div className="biz-flex">
            <small>Workspace planner</small>
            <small>{review ? "02" : "01"} / 02</small>
          </div>
          {!review ? (
            <>
              <h2>Build your workspace</h2>
              <label>
                What do you produce?
                <select value={work} onChange={(e) => setWork(Number(e.target.value))}>
                  {workflows.map((item, i) => (
                    <option key={item.name} value={i}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Team size
                <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
                  {teams.map((n, i) => (
                    <option value={i} key={n}>
                      {n} people
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Projects per month <b>{count}</b>
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                />
              </label>
              <button className="hf-btn" onClick={() => setReview(true)}>
                Continue <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <>
              <h2>{current.tool}</h2>
              <img className="biz-example" src={art(current.id)} alt="" />
              <strong>
                {teams[size]} people · {count} {count === 1 ? "project" : "projects"} per month
              </strong>
              <p>{current.step}</p>
              <div className="biz-flex">
                <button className="hf-btn glass" onClick={() => setReview(false)}>
                  Back
                </button>
                <button className="hf-btn" onClick={() => go(current.path)}>
                  Try studio <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
          <small>
            Local preview only. <Credit />
          </small>
        </div>
      </section>
      <section ref={more} className="biz-cases">
        <h2>Explore production workflows</h2>
        <div className="biz-grid">
          {workflows.map((item) => (
            <button onClick={() => go(item.path)} key={item.name}>
              <img alt="" src={art(item.id)} />
              <span className="biz-flex">
                {item.name}
                <ArrowUpRight size={18} />
              </span>
              <small>{item.tool}</small>
            </button>
          ))}
        </div>
        <button className="hf-btn glass" onClick={() => go("/team")}>
          Compare team plans <ArrowRight size={16} />
        </button>
      </section>
    </main>
  );
}

const portraits = [191, 128, 295, 210, 320, 304];
const defaultProfile = { name: "Demo creator", avatar: portraits[0] };
const profileKey = "hf-template-profile-v1";
function Profile({ go, likes, assets, open, create }: Props) {
  const [profile, setProfile] = useState(defaultProfile);
  const [draft, setDraft] = useState(defaultProfile);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState("");
  const [favorites, setFavorites] = useState(false);
  useEffect(() => {
    try {
      const prev = JSON.parse(localStorage.getItem(profileKey) || "null");
      if (typeof prev?.name === "string" && portraits.includes(prev.avatar))
        setProfile({ name: prev.name.slice(0, 40), avatar: prev.avatar });
    } catch {}
  }, []);
  function save() {
    const next = { ...draft, name: draft.name.trim() || defaultProfile.name };
    setProfile(next);
    setEditing(false);
    try {
      localStorage.setItem(profileKey, JSON.stringify(next));
      setSaved("Saved on this device.");
    } catch {
      setSaved("Changes will last until you leave this page.");
    }
  }
  const collection = favorites
    ? likes.map((l) => ({ id: l.id, title: l.title, src: art(l.id) }))
    : assets;
  const library = favorites ? "/library/favorites" : "/library";
  return (
    <main className="biz biz-account">
      <img className="biz-cover" src={art(210)} alt="" />
      <header>
        <img src={art(profile.avatar)} alt="Profile avatar" />
        <div>
          <h1>{profile.name}</h1>
          <small>
            Local workspace · {assets.length} creations · {likes.length} saved
          </small>
        </div>
        <button
          className="hf-btn glass"
          onClick={() => {
            setDraft(profile);
            setEditing(true);
          }}
        >
          <Pencil size={15} />
          Edit profile
        </button>
      </header>
      <small role="status">{saved}</small>
      <section>
        <div className="biz-flex">
          <div className="biz-switch">
            <button aria-pressed={!favorites} onClick={() => setFavorites(false)}>
              <Folder size={15} />
              Creations
            </button>
            <button aria-pressed={favorites} onClick={() => setFavorites(true)}>
              <Heart size={15} />
              Favorites
            </button>
          </div>
          <button className="biz-link" onClick={() => go(library)}>
            View library <ChevronRight size={15} />
          </button>
        </div>
        {collection.length ? (
          <div className="biz-grid">
            {collection.slice(0, 8).map((a, i) => (
              <button
                key={a.src + i}
                onClick={() =>
                  "id" in a ? open(a.id, a.title) : create(a.mode || "Image", a.model, a.prompt)
                }
              >
                <img src={a.src} alt="" />
                <span>{a.title}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="biz-blank">
            <div>
              {(favorites ? [111, 134, 191] : [285, 318, 295]).map((id) => (
                <img key={id} src={art(id)} alt="" />
              ))}
            </div>
            <h2>{favorites ? "Save your favorite shots" : "Create your first image"}</h2>
            <p>
              {favorites
                ? "Tap the heart on a shot to find it here."
                : "Your saved studio previews will appear here."}
            </p>
            <button
              className="hf-btn"
              onClick={() => go(favorites ? "/community/generations" : "/ai/image")}
            >
              {favorites ? "Explore shots" : "Create image"} <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
      {editing && (
        <Modal title="Edit profile" close={() => setEditing(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <p>Choose a portrait and a nickname for this browser.</p>
            <div className="biz-portraits">
              {portraits.map((id, i) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={id === draft.avatar}
                  aria-label={"Portrait " + (i + 1)}
                  onClick={() => setDraft({ ...draft, avatar: id })}
                >
                  <img src={art(id)} alt="" />
                </button>
              ))}
            </div>
            <label>
              Display name
              <input
                autoComplete="off"
                maxLength={40}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <button type="submit" className="hf-btn">
              Save changes
            </button>
          </form>
        </Modal>
      )}
    </main>
  );
}

const notices: Record<string, [string, string][]> = {
  "/cookie-notice": [
    [
      "Browser storage",
      "The workspace uses local storage for your preferences and library. You can revisit them in the same browser.",
    ],
    [
      "Your controls",
      "Clearing site data through the browser removes saved preferences and work on this device.",
    ],
  ],
  "/terms-of-use-agreement": [
    [
      "Using the preview",
      "Use sample prompts and the studio controls to explore the interface. A preview uses a local image from the gallery.",
    ],
    [
      "Demo accounts",
      "The demo opens without a password. Selecting a plan shows an estimate and leaves your account unchanged.",
    ],
  ],
  "/privacy-policy": [
    [
      "Profile and library",
      "A nickname, portrait choice, favorite items and saved previews can stay in this browser. Use a fictional nickname and sample prompts.",
    ],
    [
      "External pages",
      "The Higgsfield credit opens a separate website. Its own privacy policy applies when you visit.",
    ],
  ],
  "/affiliate/terms-of-use-agreement": [
    [
      "Program information",
      "This page shows where a programme agreement would go. Replace it with your own text before you launch.",
    ],
    [
      "Local preview",
      "Browsing the demo does not register a referral, create an affiliate account or calculate commission.",
    ],
  ],
};
function Notice({ path, go }: Pick<Props, "path" | "go">) {
  const title = policies[path];
  return (
    <main className="biz biz-legal">
      <nav aria-label="Policies">
        {Object.entries(policies).map(([link, label]) => (
          <button
            key={link}
            aria-current={link === path ? "page" : undefined}
            onClick={() => go(link)}
          >
            {label}
          </button>
        ))}
      </nav>
      <article>
        <small>Independent template · Local preview</small>
        <h1>{title}</h1>
        <p>
          This page describes the demo. It is sample text, so replace it with your own terms before you launch.
        </p>
        <Credit />
        {notices[path].map(([heading, body], i) => (
          <section key={heading}>
            <h2>
              {i + 1}. {heading}
            </h2>
            <p>{body}</p>
          </section>
        ))}
      </article>
    </main>
  );
}

export default function BusinessRoutes(props: Props) {
  const { path, go } = props;
  if (path === "/profile") return <Profile {...props} />;
  if (path === "/enterprise") return <Enterprise go={go} />;
  if (Object.hasOwn(policies, path)) return <Notice path={path} go={go} />;
  return <Pricing team={path === "/team"} go={go} />;
}
