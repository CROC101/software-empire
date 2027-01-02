// Optional. Requires Playwright and its Chromium browser on the QA machine.
import { strict as check } from "node:assert";
import { createRequire } from "node:module";
import { paths } from "../src/lib/routes.ts";

const require = createRequire(import.meta.url);

const base = "http://127.0.0.1:" + Number(process.env.PORT || 3281);
export async function testFlows(p) {
  const errors = [];
  const size = (width, height) => p.setViewportSize({ width, height });
  p.on("pageerror", (err) => errors.push(err.message.slice(0, 150)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 140));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const wait = async () => {
    await p.waitForSelector("[data-ready=true]");
    await p.waitForTimeout(200);
  };
  const goto = async (url) => {
    await p.goto(base + url);
    await wait();
  };
  const reload = async () => {
    await p.reload();
    await wait();
  };
  const hit = async (name) => p.getByRole("button", { name, exact: true }).first().click();
  const at = async (url) => {
    await p.waitForURL((u) => u.pathname.replace(/\/$/, "") + u.search === url);
    await wait();
  };
  await size(1440, 900);
  await goto("/routes");
  check.equal(await p.locator(".rt-entries a").count(), paths.length);
  await p.getByLabel("Find a page").fill("relight");
  await p.locator('.rt-entries a[href="/apps/relight"]').click();
  await at("/apps/relight");
  await reload();
  await p.goBack();
  await at("/routes?q=relight");
  await p.waitForFunction(() => document.querySelector(".rt-search input")?.value === "relight");
  check.ok((await p.locator(".rt-entries a").count()) > 0);
  await p.goForward();
  await at("/apps/relight");
  console.log("directory, back/forward, reload passed");
  await p.keyboard.press("Control+k");
  const input = p.getByLabel("Search tools and projects");
  await input.fill("/plugins/draftboard");
  await input.press("Enter");
  await at("/plugins/draftboard");
  await p.locator("[data-nav=Image]").click();
  await at("/ai/image");
  const model = p.locator("[aria-label=Model]").first();
  await model.selectOption({ label: "Stillwater 4.5" });
  await at("/ai/image?model=stillwater-4-5");
  await reload();
  check.equal(await model.inputValue(), "Stillwater 4.5");
  const prompt = p.locator("[aria-label=Prompt]").first();
  await prompt.fill("Extreme closeup of a rain drop");
  await prompt.press("Control+Enter");
  await hit("Save to assets");
  await goto("/library");
  check.equal(await p.locator(".rt-saved").count(), 1);
  await p.locator(".rt-saved .rt-card").click();
  await at("/ai/image?model=stillwater-4-5");
  check.equal(await prompt.inputValue(), "Extreme closeup of a rain drop");
  console.log("search, model, studio and library passed");
  await goto("/academy/courses/ai-creation/introduction");
  await hit("Mark complete");
  await reload();
  await p.getByRole("button", { name: "Completed", exact: true }).first().waitFor();
  await p.getByText("Next lesson", { exact: true }).click();
  await at("/academy/courses/ai-creation/your-first-video");
  await goto("/control-room/skills");
  await p.locator(".rt-card").first().click();
  await at("/control-room");
  check.ok(await p.getByLabel("Describe your project").inputValue());
  await hit("Create project");
  await p.locator(".rt-plan").waitFor();
  await goto("/control-room/projects");
  check.equal(await p.locator(".rt-draft").count(), 1);
  await goto("/gpu/all");
  await hit("Launch demo");
  await at("/gpu/my-computers");
  check.equal(await p.locator(".rt-machine").count(), 1);
  await goto("/arena/image");
  await p.getByText("Tie", { exact: true }).click();
  await reload();
  await p.getByText("Recent votes").waitFor();
  console.log("lessons, projects, GPU and voting passed");
  await size(390, 844);
  await goto("/");
  await hit("Create");
  await hit("All routes");
  await at("/routes");
  await p.locator('.rt-entries a[href="/generate"]').click();
  await at("/generate");
  await p.goBack();
  await at("/routes");
  await p.locator(".mobile-tabs button").last().click();
  await at("/profile");
  console.log("mobile links passed", errors);
  check.deepEqual(errors, []);
}
export async function renderAll(p, width, height) {
  const issues = [];
  const queue = paths.values();
  let done = 0;
  const parallel = async (page) => {
    page.on("pageerror", (err) => issues.push([page.url(), err.message.slice(0, 150)]));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push([page.url(), m.text().slice(0, 130)]);
    });
    page.on("response", (r) => {
      if (r.status() >= 400) issues.push([page.url(), r.url(), r.status()]);
    });
    await page.setViewportSize({ width, height });
    for (const path of queue) {
      try {
        const r = await page.goto(base + path + (path === "/" ? "" : "/"), {
          waitUntil: "domcontentloaded",
          timeout: 20000,
        });
        await page.waitForSelector("[data-ready=true]", { state: "attached", timeout: 12000 });
        const geom = await page.evaluate(async () => {
          await document.fonts.ready;
          let root = document.documentElement;
          return [
            root.scrollWidth - root.clientWidth,
            document.title,
            document.body.innerText.length,
          ];
        });
        if (r.status() !== 200 || geom[0] > 0 || geom[2] < 30 || !geom[1].includes("Bosona"))
          issues.push([path, geom]);
        if (++done % 100 === 0) console.log(done, issues.length);
      } catch (e) {
        issues.push([path, e.message.slice(0, 180)]);
      }
    }
  };
  const ctx = p.context();
  await Promise.all([parallel(p), parallel(await ctx.newPage()), parallel(await ctx.newPage())]);
  console.log(
    "Rendered",
    width,
    height,
    done,
    "issues",
    issues.length,
    JSON.stringify(issues.slice(0, 10)),
  );

  check.equal(issues.length, 0);
  check.equal(done, paths.length);
}
if (import.meta.main) {
  const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  try {
    const flowsContext = await browser.newContext({ reducedMotion: "reduce" });
    await testFlows(await flowsContext.newPage());
    await flowsContext.close();
    if (process.argv.includes("--all")) {
      for (const [width, height] of [
        [390, 844],
        [1440, 900],
      ]) {
        const context = await browser.newContext({ reducedMotion: "reduce" });
        await renderAll(await context.newPage(), width, height);
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
