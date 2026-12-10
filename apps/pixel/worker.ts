/** The crocwork-pixel Worker: only the shared launch gate. The game runs in the browser. */
import gate from "../../packages/core/src/launch-gate-worker";

type Fetcher = { fetch: (input: Request | string, init?: RequestInit) => Promise<Response> };
type Env = { ASSETS: Fetcher; HUB: Fetcher; APP?: string };

export default {
  fetch: (request: Request, env: Env): Promise<Response> => gate.fetch(request, env),
};
