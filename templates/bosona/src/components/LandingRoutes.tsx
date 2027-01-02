"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  Sparkles,
} from "lucide-react";
import { art } from "@/lib/art";
import { paths } from "@/lib/routes";
import { contests, socialProjects } from "@/lib/social";
import { studioModes } from "@/lib/studio";
import { apps, effects } from "@/lib/tools";
import { Jump, type ProductProps } from "./RouteUI";
import "./landing-routes.css";

type Step = readonly [number, string, string];
type Tool = readonly [number, string, string];
const episodes = [
  [
    "Explainer",
    150,
    "Why do leaves change color?",
    "Follow a single tree through a year in a sequence of hand-drawn frames.",
  ],
  [
    "History",
    274,
    "A city built on time",
    "Tell the history of public clocks through one town square and three generations of watchmakers.",
  ],
  [
    "Kids",
    176,
    "Can fish fly?",
    "A curious fish takes a leap. Explain how fins let a flying fish glide over the sea.",
  ],
  [
    "Storytelling",
    264,
    "The night forest",
    "A small lantern travels through a forest looking for the last window still lit at midnight.",
  ],
] as const;
const directions: Record<string, Step[]> = {
  Image: [
    [
      295,
      "Describe your subject",
      "Write down the subject, the setting and one detail the viewer should notice first.",
    ],
    [
      4,
      "Frame the image",
      "Choose a model, set the crop and match your light source to the scene.",
    ],
    [
      191,
      "Review the result",
      "Compare the composition with your brief. Keep a reference in your library or download a sample.",
    ],
  ],
  Video: [
    [
      237,
      "Set a starting frame",
      "Choose an opening image or describe the location and the position of your subject.",
    ],
    [
      7,
      "Direct the movement",
      "Give the camera one direction. Tell the subject where to move and when to stop.",
    ],
    [
      80,
      "Check the cut",
      "Watch for continuity between shots. Use a matching shape or motion to bridge two scenes.",
    ],
  ],
  Episode: [
    [
      274,
      "Choose a question",
      "Start with a single idea. Write the last sentence first to keep the episode focused.",
    ],
    [
      150,
      "Plan the look",
      "Choose a visual style and reuse a small set of shapes, colors and characters.",
    ],
    [
      176,
      "Pace the narration",
      "Read the opening out loud and mark every place that needs a new picture.",
    ],
  ],
  Talent: [
    [
      237,
      "Find your opening shot",
      "Build a Cinema Studio project around a place, a character and a reason to move.",
    ],
    [
      191,
      "Show the process",
      "Keep the lighting tests beside the final image. Show how one choice changed the story.",
    ],
    [
      80,
      "Make a short cut",
      "Finish the sequence in the editing room and pick a cover that works at thumbnail size.",
    ],
  ],
};
const imageTools: Tool[] = [
  [5, "Build a character", "/character"],
  [4, "Edit a product shot", "/layers"],
  [295, "Refine the lighting", "/apps/relight"],
];
const videoTools: Tool[] = [
  [7, "Edit a clip", "/ai/video/edit"],
  [210, "Explore visual effects", "/effects"],
  [237, "Reframe a shot", "/ai/video/reframe"],
];
function Steps({ name, title }: { name: string; title: string }) {
  return (
    <section className="lp-section">
      <h2>{title}</h2>
      <ol className="lp-steps">
        {directions[name].map(([id, heading, detail], index) => (
          <li key={heading}>
            <figure>
              <img src={art(id)} alt="" loading="lazy" />
              <span>{index + 1}</span>
            </figure>
            <h3>{heading}</h3>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
function Tools({ title, items, go }: { title: string; items: Tool[]; go: ProductProps["go"] }) {
  return (
    <section className="lp-section">
      <h2>{title}</h2>
      <div className="lp-tiles">
        {items.map(([id, label, href]) => (
          <Jump go={go} href={href} key={href}>
            <img src={art(id)} alt="" loading="lazy" />
            <strong>
              {label}
              <ArrowUpRight size={20} />
            </strong>
          </Jump>
        ))}
      </div>
    </section>
  );
}
function Generator({ path, go, create, prompt }: ProductProps) {
  const image = path === "/ai-image";
  const [model, setModel] = useState<string>("Tiny Mango Pro");
  const [aspect, setAspect] = useState("3:4");
  const [brief, write] = useState(prompt);
  const [frame, choose] = useState(0);
  const samples = image ? [295, 191, 237] : [80, 237, 191];
  const examples = image
    ? [
        "A portrait in amber light, red glasses and a single flash.",
        "A tight profile in a slice of red light, quiet studio shadows.",
        "An empty avenue at sunrise, light spilling between towers.",
      ]
    : [
        "Follow a car through falling sparks at night. Lock the camera just above the road.",
        "Drift down an empty avenue at sunrise. Tilt up slowly to reveal the skyline.",
        "Push in on a face lit by a thin stripe of red light.",
      ];
  return (
    <>
      <section className={"lp-scene " + (image ? "lp-image" : "lp-video")}>
        <img className="lp-background" src={art(samples[frame])} alt="" />
        <div className="lp-lead">
          {image ? (
            <h1>Free AI Image Generator: Text to Image, Photos &amp; Art</h1>
          ) : (
            <>
              <h1>FREE AI VIDEO GENERATOR.</h1>
              <div className="lp-video-sub">STUDIO-GRADE RESULTS</div>
            </>
          )}
          <p>
            {image
              ? "Describe the portrait, product or scene you want to make. Start with one of the photographs here or bring your own idea."
              : "Choose a starting frame and direct the camera. Carry the same brief into the video workspace to plan the next shot."}
          </p>
          {image ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                create("Image", model, (brief.trim() || examples[frame]) + " · " + aspect);
              }}
            >
              <label htmlFor="lp-brief">Prompt</label>
              <textarea
                id="lp-brief"
                maxLength={1200}
                placeholder={examples[frame]}
                value={brief}
                onChange={(e) => write(e.target.value)}
              />
              <div className="lp-settings">
                <select
                  aria-label="Image model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                >
                  {["Tiny Mango Pro", ...studioModes.Image.models].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <select
                  aria-label="Frame aspect"
                  value={aspect}
                  onChange={(e) => setAspect(e.target.value)}
                >
                  {["3:4", "1:1", "16:9", "9:16", "4:3"].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <button className="hf-btn" type="submit">
                  <Sparkles size={16} />
                  Generate
                </button>
              </div>
            </form>
          ) : (
            <button
              className="hf-btn"
              onClick={() => create("Video", "Driftline 2.6", examples[frame])}
            >
              Create Your Video <ArrowUpRight size={18} />
            </button>
          )}
          <small>Studio preview · Uses local sample images</small>
        </div>
        <div className="lp-frames">
          {samples.map((id, i) => (
            <button
              key={id}
              aria-label={"Select example " + (i + 1)}
              aria-pressed={i === frame}
              onClick={() => choose(i)}
            >
              <img src={art(id)} alt="" />
            </button>
          ))}
        </div>
      </section>
      <Steps
        name={image ? "Image" : "Video"}
        title={
          image
            ? "How to Generate AI Images with Bosona"
            : "How to Make AI Videos with Bosona"
        }
      />
      <Tools
        title={image ? "Edit and refine your image" : "Control the next shot"}
        items={image ? imageTools : videoTools}
        go={go}
      />
    </>
  );
}
function Episodes({ go }: ProductProps) {
  const [active, pick] = useState(0);
  const [label, cover, title, brief] = episodes[active];
  return (
    <>
      <section className="lp-episode">
        <div className="lp-lead">
          <div className="lp-kicker">
            <Clapperboard size={16} />
            Bosona Faceless Studio
          </div>
          <h1>AI Faceless Video Generator: From Idea to Episode</h1>
          <p>
            Pick a subject and a way to tell the story. Take the first scene into Faceless Studio
            with a short script already in place.
          </p>
          <div className="lp-choices">
            {episodes.map(([category], i) => (
              <button key={category} aria-pressed={i === active} onClick={() => pick(i)}>
                {category}
              </button>
            ))}
          </div>
          <button
            className="hf-btn"
            onClick={() => go("/faceless-studio", label + " · " + title + "\n" + brief)}
          >
            Create Now <ArrowUpRight size={17} />
          </button>
        </div>
        <figure aria-live="polite">
          <img src={art(cover)} alt="" />
          <figcaption>
            <small>Reference</small>
            <strong>{title}</strong>
            <p>{brief}</p>
          </figcaption>
        </figure>
      </section>
      <Steps name="Episode" title="How to Make Faceless Videos with AI" />
      <Tools
        title="Develop your visual style"
        items={[
          [210, "Anime Studio", "/anime-studio"],
          [191, "Moodboard", "/moodboard"],
          [274, "Read the episode guide", "/blog/faceless-youtube-videos-faceless-studio"],
        ]}
        go={go}
      />
    </>
  );
}
function About({ go }: ProductProps) {
  return (
    <>
      <section className="lp-about">
        <span className="lp-kicker">About Bosona</span>
        <h1>A creative studio template, modelled on Higgsfield</h1>
        <p>
          Bosona rebuilds the page layout of Higgsfield with its own name, pictures and sample
          text. It is an unofficial template, not made by or connected to Higgsfield.
        </p>
        <div className="lp-reel">
          {[210, 191, 237, 80, 295].map((id) => (
            <img key={id} src={art(id)} alt="" />
          ))}
        </div>
      </section>
      <section className="lp-stats" aria-label="What is in this template">
        {[
          [String(paths.length), "Routes"],
          [String(socialProjects.length), "Sample projects"],
          [String(contests.length), "Sample contests"],
          [String(apps.length + effects.length), "Apps and effects"],
        ].map(([number, label]) => (
          <div key={label}>
            <strong>{number}</strong>
            <span>{label}</span>
          </div>
        ))}
        <a href="https://higgsfield.ai" rel="noreferrer" target="_blank">
          Layout modelled on Higgsfield <ArrowUpRight size={14} />
        </a>
      </section>
      <section className="lp-section lp-values">
        <h2>What we believe</h2>
        {[
          [
            "A starting point for every creator",
            "A pencil sketch or a few words can give a scene its direction.",
          ],
          [
            "A place to learn together",
            "Study a creator’s work, try their approach, then change a single choice and see what happens.",
          ],
          [
            "A clear path from idea to cut",
            "Build a visual language in the moodboard and carry it into the edit.",
          ],
        ].map(([heading, detail], i) => (
          <details key={heading} open={i === 0}>
            <summary>
              <span>0{i + 1}</span>
              {heading}
              <ChevronDown size={18} />
            </summary>
            <p>{detail}</p>
          </details>
        ))}
      </section>
      <Tools
        title="Inside the studio"
        items={[
          [295, "Create an image", "/ai-image"],
          [80, "Make a video", "/ai-video"],
          [144, "Explore the community", "/community"],
        ]}
        go={go}
      />
    </>
  );
}
function Talent({ go }: ProductProps) {
  return (
    <>
      <section className="lp-scene lp-talent">
        <img src={art(237)} className="lp-background" alt="" />
        <div className="lp-lead">
          <h1>Create in public</h1>
          <p>
            Open your film to the people who follow it. Take them from a lighting test in Cinema
            Studio to your final sequence.
          </p>
          <Jump href="/generate" className="hf-btn" go={go}>
            Create in public <ArrowUpRight size={16} />
          </Jump>
          <small>Local project preview · No work is published</small>
        </div>
      </section>
      <section className="lp-section lp-feedback">
        <figure>
          <img src={art(191)} loading="lazy" alt="" />
          <figcaption>
            “Hold the close-up a beat longer. Cut to the wide shot just as the red light
            disappears.”<small>Sample creative feedback</small>
          </figcaption>
        </figure>
        <div>
          <h2>Good work gets noticed</h2>
          <p>
            A finished scene shows what you chose. A few earlier frames show the choices you
            considered. Put both in your project and ask the audience one specific question.
          </p>
          <Jump href="/contests/talent-contest" className="hf-btn white" go={go}>
            View talent contest <ArrowUpRight size={17} />
          </Jump>
        </div>
      </section>
      <Steps name="Talent" title="Let people see it take shape" />
      <Tools
        title="Keep working on your film"
        items={[
          [80, "Cinema Studio", "/generate"],
          [237, "Editing Room", "/editing-room"],
          [144, "Community projects", "/community/projects"],
        ]}
        go={go}
      />
    </>
  );
}
function Guide({ go }: ProductProps) {
  const [copied, setCopied] = useState(false);
  const brief =
    "At dawn, follow a sleepy town as the first clock strikes six. Cut from a watchmaker’s hand to the tower above the square. End with the town in motion.";
  return (
    <article className="lp-read">
      <Jump className="lp-back" href="/blog/guides" go={go}>
        <ArrowLeft size={16} /> Blog / Guides
      </Jump>
      <h1>How to Create Faceless YouTube Videos with Faceless Studio (2026 Guide)</h1>
      <div className="lp-meta">Aug 21, 2026　·　Bosona　·　Guide preview</div>
      <img src={art(274)} alt="Illustrated town with a clock tower" />
      <h2>What is Faceless Studio?</h2>
      <p>
        Faceless Studio lets you plan a narrated episode without appearing on camera. The story
        comes from your script, the pacing of the pictures and the voice you choose. For this
        exercise, start with one object and show how it changes a day in the life of a town.
      </p>
      <h2>1. Pick a channel and a question</h2>
      <p>
        For a history channel, ask how people agreed on the time before everyone had a watch. For a
        children’s story, imagine what would happen if the clock forgot to ring. Both ideas can use
        the same town square.
      </p>
      <div className="lp-example">
        <small>Example script</small>
        <p>{brief}</p>
        <div>
          <button className="hf-btn" onClick={() => go("/faceless-studio", brief)}>
            Open Faceless Studio <ArrowUpRight size={16} />
          </button>
          <button
            className="hf-btn glass"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(brief);
                setCopied(true);
              } catch {
                go("/faceless-studio", brief);
              }
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy script"}
          </button>
        </div>
      </div>
      <h2>2. Set the look</h2>
      <p>
        Use a wide illustration of the square as your reference. Keep the tower at the same scale as
        the scene moves from sunrise to noon. Switch to close-ups to show the gears and the hands on
        the clock.
      </p>
      <h2>3. Read the narration aloud</h2>
      <p>
        Give each line one visual beat. Leave the final image on screen for a moment after the voice
        stops. In the local studio, save your brief to revisit it with a different visual treatment.
      </p>
      <Jump className="hf-btn white" go={go} href="/faceless-studio-intro">
        Explore more episode ideas <ArrowUpRight size={16} />
      </Jump>
    </article>
  );
}
export default function LandingRoutes(props: ProductProps) {
  return (
    <main className="lp-wrap">
      {props.path === "/about" ? (
        <About {...props} />
      ) : props.path === "/faceless-studio-intro" ? (
        <Episodes {...props} />
      ) : props.path === "/talent-contest" ? (
        <Talent {...props} />
      ) : props.path === "/blog/faceless-youtube-videos-faceless-studio" ? (
        <Guide {...props} />
      ) : (
        <Generator {...props} />
      )}
    </main>
  );
}
