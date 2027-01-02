import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { art } from "../src/lib/art.ts";
import { blogs, menus, news } from "../src/lib/content.ts";
import {
  brands,
  games,
  posterLink,
  primary,
  productPaths,
  shortcuts,
  skills,
} from "../src/lib/directory.ts";
import { learnPaths, lessons, stories } from "../src/lib/learn.ts";
import {
  cinemaFrames,
  dramaFrames,
  galleries,
  productionPaths,
  studios,
} from "../src/lib/production.ts";
import {
  clean,
  historyURL,
  itemPath,
  paths,
  routeGroup,
  routeLabel,
  sceneFor,
  screenFor,
} from "../src/lib/routes.ts";
import { contests, programs, socialPaths, socialProjects } from "../src/lib/social.ts";
import { studioModes } from "../src/lib/studio.ts";
import { apps, categories, effects, effectUse, toolPaths } from "../src/lib/tools.ts";

const known = new Set(paths);
function checkDestination(url) {
  assert.ok(url && known.has(clean(url)), "Unregistered destination " + url);
}

test("every page has one canonical, filesystem-safe path and a directory listing", () => {
  const all = [
    "/",
    ...productPaths,
    ...productionPaths,
    ...socialPaths,
    ...learnPaths,
    ...toolPaths,
  ];
  assert.equal(new Set(all.map((path) => path.toLowerCase())).size, all.length);
  assert.deepEqual(known, new Set(all));
  assert.equal(paths.length, known.size);
  for (const path of paths) {
    assert.match(path, /^\/(?:[\w@.-]+(?:\/[\w@.-]+)*)?$/);
    assert.equal(new URL(path, "http://localhost").pathname, path);
    assert.equal(clean(path + "/?tab=test#anchor"), path);
    assert.ok(routeLabel(path).trim() && routeGroup(path).trim(), path);
  }
});

test("history URLs keep static export payloads and model queries on the same path", () => {
  for (const path of paths) {
    const target = (path === "/" ? "/" : path + "/") + "?q=two%20words&group=Learn#top";
    assert.equal(historyURL(path + "?q=two%20words&group=Learn#top"), target);
    assert.equal(historyURL(target), target);
    assert.equal(clean(target), path);
  }
});

test("navigation menus, home cards and academy exercises resolve to local pages", () => {
  for (const [group, entries] of Object.entries(menus)) {
    checkDestination(primary[group]);
    for (const [name] of entries) checkDestination(shortcuts[name]);
  }
  for (const url of [
    ...Object.values(primary),
    ...Object.values(shortcuts),
    ...Object.values(posterLink),
  ]) {
    checkDestination(url);
  }
  for (const item of news) {
    checkDestination(item.mode ? screenFor(item.mode, item.model) : itemPath(item.frames[0]));
  }
  for (const { id } of blogs) checkDestination(itemPath(id));
  for (const lesson of lessons) checkDestination(lesson[4]);
});

test("model selections survive a direct reload and each named production studio has a URL", () => {
  for (const mode of ["Image", "Video", "Audio"]) {
    for (const model of studioModes[mode].models) {
      const url = screenFor(mode, model);
      checkDestination(url);
      assert.deepEqual(sceneFor(url), { mode, model }, url);
    }
  }
  for (const [path, name] of Object.entries(studios)) {
    assert.equal(screenFor("Studios", name), path);
    assert.equal(sceneFor(path), null);
  }
});

test("projects, creator profiles, app categories and both effect views have distinct destinations", () => {
  for (const project of socialProjects) {
    assert.equal(itemPath(project.id), project.path);
    checkDestination("/@" + project.author);
  }
  const destinations = [
    ...categories.map(([slug]) => "/apps/" + slug),
    ...apps.map((app) => app.path),
    ...effects.flatMap((effect) => [effect.path, effectUse(effect)]),
  ];
  assert.equal(new Set(destinations).size, destinations.length);
  for (const path of destinations) checkDestination(path);
});

test("the route catalog has local, nonempty covers", () => {
  const ids = new Set([
    ...brands,
    ...[...games, ...skills].map((entry) => entry[1]),
    ...[...lessons, ...stories, ...contests].map((entry) => entry[2]),
    ...[...programs, ...socialProjects].map((project) => project.id),
    ...[...apps, ...effects].map((entry) => entry.cover),
    ...[
      ...cinemaFrames,
      ...dramaFrames,
      ...Object.values(galleries).flatMap((gallery) => gallery.examples),
    ].map(([id]) => id),
  ]);
  for (const id of ids) {
    const info = statSync(new URL("../public" + art(id), import.meta.url));
    assert.ok(info.isFile() && info.size > 0, art(id));
  }
});
