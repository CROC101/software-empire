/**
 * /mcp is an MCP server any AI client can add: one tool, no sign-in, nothing stored.
 * Every other request goes to the launch gate that serves the page.
 */
import gate from "@empire/core/launch-gate-worker";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { INKS, LOOK, PAPERS, SIZE, write } from "./lib/ink";
import { toHash } from "./lib/link";
import { NAME } from "./lib/name";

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
            "Turns Thai or English text into natural handwriting on A4 paper. Returns a link that opens the note in the app, where the user can edit it, use their own recorded handwriting, draw on it, and save PNG, SVG or PDF. Always give the user the link. '# ' starts a heading and '- ' a bullet.",
          inputSchema: z.object({
            text: z.string().min(1).max(MAX_TEXT).describe("The text to write"),
            paper: z.enum(PAPERS).default(LOOK.paper),
            ink: z.enum(Object.keys(INKS) as (keyof typeof INKS)[]).default(LOOK.ink),
            size: z
              .number()
              .int()
              .min(SIZE.min)
              .max(SIZE.max)
              .default(LOOK.size)
              .describe("Letter size in px on a page 794 px wide"),
            seed: z.number().int().default(LOOK.seed).describe("Another number, another hand"),
            svg: z
              .boolean()
              .optional()
              .describe(
                `Also return the pages as SVG code. Default: only for text up to ${SVG_TEXT} characters, because long pages are very large`,
              ),
          }),
          annotations: { readOnlyHint: true, openWorldHint: false },
        },
        async ({ text, svg = text.length <= SVG_TEXT, ...look }) => {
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
