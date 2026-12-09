import { afterEach, describe, expect, it, vi } from "vitest";
import { loadModel, MODELS } from "./model";

/// Hugging Face blocks requests whose Referer is a *.workers.dev page (404, no CORS header),
/// which the browser reports as "Failed to fetch". The download must not send a Referer.

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loadModel", () => {
  it("downloads without a Referer", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("caches", { open: () => Promise.reject(new Error("no cache")) });

    await expect(loadModel("fine", () => {})).rejects.toThrow("HTTP 503");
    expect(fetchMock).toHaveBeenCalledWith(MODELS.fine.url, { referrerPolicy: "no-referrer" });
  });

  it("rejects a file whose hash does not match", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(new Uint8Array(MODELS.fast.bytes))),
    );
    vi.stubGlobal("caches", { open: () => Promise.reject(new Error("no cache")) });

    await expect(loadModel("fast", () => {})).rejects.toThrow("ไม่ตรงกับต้นฉบับ");
  });
});
