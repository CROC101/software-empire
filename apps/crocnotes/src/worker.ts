/**
 * /mcp is an MCP server any AI client can add: one tool, no sign-in, nothing stored.
 * Every other request goes to the launch gate that serves the page.
 */
import gate from "@empire/core/launch-gate-worker";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  ALIGNS,
  INKS,
  LATIN,
  LEADING,
  LOOK,
  MARKERS,
  PAPERS,
  SIZE,
  VARY,
  VARY_KEYS,
  vary,
  write,
  type Vary,
} from "./lib/ink";
import { toHash } from "./lib/link";
import { NAME } from "./lib/name";

const VARY_HELP: Record<keyof Vary, string> = {
  shape: "How much a letter changes shape each time, in percent",
  sizes: "How much letter sizes differ, in percent",
  slant: "Lean in degrees, positive leans right",
  gap: "How much the gaps between letters differ, in percent",
  space: "How much the gaps between words differ, in percent",
  line: "How far the writing wanders off the line, in percent",
  press: "How much the pen pressure changes, in percent",
};
const number = ({ min, max }: { min: number; max: number }) => z.number().int().min(min).max(max);

// not exported: workerd refuses to start when a Worker exports anything but handlers
const MAX_TEXT = 4000;
/** Longer pages are hundreds of KB of SVG, which would fill the AI's context. */
const SVG_TEXT = 400;

const mcp = (origin: string) =>
  createMcpHandler(
    () => {
      const server = new McpServer({ name: NAME, version: "1.0.0" });
      server.registerTool(
        "write_handwriting",
        {
          title: "Write as handwriting",
          description:
            "Turns Thai or English text into natural handwriting on A4 paper. Returns a link that opens the note in the app, where the user can edit it, use their own recorded handwriting, draw on it, and save PNG, SVG or PDF. Always give the user the link. '# ' starts a heading and '- ' a bullet, and ==words== are highlighted.",
          inputSchema: z.object({
            text: z.string().min(1).max(MAX_TEXT).describe("The text to write"),
            paper: z.enum(PAPERS).default(LOOK.paper),
            ink: z.enum(Object.keys(INKS) as (keyof typeof INKS)[]).default(LOOK.ink),
            size: number(SIZE)
              .default(LOOK.size)
              .describe("Letter size in px on a page 794 px wide"),
            seed: z.number().int().default(LOOK.seed).describe("Another number, another hand"),
            marker: z
              .enum(Object.keys(MARKERS) as (keyof typeof MARKERS)[])
              .default(LOOK.marker)
              .describe("Colour of the highlighted words"),
            align: z.enum(ALIGNS).default(LOOK.align),
            leading: number(LEADING)
              .default(LOOK.leading)
              .describe("From one line to the next, in percent of the letter size"),
            latin: number(LATIN)
              .default(LOOK.latin)
              .describe("Size of English letters, in percent of the Thai ones"),
            grain: z.boolean().default(LOOK.grain).describe("Show paper fibres and rough ink"),
            landscape: z.boolean().default(LOOK.landscape).describe("Turn the page on its side"),
            stock: z
              .enum(["a4", "a3", "a5", "a6", "b5", "letter", "legal", "square"])
              .default(LOOK.stock)
              .describe("Paper size"),
            vary: z
              .object(
                Object.fromEntries(
                  VARY_KEYS.map((key) => [
                    key,
                    number(VARY[key]).default(LOOK[key]).describe(VARY_HELP[key]),
                  ]),
                ),
              )
              .partial()
              .optional()
              .describe("How natural or untidy the hand is. Leave out for an everyday hand"),
            svg: z
              .boolean()
              .optional()
              .describe(
                `Also return the pages as SVG code. Default: only for text up to ${SVG_TEXT} characters, because long pages are very large`,
              ),
          }),
          annotations: { readOnlyHint: true, openWorldHint: false },
        },
        async ({ text, svg = text.length <= SVG_TEXT, vary: hand, ...rest }) => {
          const look = { ...rest, ...vary((key) => hand?.[key] ?? LOOK[key]) };
          const { pages, missing } = write(text, look);
          const lines = [`${origin}/#${await toHash({ text, look })}`, `Pages: ${pages.length}`];
          if (missing.length) lines.push(`Left out, no such letter: ${missing.join(" ")}`);
          return {
            content: [lines.join("\n"), ...(svg ? pages : [])].map((part) => ({
              type: "text" as const,
              text: part,
            })),
          };
        },
      );
      return server;
    },
    { maxRequestBodySize: 64 * 1024 },
  );

export default {
  fetch(request: Request, env: Parameters<typeof gate.fetch>[1]): Promise<Response> {
    const { origin, pathname } = new URL(request.url);
    return pathname === "/mcp" ? mcp(origin).fetch(request) : gate.fetch(request, env);
  },
};
