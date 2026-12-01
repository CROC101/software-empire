import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAlerts, disputes, failedJobs, latestRuns, type Run, waited } from "./alerts.ts";

let id = 0;
const run = (name: string, conclusion: string | null, status = "completed"): Run => ({
  id: ++id,
  name,
  path: name.startsWith("npm")
    ? "dynamic/dependabot/dependabot-updates"
    : `.github/workflows/${name}.yml`,
  status,
  conclusion,
  html_url: `https://github.com/x/y/actions/runs/${name}-${String(conclusion)}`,
  created_at: "2026-12-01T03:00:00Z",
});

void test("only the newest finished run of a watched workflow decides", () => {
  const list = [
    run("deploy", null, "in_progress"), // still running: skipped
    run("deploy", "failure"),
    run("deploy", "success"), // older green run does not hide the newer failure
    run("backup", "success"),
    run("backup", "failure"), // older failure, already fixed
    run("ci", "failure"), // not watched
    run("keep-alive", "timed_out"),
    run("npm_and_yarn in / for vite", "failure"), // Dependabot's own run, not a workflow of ours
  ];
  assert.deepEqual(
    failedJobs(list).map((r) => r.name),
    ["deploy", "keep-alive"],
  );
  assert.deepEqual(
    latestRuns(list).map((r) => `${r.name}:${String(r.conclusion)}`),
    ["deploy:failure", "backup:success", "ci:failure", "keep-alive:timed_out"],
    "every workflow, newest finished run only",
  );
});

void test("waited counts whole days and copes with no date", () => {
  const now = Date.parse("2026-12-04T12:00:00Z");
  assert.equal(waited("2026-12-01T10:00:00Z", now), "รอ 3 วัน");
  assert.equal(waited("2026-12-04T01:00:00Z", now), "รอไม่ถึงวัน");
  assert.equal(waited(null, now), "ไม่ทราบว่ารอมานานเท่าไร");
});

void test("alerts come worst first and each links to its fix", () => {
  const d = disputes.parse({
    disputes: "3",
    oldest: [{ id: "o1", title: "logo", satang: "150000", since: "2026-11-28T00:00:00Z" }],
  });
  const a = buildAlerts({
    down: [{ slug: "tarot", name: "Tarot", why: "ตอบ HTTP 502" }],
    disputes: d,
    commerceUrl: "https://market.example",
    jobs: [run("backup", "failure")],
    now: Date.parse("2026-12-01T00:00:00Z"),
  });
  assert.deepEqual(
    a.map((x) => [x.level, x.href]),
    [
      ["critical", "/admin/system"],
      ["critical", "/admin/jobs"],
      ["warning", "https://market.example/orders/o1"],
      ["warning", "https://market.example/orders"],
    ],
  );
  assert.equal(a[2]?.detail, "฿1,500 · รอ 3 วัน");
  assert.equal(a[3]?.title, "ข้อพิพาทอีก 2 เรื่อง");
});

void test("nothing wrong means no alerts, and a broken payload reads as none", () => {
  assert.deepEqual(
    buildAlerts({
      down: [],
      disputes: disputes.parse({}),
      commerceUrl: undefined,
      jobs: [],
      now: 0,
    }),
    [],
  );
});
