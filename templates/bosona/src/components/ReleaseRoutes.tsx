"use client";
import { useState } from "react";
import { ArrowUpRight, ArrowLeft, CalendarDays, Search } from "lucide-react";
import { Jump, type ProductProps } from "./RouteUI";
import { changelog, months, monthPaths } from "@/lib/public-pages";
import { art } from "@/lib/art";
import "./release-routes.css";

// Selected entries from each public monthly index. The links open related tools in this demo.
type Entry = [day: number, title: string, kind: string, image: number, href: string, note: string];
const editions: Entry[][] = [
  [
    [
      26,
      "Bosona Overrun",
      "Release",
      257,
      "/ai/video?model=overrun",
      "Use a live-action shot as the starting point for an anime sequence.",
    ],
    [
      26,
      "Bosona MCP 3.0",
      "Feature",
      63,
      "/mcp",
      "Explore creative tools from an agent workspace.",
    ],
    [
      23,
      "Tidewall Contest",
      "Announcement",
      193,
      "/contests/tidewall",
      "Read the challenge brief and plan a short film.",
    ],
  ],
  [
    [30, "Seed Audio 1.5", "Release", 14, "/audio", "Explore voices and prepare a spoken track."],
    [
      26,
      "Stillwater 5.5 in 4K",
      "Improvement",
      295,
      "/ai/image",
      "Compare image settings before producing your final frame.",
    ],
  ],
  [
    [
      30,
      "Bosona Intone",
      "Release",
      15,
      "/audio",
      "Refine a vocal performance for a character.",
    ],
    [
      26,
      "Bosona Playable",
      "Feature",
      136,
      "/playable",
      "Lay out an interactive mobile scene.",
    ],
  ],
  [
    [
      30,
      "Ads Studio",
      "Release",
      26,
      "/ads-studio",
      "Start with a product and select an ad format.",
    ],
    [
      30,
      "Mirage Restyle",
      "Feature",
      13,
      "/ai/video?model=mirage",
      "Try an alternate visual direction on an existing shot.",
    ],
  ],
  [
    [
      31,
      "Monodeck H3 Max",
      "Release",
      318,
      "/control-room",
      "Develop a production brief with the agent workspace.",
    ],
    [
      28,
      "Korean and Japanese support",
      "Improvement",
      16,
      "/audio?tab=translate",
      "Explore a multilingual voice workflow.",
    ],
  ],
  [
    [
      22,
      "Comet generation issue resolved",
      "Fix",
      259,
      "/ai/video",
      "A historical service update for Comet creators.",
    ],
    [
      17,
      "Control Room Auto Mode",
      "Feature",
      17,
      "/control-room",
      "Start a brief without choosing a specific tool first.",
    ],
  ],
  [
    [
      30,
      "Sage Medium 5",
      "Release",
      63,
      "/mcp?tab=sage",
      "Explore a creative workflow with Sage.",
    ],
    [
      29,
      "Tiny Mango 2 Lite",
      "Release",
      116,
      "/ai/image",
      "Prepare lightweight concepts for a visual project.",
    ],
  ],
  [
    [
      30,
      "Bosona Reframe",
      "Feature",
      237,
      "/ai/video/reframe",
      "Change the aspect ratio to fit a different screen.",
    ],
    [
      27,
      "Workbench integrations",
      "Release",
      7,
      "/plugins",
      "Explore Cutdesk and Motiondesk workflows.",
    ],
  ],
  [
    [
      30,
      "Bosona Canvas",
      "Release",
      4,
      "/layers",
      "Arrange and edit visual elements in a single frame.",
    ],
    [28, "Bosona MCP", "Release", 61, "/mcp", "See how to connect a creative assistant."],
  ],
  [
    [
      31,
      "Cinema Studio 3.0",
      "Release",
      11,
      "/generate",
      "Build a shot around a camera movement and a lens.",
    ],
    [
      19,
      "Bosona Originals",
      "Announcement",
      83,
      "/community/originals",
      "Explore a selection of creator films.",
    ],
  ],
  [
    [
      27,
      "Echo Photodump",
      "Feature",
      5,
      "/ai/image?model=echo",
      "Develop a set of coordinated portrait references.",
    ],
    [
      26,
      "Echo 2.0 moodboards",
      "Feature",
      181,
      "/moodboard",
      "Keep reference images together before generating a scene.",
    ],
  ],
  [
    [
      31,
      "Queue cancellation",
      "Improvement",
      29,
      "/creator-hub/help-center",
      "Explore help topics for managing generations.",
    ],
    [
      26,
      "Angles",
      "Release",
      7,
      "/apps/angles",
      "Try another camera position for a single subject.",
    ],
  ],
];
export default function ReleaseRoutes({ path, go }: ProductProps) {
  const index = monthPaths.indexOf(path);
  const [kind, select] = useState("All"),
    [query, search] = useState("");
  const list = editions
    .flatMap((entries, i) =>
      index === -1 || i === index ? entries.map((row) => ({ row, i })) : [],
    )
    .filter(
      ({ row }) =>
        (kind === "All" || kind === row[2]) &&
        (row[1] + " " + row[5]).toLowerCase().includes(query.toLowerCase().trim()),
    );
  return (
    <main className="hf-releases">
      <Jump href="/creator-hub/help-center" go={go}>
        <ArrowLeft size={14} /> Creator Hub
      </Jump>
      <header>
        <h1>What's new</h1>
        <p>Selected product updates from 2026. Explore related tools in the local demo.</p>
      </header>
      <div className="rel-grid">
        <nav aria-label="Release month">
          <Jump href={changelog} go={go} current={index === -1}>
            <CalendarDays size={17} />
            2026
          </Jump>
          {months.map((label, i) => (
            <Jump href={monthPaths[i]} go={go} key={label} current={index === i}>
              {label}
            </Jump>
          ))}
        </nav>
        <section>
          <div className="rel-actions">
            {["All", "Announcement", "Release", "Feature", "Improvement", "Fix"].map((k) => (
              <button key={k} aria-pressed={k === kind} onClick={() => select(k)}>
                {k}
              </button>
            ))}
          </div>
          <label>
            <Search size={16} />
            <input
              type="search"
              placeholder="Search products"
              aria-label="Search products"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {list.map(({ row: [day, title, type, id, href, note], i }) => (
            <article key={title}>
              <time
                dateTime={
                  "2026-" + String(12 - i).padStart(2, "0") + "-" + String(day).padStart(2, "0")
                }
              >
                {months[i]} {day}, 2026
              </time>
              <Jump go={go} href={href}>
                <div>
                  <small>{type}</small>
                  <h2>{title}</h2>
                  <p>{note}</p>
                  <b>
                    Explore <ArrowUpRight size={14} />
                  </b>
                </div>
                <img src={art(id)} alt="" loading="lazy" />
              </Jump>
            </article>
          ))}
          {!list.length && (
            <div className="rel-empty">
              <p>No updates found.</p>
              <button
                className="hf-btn white"
                onClick={() => {
                  select("All");
                  search("");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
          <a
            className="hf-btn glass"
            href="https://higgsfield.ai"
            target="_blank"
            rel="noreferrer"
          >
            Layout modelled on Higgsfield <ArrowUpRight size={15} />
          </a>
        </section>
      </div>
    </main>
  );
}
