import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalizeDocument } from "@/lib/editor/types";
import { designType } from "@/lib/design-types";
import { templatePreview } from "./api";
import { BUILTIN_TEMPLATES } from "./builtin-templates";

describe("built-in templates", () => {
  it.each(BUILTIN_TEMPLATES.map((template) => [template.title, template] as const))(
    "%s has a preview, a known type and a document that opens",
    (_title, template) => {
      expect(existsSync(`public${templatePreview(template.id)}`)).toBe(true);
      expect(designType(template.designType)).toBeDefined();
      expect(normalizeDocument(template.document)).toMatchObject({
        pages: template.document.pages,
      });
    },
  );
});
