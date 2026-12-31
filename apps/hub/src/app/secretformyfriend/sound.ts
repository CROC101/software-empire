/* Every sound is made here from oscillators and noise. The tune is Auld Lang Syne, which is in the public domain. */
import type { Heard } from "./stage";

/** seconds per beat */
export const BEAT = 0.56;
/** [semitones above F, beats]: one upbeat, then sixteen bars that lead back into the upbeat */
export const TUNE: readonly (readonly [number, number])[] = [
  [-5, 1],
  [0, 1.5],
  [0, 0.5],
  [0, 1],
  [4, 1],
  [2, 1.5],
  [0, 0.5],
  [2, 1],
  [4, 1],
  [0, 1.5],
  [0, 0.5],
  [4, 1],
  [7, 1],
  [9, 3],
  [9, 1],
  [7, 1.5],
  [4, 0.5],
  [4, 1],
  [0, 1],
  [2, 1.5],
  [0, 0.5],
  [2, 1],
  [4, 1],
  [0, 1.5],
  [-3, 0.5],
  [-3, 1],
  [-5, 1],
  [0, 3],
  [9, 1],
  [7, 1.5],
  [4, 0.5],
  [4, 1],
  [0, 1],
  [2, 1.5],
  [0, 0.5],
  [2, 1],
  [9, 1],
  [7, 1.5],
  [4, 0.5],
  [4, 1],
  [7, 1],
  [9, 3],
  [9, 1],
  [7, 1.5],
  [4, 0.5],
  [4, 1],
  [0, 1],
  [2, 1.5],
  [0, 0.5],
  [2, 1],
  [4, 1],
  [0, 1.5],
  [-3, 0.5],
  [-3, 1],
  [-5, 1],
  [0, 3],
];
export const VERSE = 28;

/** when each note starts, in seconds */
export function score() {
  let t = 0;
  return TUNE.map(([pitch, beats]) => {
    const at = t;
    t += beats * BEAT;
    return { pitch, at, long: beats * BEAT };
  });
}

export type Sound = ReturnType<typeof openSound>;

export function openSound() {
  // an iPhone with its silent switch on still plays this, as it does with a video
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
  const ctx = new AudioContext();
  const out = ctx.createGain(),
    music = ctx.createGain(),
    hall = ctx.createConvolver(),
    wet = ctx.createGain();
  out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  const rate = ctx.sampleRate;
  const air = ctx.createBuffer(2, rate * 2.8, rate);
  for (const c of [0, 1]) {
    const d = air.getChannelData(c);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
  }
  hall.buffer = air;
  wet.gain.value = 0.34;
  hall.connect(wet).connect(out);
  music.gain.value = 0.9;
  music.connect(out);
  music.connect(hall);
  const hiss = ctx.createBuffer(1, rate * 2, rate);
  hiss.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));

  const side = (x: number) => {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, x)) * 0.7;
    p.connect(out);
    p.connect(hall);
    return p;
  };
  const fade = (g: GainNode, t: number, len: number, loud: number, attack = 0.004) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, loud), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  };
  const tone = (
    to: AudioNode,
    t: number,
    len: number,
    loud: number,
    from: number,
    till = from,
    type: OscillatorType = "sine",
  ) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + len * 0.6);
    fade(g, t, len, loud);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + len + 0.02);
  };
  const puff = (
    to: AudioNode,
    t: number,
    len: number,
    loud: number,
    from: number,
    till: number,
    type: BiquadFilterType = "lowpass",
    attack = 0.004,
  ) => {
    const n = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    n.buffer = hiss;
    f.type = type;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(till, t + len);
    fade(g, t, len, loud, attack);
    n.connect(f).connect(g).connect(to);
    n.start(t, Math.random());
    n.stop(t + len + 0.02);
  };
  const bell = (pitch: number, t: number, loud: number) => {
    const f = 698.46 * 2 ** (pitch / 12);
    tone(music, t, 2.4, loud, f);
    tone(music, t, 1.1, loud * 0.35, f * 2.01);
    tone(music, t, 0.25, loud * 0.18, f * 5.4);
  };
  let next = 0;
  const pass = (t0: number) => {
    score().forEach((n) => bell(n.pitch, t0 + n.at, 0.2));
    for (let bar = 0; bar < 16; bar++)
      for (let beat = 0; beat < 4; beat++) {
        const part = bar % 8,
          root = part === 6 && beat > 1 ? -5 : ([0, -5, 0, 5, 0, -5, 5, 0][part] ?? 0);
        if (bar < 15 || beat < 3)
          tone(
            music,
            t0 + (1 + bar * 4 + beat) * BEAT,
            1.7,
            0.09,
            174.61 * 2 ** ((root + ([0, 7, 12, 16][beat] ?? 0)) / 12),
            undefined,
            "triangle",
          );
      }
    const end = t0 + 64 * BEAT;
    next = window.setTimeout(() => pass(end), (end - ctx.currentTime - 0.6) * 1000);
  };
  const heard: Heard = {
    launch(x, wait) {
      const t = ctx.currentTime + wait;
      puff(side(x), t, 1, 0.05, 500, 2600, "bandpass", 0.25);
    },
    boom(x, size, kind) {
      const t = ctx.currentTime,
        to = side(x),
        loud = Math.min(1, 0.16 + size * 1.1);
      tone(to, t, 0.8, 0.5 * loud, 96, 34);
      puff(to, t, 1.1, 0.42 * loud, 1500, 120);
      if (kind === "crackle" || kind === "willow")
        for (let i = 0; i < 22; i++)
          puff(
            to,
            t + 0.7 + Math.random() * 1.3,
            0.03,
            0.14 * loud * Math.random(),
            5200,
            3600,
            "bandpass",
          );
    },
  };
  return {
    ...heard,
    /** rubber finger on foil */
    squeak() {
      const t = ctx.currentTime,
        up = 620 + Math.random() * 380;
      for (const [d, f] of [
        [0, 1],
        [0.07, 1.22],
      ] as const)
        tone(side(0), t + d, 0.11, 0.1, up * f, up * f * 1.5, "sawtooth");
    },
    /** m, i, a, o: the voice goes up and down while the mouth opens and closes */
    meow() {
      const t = ctx.currentTime,
        hz = 520 + Math.random() * 260;
      const voice = ctx.createOscillator(),
        mouth = ctx.createBiquadFilter(),
        breath = ctx.createGain();
      voice.type = "sawtooth";
      voice.frequency.setValueAtTime(hz * 0.8, t);
      voice.frequency.linearRampToValueAtTime(hz * 1.3, t + 0.14);
      voice.frequency.exponentialRampToValueAtTime(hz * 0.72, t + 0.52);
      mouth.type = "bandpass";
      mouth.Q.value = 2.4;
      mouth.frequency.setValueAtTime(650, t);
      mouth.frequency.linearRampToValueAtTime(2300, t + 0.17);
      mouth.frequency.exponentialRampToValueAtTime(620, t + 0.52);
      breath.gain.setValueAtTime(0.0001, t);
      breath.gain.linearRampToValueAtTime(0.42, t + 0.06);
      breath.gain.setValueAtTime(0.42, t + 0.24);
      breath.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
      voice.connect(mouth).connect(breath).connect(side(0));
      voice.start(t);
      voice.stop(t + 0.6);
    },
    pop() {
      const t = ctx.currentTime,
        to = side(0.3);
      puff(to, t, 0.16, 1, 9000, 400, "lowpass", 0.001);
      tone(to, t, 0.12, 0.7, 260, 60, "square");
    },
    /** a phone that wants to be answered */
    ring() {
      const t = ctx.currentTime;
      [0, 4, 7, 12, 7, 12].forEach((p, i) => bell(p, t + i * 0.11, 0.16));
    },
    sizzle: () => puff(side(0), ctx.currentTime, 0.09, 0.035, 7000, 5200, "highpass"),
    splash: () => puff(side(0), ctx.currentTime, 0.7, 0.2, 1900, 260, "bandpass", 0.02),
    // two scenes ask for it, and it plays on between them
    tune() {
      if (!next) pass(ctx.currentTime + 0.03);
    },
    mute: (on: boolean) => out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03),
    rest: (on: boolean) => void (on ? ctx.suspend() : ctx.resume()),
    close() {
      window.clearTimeout(next);
      void ctx.close();
    },
  };
}
