export type StudioMode = "Image" | "Video" | "Audio" | "Studios" | "Agentic";
export type StudioAsset = {
  mode?: StudioMode;
  title: string;
  prompt: string;
  src: string;
  model: string;
};

export const studioModes = {
  Image: {
    models: ["Tiny Mango 3", "Parley Image 2.6", "Bosona Echo", "Stillwater 4.5", "Quill 2"],
    placeholder: "Describe the image you want to create…",
    suggestion:
      "Editorial close-up on a rainy Tokyo street. Cobalt light from a vending machine, 35mm film grain, flash reflecting in the raindrops.",
  },
  Video: {
    models: ["Driftline 2.6", "Lyra 2", "Comet 4.5", "Happy Tidal", "Overrun"],
    placeholder: "Describe your video, camera movement and action…",
    suggestion:
      "A slow push through a packed night market. The camera follows a red umbrella as it disappears into a cloud of steam.",
  },
  Audio: {
    models: ["Sound Effects", "Voiceover", "Lipsync"],
    placeholder: "Describe a sound or paste a script…",
    suggestion:
      "A midnight train pulling out of a station. Wheels clatter over the tracks and a final whistle fades into the rain.",
  },
  Studios: {
    models: ["Cinema Studio", "Anime Studio", "Character Studio"],
    placeholder: "Describe your scene, character and style…",
    suggestion:
      "Two runners pause at the edge of a flooded stadium at dawn. Wind ripples through their shirts. Hand-painted anime backgrounds.",
  },
  Agentic: {
    models: ["Bosona Agent", "Creative Director", "Storyboard"],
    placeholder: "What would you like to make?",
    suggestion:
      "Plan a three-shot launch film for a ceramic watch, starting with a macro shot of the dial and finishing on a wide desert skyline.",
  },
} satisfies Record<StudioMode, { models: string[]; placeholder: string; suggestion: string }>;

export function modelChoices(mode: StudioMode, initial: string) {
  return [...new Set([initial.trim(), ...studioModes[mode].models].filter(Boolean))];
}

// The local preview picks an existing still. The reference file stays in its own object URL.
export function pickStill(samples: string[], prompt: string, previous = "") {
  const distinct = [...new Set(samples.filter(Boolean))];
  const pool = distinct.length > 1 ? distinct.filter((src) => src !== previous) : distinct;
  if (!pool.length) return "";
  let index = 0;
  for (const glyph of prompt) index = (index * 31 + glyph.codePointAt(0)!) % pool.length;
  return pool[index];
}

export function shortTitle(prompt: string) {
  const text = Array.from(prompt.trim().replace(/\s+/g, " "));
  return text.length > 54 ? text.slice(0, 53).join("") + "…" : text.join("");
}
