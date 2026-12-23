#!/usr/bin/env node
// Lists the Claude Code plugins, MCP servers and skills on this computer and saves names, versions and status only.
// Nothing is sent anywhere: the result is one file, pc-scan.json, in the folder you run this from.
// Usage: node scan-pc.mjs          scan and save pc-scan.json
//        node scan-pc.mjs --test   self-check, writes nothing
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import process from "node:process";
import console from "node:console";

const CLAUDE = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
const STATE = path.join(process.env.CLAUDE_CONFIG_DIR ? CLAUDE : os.homedir(), ".claude.json");
const readJson = (f, d) => {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    if (e.code === "ENOENT") return d;
    throw new Error(`อ่านไฟล์ไม่ได้: ${path.basename(f)} (${e.message})`, { cause: e });
  }
};

// Anything that looks like a key, an address, an email or a home folder stops the save.
const PRIVATE =
  /https?:\/\/|sk-[\w-]{16,}|gh[pousr]_\w{20,}|github_pat_|AIza[\w-]{30,}|AKIA[0-9A-Z]{16}|xox[bap]-|sbp_|eyJ[\w-]{15,}|Bearer\s|[\w.+-]+@[\w-]+\.(?:com|net|org|io|dev|ac\.\w+|co\.\w+)|[\\/]Users[\\/]|[\\/]home[\\/]/i;

const statusOf = (s) =>
  /connected/i.test(s) && !/fail|not connected/i.test(s)
    ? "ok"
    : /auth/i.test(s) && !/fail/i.test(s)
      ? "auth"
      : /disabled/i.test(s)
        ? "off"
        : /pending/i.test(s)
          ? "unknown"
          : "fail";
// "plugin:supabase:supabase: https://… - √ Connected" gives ["supabase", "ok"]. The address is dropped here.
function parseMcpList(text) {
  const found = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^(.+?): .*? - (\S .+)$/.exec(line.trim());
    if (!m) continue;
    const name = m[1].replace(/^plugin:[^:]+:/, ""),
      status = statusOf(m[2]);
    if (found[name] !== "ok") found[name] = status;
  }
  return found;
}

// Some plugins group skills in subfolders, so "deep" looks two levels further down.
function skillsIn(dir, deep = 0) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name, "SKILL.md");
    if (!fs.existsSync(file)) return deep ? skillsIn(path.join(dir, name), deep - 1) : [];
    const head =
      /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, "utf8"))?.[1] || "";
    return [{ name, manual: /^disable-model-invocation:\s*true/m.test(head) }];
  });
}

function scan() {
  const settings = readJson(path.join(CLAUDE, "settings.json"), {});
  const state = readJson(STATE, {});
  const markets = readJson(path.join(CLAUDE, "plugins", "known_marketplaces.json"), {});
  const installed =
    readJson(path.join(CLAUDE, "plugins", "installed_plugins.json"), {}).plugins || {};

  const skills = {};
  for (const s of skillsIn(path.join(CLAUDE, "skills"))) {
    const o = settings.skillOverrides?.[s.name];
    skills[s.name] = {
      state: o === "off" ? "off" : o === "user-invocable-only" || s.manual ? "manual" : "auto",
    };
  }
  const plugins = Object.entries(installed).map(([key, list]) => {
    const [name, market] = key.split("@"),
      on = settings.enabledPlugins?.[key] === true;
    for (const s of on ? skillsIn(path.join(list[0].installPath || "", "skills"), 2) : [])
      skills[s.name] ??= { state: s.manual ? "manual" : "auto", from: name };
    return {
      name,
      market,
      repo: markets[market]?.source?.repo,
      version: String(list[0].version || "").slice(0, 12),
      on,
    };
  });

  const win = process.platform === "win32";
  const run = (args) =>
    (win
      ? spawnSync(`claude ${args}`, {
          shell: true,
          encoding: "utf8",
          cwd: os.homedir(),
          timeout: 60000,
        })
      : spawnSync("claude", args.split(" "), {
          encoding: "utf8",
          cwd: os.homedir(),
          timeout: 60000,
        })
    ).stdout || "";
  const mcp = parseMcpList(run("mcp list"));
  for (const n of Object.keys(state.mcpServers || {})) mcp[n] ??= "unknown";
  for (const p of Object.values(state.projects || {}))
    for (const n of Object.keys(p.mcpServers || {})) mcp[n] ??= "project";

  return {
    v: 1,
    id: createHash("sha256").update(os.hostname()).digest("hex").slice(0, 12),
    at: new Date().toISOString().slice(0, 16),
    os: { win32: "Windows", darwin: "macOS", linux: "Linux" }[process.platform] || process.platform,
    claude: /[\d.]+/.exec(run("--version"))?.[0] || "",
    model: settings.model || "",
    effort: settings.effortLevel || "",
    plugins: plugins.sort((a, b) => a.name.localeCompare(b.name)),
    mcp: Object.entries(mcp).map(([name, status]) => ({ name, status })),
    skills: Object.entries(skills).map(([name, s]) => ({ name, ...s })),
  };
}

function test() {
  const r = parseMcpList(
    "Checking MCP server health…\n\nplugin:a:db: https://x.test/mcp?ref=secret - √ Connected\ndb: https://x.test - ! Needs authentication\nfoo-bar: npx -y foo - bar - × Failed to connect — no auth\nclaude.ai Docs: https://y.test - ✓ Connected\noff1: npx x - ⊘ Disabled for this project",
  );
  assert.deepEqual(r, { db: "ok", "foo-bar": "fail", "claude.ai Docs": "ok", off1: "off" });
  for (const bad of ["https://a.b", "C:\\Users\\me", "me@mail.com", "Bearer abc"])
    assert(PRIVATE.test(JSON.stringify({ bad })), bad);
  assert(
    !PRIVATE.test(
      JSON.stringify({ name: "superpowers", repo: "obra/superpowers", version: "7.0.2" }),
    ),
  );
  console.log("self-check ผ่าน");
}

if (process.argv[2] === "--test") test();
else {
  if (!fs.existsSync(CLAUDE)) {
    console.error("ไม่พบ Claude Code ในเครื่องนี้");
    process.exit(1);
  }
  console.log("กำลังตรวจเครื่องนี้ (ประมาณครึ่งนาที)…");
  const pc = scan(),
    text = JSON.stringify(pc, null, 1),
    leak = PRIVATE.exec(text);
  if (leak) {
    console.error("หยุด ไม่บันทึก: ผลตรวจมีข้อความที่ดูเป็นข้อมูลส่วนตัว ใกล้ตำแหน่ง", leak.index);
    process.exit(1);
  }
  fs.writeFileSync("pc-scan.json", text);
  console.log(`ปลั๊กอิน ${pc.plugins.length}, MCP ${pc.mcp.length}, สกิล ${pc.skills.length}`);
  console.log(`บันทึกแล้วที่ ${path.resolve("pc-scan.json")} ลากไฟล์นี้ไปวางบนหน้าเว็บได้เลย`);
}
