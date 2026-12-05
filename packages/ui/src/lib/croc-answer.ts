// The croc assistant's two brains. First choice: the owner's local Ollama (only answers on a
// machine that runs it and lists this site in OLLAMA_ORIGINS). Always there: the site's own facts,
// matched by shared character pairs, so Thai (no spaces between words) matches too.

/** One thing the croc knows: a question people ask, its answer, and where to read more. */
export type CrocFact = { q: string; a: string; href?: string; tags?: string };

export const OLLAMA_URL = "http://localhost:11434";

// polite endings carry no meaning but dilute short Thai questions
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ครับ|ค่ะ|คะ|นะ|จ้า|หน่อย/g, "")
    .replace(/[\s\p{P}\p{S}]+/gu, "");

function pairs(s: string) {
  const out = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}

function score(q: Set<string>, f: CrocFact) {
  const known = pairs(norm(`${f.q} ${f.tags ?? ""}`));
  let hit = 0;
  for (const p of q) if (known.has(p)) hit++;
  return hit / q.size;
}

/** the fact that shares the most of the question's character pairs, or null below `min` (0..1) */
export function answerFromSite(
  facts: readonly CrocFact[],
  question: string,
  min = 0.3,
): CrocFact | null {
  const q = pairs(norm(question));
  if (q.size === 0) return null;
  let best: CrocFact | null = null;
  let top = min;
  for (const f of facts) {
    const s = score(q, f);
    if (s > top) {
      top = s;
      best = f;
    }
  }
  return best;
}

/** the `n` facts closest to the question, topped up from the start of the list; small local
 * models read only a few thousand tokens, so the AI never gets every fact of a big site */
export function nearestFacts(facts: readonly CrocFact[], question: string, n = 12): CrocFact[] {
  const q = pairs(norm(question));
  const ranked = q.size
    ? facts
        .map((f) => [score(q, f), f] as const)
        .filter(([s]) => s > 0)
        .sort((a, b) => b[0] - a[0])
        .map(([, f]) => f)
    : [];
  return [...new Set([...ranked, ...facts])].slice(0, n);
}

/** the facts as the AI's only source, in Thai */
export function systemPrompt(facts: readonly CrocFact[]) {
  return [
    "คุณคือจระเข้ผู้ช่วยของเว็บนี้ ตอบเป็นภาษาไทย สั้น ๆ ไม่เกิน 3 ประโยค เป็นกันเอง",
    "ใช้เฉพาะข้อมูลด้านล่าง ถ้าข้อมูลไม่พอ ให้บอกตรง ๆ ว่าไม่ทราบ และชวนติดต่อเจ้าของเว็บ ห้ามแต่งข้อมูลเอง",
    "",
    ...facts.map((f) => `ถาม: ${f.q}\nตอบ: ${f.a}`),
  ].join("\n");
}

/** models that think aloud wrap it in <think>; people only need the answer */
export const stripThinking = (s: string) => s.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

/** the first model in the local Ollama, or null when it is off or does not allow this site */
export async function ollamaModel(url = OLLAMA_URL): Promise<string | null> {
  try {
    const res = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return null;
    const { models } = (await res.json()) as { models?: { name: string }[] };
    return models?.[0]?.name ?? null;
  } catch {
    return null;
  }
}

/** the model's answer, or null on any failure (the caller falls back to the site's facts) */
export async function askOllama(
  model: string,
  system: string,
  question: string,
  url = OLLAMA_URL,
): Promise<string | null> {
  try {
    const res = await fetch(`${url}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: system },
          { role: "user", content: question },
        ],
        options: { num_predict: 400 },
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { message?: { content?: string } };
    return stripThinking(data.message?.content ?? "") || null;
  } catch {
    return null;
  }
}
