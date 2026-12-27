import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// config.toml serves the local stack, the auth-email workflow the real project: nothing but this
// test keeps the two and the template files in step
const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const config = read("supabase/config.toml");
const workflow = read(".github/workflows/auth-email.yml");

const block =
  /^\[auth\.email\.(template|notification)\.(\w+)\]\n(?:enabled = true\n)?subject = "(.+)"\ncontent_path = "\.\/(.+)"$/gm;
const mails = [...config.matchAll(block)].map(([, kind, name = "", subject = "", path = ""]) => ({
  // the name of the same mail in the Management API
  id: kind === "template" ? name : `${name}_notification`,
  subject,
  path,
  html: read(path),
}));
const codeMails = ["confirmation", "magic_link", "recovery"];

it("sends every template file, with the same subject in both places", () => {
  expect(mails.map((m) => m.id)).toEqual([...codeMails, "password_changed_notification"]);
  expect(mails.map((m) => m.path).toSorted()).toEqual(
    readdirSync(new URL("supabase/templates/", root))
      .map((file) => `supabase/templates/${file}`)
      .toSorted(),
  );
  for (const { id, subject, path } of mails) {
    expect(workflow).toContain(`mailer_subjects_${id}: "${subject}"`);
    const variable = new RegExp(`--rawfile (\\w+) ${path}`).exec(workflow)?.[1];
    expect(workflow, path).toMatch(new RegExp(`mailer_templates_${id}_content: \\$${variable}\\b`));
  }
});

it("shows the code once and says that it lasts ten minutes, as both settings do", () => {
  expect(config).toMatch(/^otp_expiry = 600$/m);
  expect(workflow).toContain("mailer_otp_exp: 600,");
  for (const { id, html } of mails.filter((m) => codeMails.includes(m.id))) {
    expect(html.match(/\{\{ \.Token \}\}/g), id).toHaveLength(1);
    expect(html).toContain("รหัสนี้ใช้ได้ครั้งเดียวและหมดอายุภายใน 10 นาที");
    expect(html).toContain("expires in 10 minutes");
    // the code is the only way in: a link in a code mail is what a phishing mail looks like
    expect(html).not.toMatch(/<a\b|ConfirmationURL|TokenHash/);
  }
});

it("tells about a changed password without any token", () => {
  const html = mails.find((m) => m.id === "password_changed_notification")?.html;
  expect(html).toContain("{{ .SiteURL }}/login?mode=forgot");
  expect(html).not.toMatch(/Token|ConfirmationURL/);
  expect(workflow).toContain("mailer_notifications_password_changed_enabled: true");
});
