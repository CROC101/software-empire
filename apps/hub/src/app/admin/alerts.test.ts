import assert from "node:assert/strict";
import { test } from "node:test";
import {
  backupFiles,
  buildAlerts,
  disputes,
  failedJobs,
  latestRuns,
  type Run,
  staleBackup,
  waited,
} from "./alerts.ts";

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
    backups: [],
    now: Date.parse("2026-12-01T00:00:00Z"),
  });
  assert.deepEqual(
    a.map((x) => [x.level, x.href]),
    [
      ["critical", "/admin/system"],
      ["critical", "/admin/jobs"],
      ["critical", "/admin/backups"],
      ["warning", "https://market.example/orders/o1"],
      ["warning", "https://market.example/orders"],
    ],
  );
  assert.equal(a[2]?.detail, "ยังไม่มีไฟล์สำรองเลย");
  assert.equal(a[3]?.detail, "฿1,500 · รอ 3 วัน");
  assert.equal(a[4]?.title, "ข้อพิพาทอีก 2 เรื่อง");
});

void test("nothing wrong means no alerts, and a broken payload reads as none", () => {
  assert.deepEqual(
    buildAlerts({
      down: [],
      disputes: disputes.parse({}),
      commerceUrl: undefined,
      jobs: [],
      backups: null, // GitHub did not answer: no backup alarm
      now: 0,
    }),
    [],
  );
});

const file = (name: string, created_at: string, expired = false) => ({
  id: created_at.length,
  name,
  size_in_bytes: 1,
  expired,
  created_at,
  expires_at: created_at,
  workflow_run: null,
});

void test("only live backup files count, and older than 30 hours is stale", () => {
  const list = [
    file("backup-20261129-1941.tar.gz.enc", "2026-11-29T19:45:00Z"),
    file("playwright-report", "2026-12-01T10:00:00Z"),
    file("backup-20261130-1941.tar.gz.enc", "2026-11-30T19:45:00Z"),
    file("backup-20261101-1941.tar.gz.enc", "2026-11-01T19:45:00Z", true),
  ];
  assert.deepEqual(
    backupFiles(list).map((f) => f.name),
    ["backup-20261130-1941.tar.gz.enc", "backup-20261129-1941.tar.gz.enc"],
  );
  assert.equal(staleBackup(list, Date.parse("2026-12-01T12:00:00Z")), false); // 16 h
  assert.equal(staleBackup(list, Date.parse("2026-12-02T02:00:00Z")), true); // 30 h 15 m
  assert.equal(staleBackup([], 0), true);
});
