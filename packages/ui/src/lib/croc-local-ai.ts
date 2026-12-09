/// AI that runs inside the visitor's browser, nothing to install: Qwen3 0.6B through WebLLM on
/// WebGPU, downloaded once on the visitor's click and kept in Cache Storage. Every failure returns
/// null so the croc falls back to the site's facts. Replies are raw: the caller strips <think>.
/// Not Chrome's built-in Prompt API: it answers only in de/en/es/fr/ja, and the croc speaks Thai.
/// CSP for sites with the croc: script-src 'wasm-unsafe-eval', connect-src CROC_AI in vite.config.ts
/// (Hugging Face + CDN for the model, raw.githubusercontent.com for its wasm, Ollama on localhost).

export type Ask = (system: string, question: string) => Promise<string | null>;

export const WEB_MODEL = "Qwen3-0.6B-q4f16_1-MLC";
/** files in huggingface.co/mlc-ai/Qwen3-0.6B-q4f16_1-MLC total 351.5 MB (checked 2026-12-10) */
export const WEB_MODEL_MB = 350;
const OPT_IN = "em-croc-webai";

export const hasWebGPU = () => typeof navigator !== "undefined" && "gpu" in navigator;

/** the visitor turned the web AI on before (the model is in their cache) */
export function webAIChosen() {
  try {
    return localStorage.getItem(OPT_IN) === "1";
  } catch {
    return false;
  }
}

function rememberWebAI(on: boolean) {
  try {
    if (on) localStorage.setItem(OPT_IN, "1");
    else localStorage.removeItem(OPT_IN);
  } catch {
    // private window: the choice lasts for this page only
  }
}

/**
 * Qwen3 0.6B in the browser. The first call downloads the model (progress 0..1), later visits
 * read it from Cache Storage. Throws when the GPU or the download fails.
 */
export async function loadWebAI(onProgress: (fraction: number) => void): Promise<Ask> {
  // shortcut: runs on the main thread (the GPU does the work); move to WebWorkerMLCEngine if typing lags
  const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
  let engine;
  try {
    engine = await CreateMLCEngine(WEB_MODEL, {
      initProgressCallback: (r) => onProgress(r.progress),
    });
  } catch (cause) {
    rememberWebAI(false);
    throw cause;
  }
  rememberWebAI(true);
  return async (system, question) => {
    try {
      const reply = await engine.chat.completions.create({
        messages: [
          { role: "system", content: system },
          { role: "user", content: question },
        ],
        max_tokens: 300,
        temperature: 0.3,
        extra_body: { enable_thinking: false },
      });
      return reply.choices[0]?.message.content || null;
    } catch {
      return null;
    }
  };
}
