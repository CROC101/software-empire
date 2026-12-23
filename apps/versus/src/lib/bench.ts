/** Published scores, copied on 23 Dec 2026 from the page in `src`. `by` says who ran the test. */
export type Bench = {
  name: string;
  by: string;
  src: string;
  unit: "" | "%";
  /** Scores that do not start at zero are drawn as dots on this range. */
  axis?: [number, number];
  rows: Record<string, number>;
};

const ANT = "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6",
  ANTBY = "Anthropic รายงานเอง";
export const BENCH = {
  web: {
    name: "WebDev Arena",
    by: "คนโหวต 1.16 ล้านครั้ง, 22 ธ.ค. 2026, 15 อันดับแรก",
    src: "https://arena.ai/leaderboard/code/webdev",
    unit: "",
    axis: [1700, 1950],
    rows: {
      "GPT-6.3 Astra": 1939,
      "Opus 5.5": 1820,
      "Fable 5.2": 1817,
      "GPT-6.2 Astra": 1780,
      "Kimi K3.2 Flash": 1776,
      "Sonnet 5.5": 1771,
      "GPT-6 Astra": 1766,
      "Gemini 4 Neon": 1761,
      "Gemini 4 Carbon": 1759,
      "Gemini Helium": 1756,
      "GPT-6.2 Sol": 1756,
      "GPT-6.1 Sol": 1750,
      "MAI-Code-2.1": 1745,
      "Fable 5.1": 1744,
      "Qwen4-Max": 1737,
    },
  },
  code: {
    name: "FrontierCode 2.0",
    by: ANTBY,
    src: ANT,
    unit: "%",
    rows: {
      "Opus 5.6": 57.6,
      "Sonnet 5.6": 52.1,
      "Fable 5.2": 50.2,
      "Opus 5.5": 47.3,
      "Gemini 4 Neon": 46.2,
      "GPT-6.3 Astra": 44.1,
      "GPT-6.2 Sol": 43.8,
      "Sonnet 5.5": 42.2,
      "Gemini Helium": 37,
    },
  },
  term: {
    name: "Terminal-Bench 4.1",
    by: "ผู้จัดสอบ tbench.ai",
    src: "https://www.tbench.ai/",
    unit: "%",
    rows: {
      "Copilot Fusion": 71.2,
      "Opus 5.6": 70.3,
      "Sonnet 5.6": 69.4,
      "GPT-6.3 Astra": 68.2,
      "Opus 5.5": 65.8,
      "Fable 5.2": 65.8,
      "Gemini 4 Carbon": 64.5,
      "Sonnet 5.5": 63.9,
      "GPT-6.2 Astra": 62.1,
      "GPT-6.2 Sol": 61.5,
      "Gemini 4 Neon": 61.2,
      "GPT-6.1 Sol": 60.9,
      "Gemini Helium": 60.6,
      "GPT-6 Astra": 60.3,
      "Kimi K3.1 Pro": 59.7,
      "Fable 5.1": 57.6,
      "DeepSeek V4.1 Flash": 57,
    },
  },
  cve: {
    name: "CVE Rediscovery",
    by: ANTBY + " สอบภายใน ปิดระบบป้องกันของโมเดลตอนสอบ การใช้งานจริงจึงอาจได้ต่ำกว่านี้",
    src: ANT,
    unit: "%",
    rows: {
      "Opus 5.6": 91.2,
      "Mythos 5.2": 91,
      "Sonnet 5.6": 85.6,
      "Sonnet 5.5": 82.5,
      "Opus 5.5": 81.2,
    },
  },
  auto: {
    name: "AutomationBench 1.5",
    by: ANTBY,
    src: ANT,
    unit: "%",
    rows: {
      "Gemini 4 Neon": 71,
      "Opus 5.6": 63,
      "Gemini Helium": 52,
      "Sonnet 5.6": 50,
      "GPT-6.3 Astra": 45,
      "Sonnet 5.5": 35,
    },
  },
  sci: {
    name: "Terminal-Bench-Science 0.1",
    by: ANTBY,
    src: ANT,
    unit: "%",
    rows: {
      "Opus 5.6": 79.3,
      "GPT-6.3 Astra": 78.9,
      "Sonnet 5.6": 74.9,
      "Gemini 4 Neon": 70.5,
      "GPT-6.2 Sol": 68,
      "Gemini Helium": 61,
      "Sonnet 5.5": 59.9,
    },
  },
  cad: {
    name: "BenchCAD 2.1",
    by: ANTBY,
    src: ANT,
    unit: "%",
    rows: { "Opus 5.6": 91.4, "Sonnet 5.6": 82, "GPT-6.2 Sol": 73.1, "Sonnet 5.5": 60.9 },
  },
  iq: {
    name: "AA Intelligence Index 5.1",
    by: ANTBY,
    src: ANT,
    unit: "",
    rows: {
      "Opus 5.6": 65,
      "GPT-6.3 Astra": 61,
      "Sonnet 5.6": 59,
      "Gemini 4 Neon": 59,
      "Gemini Helium": 55,
      "GPT-6.2 Sol": 54,
      "Sonnet 5.5": 52,
    },
  },
} satisfies Record<string, Bench>;

export const MODELS = [
  "Opus 5.6",
  "Sonnet 5.6",
  "Fable 5.2",
  "Opus 5.5",
  "Sonnet 5.5",
  "GPT-6.3 Astra",
  "GPT-6.2 Sol",
  "Gemini 4 Neon",
  "Gemini Helium",
];
/** A model with no score yet is read through the one before it. */
export const OLDER: Record<string, string> = { "Opus 5.6": "Opus 5.5", "Sonnet 5.6": "Sonnet 5.5" };

/** One thing a field needs: label, names that satisfy it, `live` when only a connected MCP server counts. */
export type Need = { label: string; names: string[]; live: boolean };
/** `exact`: the benchmark tests this field directly, not a neighbouring one. */
export type Job = { name: string; bench: keyof typeof BENCH; exact: boolean; needs: Need[] };

const raw: [string, keyof typeof BENCH, 0 | 1, [string, string, "mcp"?][]][] = [
  [
    "Frontend",
    "web",
    1,
    [
      ["React และ Next.js", "react-patterns vercel-react-best-practices nextjs-turbopack"],
      ["TypeScript", "typescript-patterns typescript-best-practices"],
      ["ความเร็วหน้าเว็บ", "react-performance vercel-react-best-practices"],
      ["เข้าถึงได้ทุกคน", "frontend-a11y accessibility fixing-accessibility"],
      ["เปิดเบราว์เซอร์ตรวจเอง", "playwright chrome-devtools", "mcp"],
    ],
  ],
  [
    "UI และดีไซน์",
    "web",
    0,
    [
      ["แก้หน้าตาที่ดูเป็น AI", "unslop hallmark"],
      ["ระบบดีไซน์", "design-system ui-ux-pro-max"],
      ["โมชัน", "motion-foundations motion-patterns"],
      ["โลโก้และแบรนด์", "logo-design brand"],
      ["งานจาก Figma", "figma"],
    ],
  ],
  [
    "Backend และ API",
    "code",
    1,
    [
      ["ออกแบบ API", "api-design"],
      ["Node.js", "backend-patterns nestjs-patterns"],
      ["Python", "fastapi-patterns django-patterns"],
      ["จัดการ error", "error-handling"],
      ["คู่มือ library ล่าสุด", "context7", "mcp"],
    ],
  ],
  [
    "ฐานข้อมูล",
    "code",
    0,
    [
      ["PostgreSQL", "postgres-patterns supabase-postgres-best-practices"],
      ["ORM", "prisma-patterns jpa-patterns"],
      ["ย้าย schema", "database-migrations"],
      ["แคช", "redis-patterns"],
      ["ต่อฐานข้อมูลจริง", "supabase postgres neon", "mcp"],
    ],
  ],
  [
    "DevOps",
    "term",
    1,
    [
      ["Docker", "docker-patterns"],
      ["Kubernetes", "kubernetes-patterns"],
      ["ขึ้นเว็บจริง", "deployment-patterns deploy-to-vercel"],
      ["Git และ GitHub", "github-ops git-workflow"],
      ["คุมคลาวด์จริง", "cloudflare-api vercel aws", "mcp"],
    ],
  ],
  [
    "Security",
    "cve",
    1,
    [
      ["ตรวจทั้งโปรเจกต์", "security-audit security-review"],
      ["XSS", "xss-audit"],
      ["สแกนโค้ด", "semgrep codeql"],
      ["ของที่ดึงมาจากคนอื่น", "supply-chain-risk-auditor"],
      ["ค่าเริ่มต้นที่ไม่ปลอดภัย", "insecure-defaults"],
    ],
  ],
  [
    "ทดสอบและแก้บั๊ก",
    "code",
    0,
    [
      ["เขียนเทสต์ก่อน", "test-driven-development tdd"],
      ["ทดสอบทั้งระบบ", "e2e-testing"],
      ["สุ่มข้อมูลหาบั๊ก", "property-based-testing"],
      ["ไล่หาสาเหตุ", "systematic-debugging diagnosing-bugs"],
      ["รีวิวโค้ด", "code-review differential-review requesting-code-review"],
    ],
  ],
  [
    "มือถือ",
    "code",
    0,
    [
      ["React Native", "react-native-patterns"],
      ["Flutter", "dart-flutter-patterns flutter-dart-code-review"],
      ["iOS", "swiftui-patterns"],
      ["Android", "android-clean-architecture kotlin-patterns"],
      ["คุมเครื่องจำลอง", "mobile-mcp xcodebuildmcp", "mcp"],
    ],
  ],
  [
    "เกม",
    "code",
    0,
    [
      ["Roblox", "roblox-code"],
      ["ส่งงานเข้า Unity, Godot, Unreal", "unity-export godot-export unreal-export"],
      ["เอฟเฟกต์และเสียง", "roblox-vfx roblox-sfx"],
      ["คุม Unity จริง", "unity-mcp", "mcp"],
      ["คุม Roblox Studio จริง", "roblox_studio", "mcp"],
    ],
  ],
  [
    "3D",
    "cad",
    0,
    [
      ["ปั้นโมเดล", "blender-modeler"],
      ["วัสดุและแสง", "materials lighting"],
      ["ใส่กระดูก", "rigging"],
      ["Geometry Nodes", "geometry-nodes"],
      ["คุม Blender จริง", "blender", "mcp"],
    ],
  ],
  [
    "AI และ Agent",
    "auto",
    0,
    [
      ["สร้าง MCP", "mcp-server-patterns"],
      ["ออกแบบ agent", "agentic-engineering agent-harness-construction"],
      ["วัดผล agent", "eval-harness agent-eval"],
      ["ปรับ prompt", "prompt-optimizer"],
      ["คุมค่าใช้จ่าย", "cost-aware-llm-pipeline"],
    ],
  ],
  [
    "Data และ ML",
    "sci",
    0,
    [
      ["Python", "python-patterns"],
      ["ฝึกโมเดล", "pytorch-patterns mle-workflow"],
      ["เก็บข้อมูลจากเว็บ", "data-scraper-agent"],
      ["ฐานข้อมูลวิเคราะห์", "clickhouse-io"],
      ["ต่อคลังข้อมูลจริง", "bigquery snowflake clickhouse", "mcp"],
    ],
  ],
  [
    "วางแผนและเอกสาร",
    "iq",
    0,
    [
      ["ระดมความคิด", "brainstorming"],
      ["แตกแผนงาน", "writing-plans"],
      ["เขียน PRD", "prd-generator"],
      ["วาดแผนภาพ", "diagram-design archify"],
      ["แผนที่โค้ด", "graphify"],
    ],
  ],
];
export const JOBS: Job[] = raw.map(([name, bench, exact, needs]) => ({
  name,
  bench,
  exact: exact === 1,
  needs: needs.map(([label, names, live]) => ({
    label,
    names: names.split(" "),
    live: live === "mcp",
  })),
}));

/** Public servers that need no key. Others are named without a command. */
export const MCP_CMD: Record<string, string> = {
  playwright: "claude mcp add --scope user playwright -- npx -y @playwright/mcp@latest",
  context7: "claude mcp add --scope user --transport http context7 https://mcp.context7.com/mcp",
  "cloudflare-docs":
    "claude mcp add --scope user --transport http cloudflare-docs https://docs.mcp.cloudflare.com/mcp",
};

/** A plugin to install, its marketplace, and the names from JOBS it brings. Repos read on 23 Dec 2026. */
export type Source = { plugin: string; market: string; repo: string; names: string; note?: string };
export const SOURCES: Source[] = [
  {
    plugin: "ecc",
    market: "ecc",
    repo: "affaan-m/ECC",
    note: "มาทั้งชุด 329 สกิล จึงกินโทเคนเพิ่มทุกแชต",
    names:
      "accessibility agent-eval agent-harness-construction agentic-engineering android-clean-architecture api-design backend-patterns clickhouse-io cost-aware-llm-pipeline dart-flutter-patterns data-scraper-agent database-migrations deployment-patterns design-system django-patterns docker-patterns e2e-testing error-handling eval-harness fastapi-patterns flutter-dart-code-review frontend-a11y git-workflow github-ops jpa-patterns kotlin-patterns kubernetes-patterns mcp-server-patterns mle-workflow motion-foundations motion-patterns nestjs-patterns nextjs-turbopack postgres-patterns prisma-patterns prompt-optimizer python-patterns pytorch-patterns react-native-patterns react-patterns react-performance redis-patterns security-review swiftui-patterns typescript-patterns",
  },
  {
    plugin: "superpowers",
    market: "superpowers-marketplace",
    repo: "obra/superpowers-marketplace",
    names:
      "brainstorming requesting-code-review systematic-debugging test-driven-development writing-plans",
  },
  {
    plugin: "ui-ux-pro-max",
    market: "ui-ux-pro-max-skill",
    repo: "nextlevelbuilder/ui-ux-pro-max-skill",
    names: "ui-ux-pro-max brand design-system",
  },
  {
    plugin: "static-analysis",
    market: "trailofbits",
    repo: "trailofbits/skills",
    names: "semgrep codeql",
  },
  ...["supply-chain-risk-auditor", "insecure-defaults", "property-based-testing"].map((plugin) => ({
    plugin,
    market: "trailofbits",
    repo: "trailofbits/skills",
    names: plugin,
  })),
  {
    plugin: "graphify",
    market: "graphify",
    repo: "Graphify-Labs/graphify",
    names: "graphify",
  },
  {
    plugin: "diagram-design",
    market: "diagram-design",
    repo: "cathrynlavery/diagram-design",
    names: "diagram-design",
  },
  {
    plugin: "figma",
    market: "claude-plugins-official",
    repo: "anthropics/claude-plugins-official",
    names: "figma",
  },
];
