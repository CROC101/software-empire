import { scanSchema, type Pc } from "./scan";

// Made-up setups, shown until real ones are opened. The plugins and repos exist, the computers do not.
/** The skills that come with a plugin, listed the way the scanner lists them. */
const from = (plugin: string, names: string) =>
  names.split(" ").map((name) => ({ name, state: "auto", from: plugin }));
const superpowers = from(
  "superpowers",
  "brainstorming requesting-code-review systematic-debugging test-driven-development writing-plans",
);
const first = {
  v: 1,
  model: "opusplan",
  plugins: [
    {
      name: "superpowers",
      on: true,
      market: "superpowers-marketplace",
      repo: "obra/superpowers-marketplace",
    },
    {
      name: "context-mode",
      on: true,
      market: "context-mode",
      repo: "mksglu/context-mode",
    },
    {
      name: "ponytail",
      on: true,
      market: "ponytail",
      repo: "DietrichGebert/ponytail",
    },
    {
      name: "supabase",
      on: true,
      market: "supabase-agent-skills",
      repo: "supabase/agent-skills",
    },
    {
      name: "postgres-best-practices",
      on: true,
      market: "supabase-agent-skills",
      repo: "supabase/agent-skills",
    },
    {
      name: "static-analysis",
      on: true,
      market: "trailofbits",
      repo: "trailofbits/skills",
    },
    {
      name: "differential-review",
      on: true,
      market: "trailofbits",
      repo: "trailofbits/skills",
    },
    {
      name: "ui-ux-pro-max",
      on: true,
      market: "ui-ux-pro-max-skill",
      repo: "nextlevelbuilder/ui-ux-pro-max-skill",
    },
    {
      name: "diagram-design",
      on: true,
      market: "diagram-design",
      repo: "cathrynlavery/diagram-design",
    },
  ],
  mcp: [
    {
      name: "playwright",
      status: "ok",
    },
    {
      name: "context7",
      status: "ok",
    },
    {
      name: "supabase",
      status: "ok",
    },
    {
      name: "cloudflare-api",
      status: "auth",
    },
    {
      name: "blender",
      status: "project",
    },
  ],
  skills: [
    ...superpowers,
    ...from("supabase", "supabase"),
    ...from("postgres-best-practices", "supabase-postgres-best-practices"),
    ...from("static-analysis", "codeql semgrep"),
    ...from("differential-review", "differential-review"),
    ...from("ui-ux-pro-max", "brand design-system ui-ux-pro-max"),
    ...from("diagram-design", "diagram-design"),
    {
      name: "api-design",
      state: "auto",
    },
    {
      name: "e2e-testing",
      state: "auto",
    },
    {
      name: "docker-patterns",
      state: "auto",
    },
    {
      name: "frontend-patterns",
      state: "auto",
    },
    {
      name: "python-patterns",
      state: "auto",
    },
    {
      name: "vercel-react-best-practices",
      state: "auto",
    },
    {
      name: "graphify",
      state: "manual",
    },
  ],
};
const second = {
  v: 1,
  model: "sonnet",
  plugins: [
    {
      name: "superpowers",
      on: true,
      market: "superpowers-marketplace",
      repo: "obra/superpowers-marketplace",
    },
    {
      name: "supabase",
      on: false,
      market: "supabase-agent-skills",
      repo: "supabase/agent-skills",
    },
    {
      name: "context-mode",
      on: true,
      market: "context-mode",
      repo: "mksglu/context-mode",
    },
    {
      name: "caveman",
      on: true,
      market: "caveman",
      repo: "JuliusBrussee/caveman",
    },
  ],
  mcp: [
    {
      name: "playwright",
      status: "ok",
    },
    {
      name: "cloudflare-docs",
      status: "ok",
    },
    {
      name: "supabase",
      status: "fail",
    },
  ],
  skills: [
    ...superpowers,
    {
      name: "api-design",
      state: "auto",
    },
    {
      name: "frontend-patterns",
      state: "manual",
    },
    {
      name: "golang-patterns",
      state: "auto",
    },
    {
      name: "pdf",
      state: "auto",
    },
  ],
};

export const SAMPLE_A: Pc = { id: "sample-a", label: "PC1", scan: scanSchema.parse(first) };
export const SAMPLE_B: Pc = { id: "sample-b", label: "PC2", scan: scanSchema.parse(second) };
export const isSample = (pc: Pc) => pc.id.startsWith("sample");
/** A sample always says so next to its name. */
export const nameOf = (pc: Pc) => (isSample(pc) ? `${pc.label} (ตัวอย่าง)` : pc.label);
