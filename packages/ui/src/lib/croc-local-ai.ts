/// AI that runs inside the visitor's browser, nothing to install. Every failure returns null so
/// the croc falls back to the site's facts. Replies are raw: the caller strips <think>.
/// 1. Gemini Nano built into Chrome (Prompt API, Chrome 148+ desktop). It only speaks en/ja/es/de/fr,
///    so Chrome's own Translator API carries Thai in and out (th <-> en, also on-device).
/// 2. Qwen3 0.6B through WebLLM on WebGPU, downloaded once on the visitor's click.
/// CSP for sites with the croc: script-src 'wasm-unsafe-eval', connect-src CROC_AI in vite.config.ts
/// (Hugging Face + CDN for the model, raw.githubusercontent.com for its wasm, Ollama on localhost).

export type Ask = (system: string, question: string) => Promise<string | null>;

/** files in huggingface.co/mlc-ai/Qwen3-0.6B-q4f16_1-MLC (and q4f32_1) total ~351 MB (checked 2026-12-10) */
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

/** f16 weights need the shader-f16 GPU feature; many laptop GPUs lack it, so they get f32 */
async function webModel() {
  if (!hasWebGPU()) throw new Error("no WebGPU");
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error("no WebGPU adapter");
  return adapter.features.has("shader-f16") ? "Qwen3-0.6B-q4f16_1-MLC" : "Qwen3-0.6B-q4f32_1-MLC";
}

/**
 * Qwen3 0.6B in the browser. The first call downloads the model (progress 0..1), later visits
 * read it from Cache Storage. Throws when the GPU or the download fails.
 */
export async function loadWebAI(onProgress: (fraction: number) => void): Promise<Ask> {
  let engine;
  try {
    const model = await webModel();
    // shortcut: runs on the main thread (the GPU does the work); move to WebWorkerMLCEngine if typing lags
    const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
    engine = await CreateMLCEngine(model, {
      initProgressCallback: (r) => onProgress(r.progress),
    });
  } catch (cause) {
    rememberWebAI(false);
    console.warn("croc web AI:", cause);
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

// --- Gemini Nano in Chrome -------------------------------------------------------------------

type Availability = "unavailable" | "downloadable" | "downloading" | "available";
type Monitor = {
  addEventListener(type: "downloadprogress", fn: (e: { loaded: number }) => void): void;
};
type Session = { prompt(text: string): Promise<string>; destroy(): void };
type Translator = { translate(text: string): Promise<string> };
type ChromeAI = {
  LanguageModel?: {
    availability(o: object): Promise<Availability>;
    create(o: object): Promise<Session>;
  };
  Translator?: {
    availability(o: object): Promise<Availability>;
    create(o: object): Promise<Translator>;
  };
};

const EN = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};
const GEMINI_RULES =
  "You are the friendly crocodile assistant of this website. Answer in at most three short sentences. " +
  "Use only the facts below. If they are not enough, say you do not know and suggest contacting the site owner. " +
  "Never invent facts.\n\n";
const TH_EN = { sourceLanguage: "th", targetLanguage: "en" };
const EN_TH = { sourceLanguage: "en", targetLanguage: "th" };

/**
 * "ready": Gemini Nano and the Thai translators are already on this device.
 * "download": Chrome can fetch them (Chrome's own download, on the visitor's click).
 * null: not Chrome 148+ desktop, or the device is too small for Gemini Nano.
 */
export async function geminiState(): Promise<"ready" | "download" | null> {
  const { LanguageModel, Translator } = globalThis as ChromeAI;
  if (!LanguageModel || !Translator) return null;
  try {
    const all = await Promise.all([
      LanguageModel.availability(EN),
      Translator.availability(TH_EN),
      Translator.availability(EN_TH),
    ]);
    if (all.includes("unavailable")) return null;
    return all.every((a) => a === "available") ? "ready" : "download";
  } catch {
    return null;
  }
}

/** Opens Gemini Nano with Thai in and out. Call from a click when geminiState() is "download". */
export async function loadGemini(onProgress: (fraction: number) => void): Promise<Ask> {
  const { LanguageModel, Translator } = globalThis as ChromeAI;
  if (!LanguageModel || !Translator) throw new Error("no built-in AI");
  const monitor = (m: Monitor) =>
    m.addEventListener("downloadprogress", (e) => onProgress(e.loaded));
  const [toEn, toTh] = await Promise.all([
    Translator.create({ ...TH_EN, monitor }),
    Translator.create({ ...EN_TH, monitor }),
  ]);
  // the first create downloads Gemini Nano when needed; later ones are instant
  (await LanguageModel.create({ ...EN, monitor })).destroy();
  return async (system, question) => {
    let session: Session | undefined;
    try {
      // systemPrompt() = Thai rules, a blank line, then the facts; the rules are restated in English
      const facts = system.split("\n\n").slice(1).join("\n\n");
      const [en, q] = await Promise.all([toEn.translate(facts), toEn.translate(question)]);
      // a fresh session per question: the system prompt carries this question's facts
      session = await LanguageModel.create({
        ...EN,
        initialPrompts: [{ role: "system", content: GEMINI_RULES + en }],
      });
      const answer = await session.prompt(q);
      return answer ? await toTh.translate(answer) : null;
    } catch {
      return null;
    } finally {
      session?.destroy();
    }
  };
}
