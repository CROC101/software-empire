import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { subsystems } from "./subsystems";

// hub.gate() keeps an app without a row in hub.apps closed for everyone
it("gives every app a row in hub.apps", () => {
  const dir = new URL("../../../supabase/migrations/", import.meta.url);
  const inserts = readdirSync(dir)
    .map((file) => readFileSync(new URL(file, dir), "utf8"))
    .flatMap((sql) => sql.match(/insert into hub\.apps[^;]*;/g) ?? [])
    .join();
  expect(subsystems.map((s) => s.slug).filter((slug) => !inserts.includes(`('${slug}'`))).toEqual(
    [],
  );
});
