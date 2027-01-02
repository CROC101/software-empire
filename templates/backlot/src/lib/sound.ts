export const RATE = 22050
const SECONDS = 6
const NAMES = { 'Boom Mic': ['คลื่น', 'ฝน'], Foley: ['ฝีเท้า', 'ระฆังลม'] } as Record<string, string[]>

/** Which sound a take gives: the one named in the prompt, or one by seed. */
export function soundName(model: string, prompt: string, seed: number) {
  const names = NAMES[model] ?? NAMES['Boom Mic']
  return names.find((n) => prompt.includes(n)) ?? names[seed % names.length]
}

/** Six seconds of sound worked out from numbers: no recording and no download. */
export function synth(name: string, seed: number) {
  const out = new Float32Array(RATE * SECONDS)
  let s = seed || 1
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32) * 2 - 1
  let low = 0
  if (name === 'คลื่น' || name === 'ฝน') {
    const rain = name === 'ฝน'
    let drop = 0
    for (let i = 0; i < out.length; i++) {
      const n = rnd()
      low += (n - low) * (rain ? 0.35 : 0.06)
      if (rain && rnd() > 0.9988) drop = 1
      drop *= 0.985
      const swell = 0.35 + 0.65 * Math.sin((Math.PI * i) / (RATE * 3)) ** 2
      out[i] = rain ? (n - low) * 0.16 + drop * n * 0.5 : low * swell * 1.9
    }
  } else {
    const steps = name === 'ฝีเท้า'
    for (let at = 0.2; at < SECONDS - 0.4; at += steps ? 0.56 : 0.34 + Math.abs(rnd()) * 0.5) {
      const from = Math.floor(at * RATE)
      const tone = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12][Math.floor(((rnd() + 1) / 2) * 5.99)] / 12)
      for (let i = 0; from + i < out.length && i < RATE * (steps ? 0.16 : 1.8); i++) {
        const t = i / RATE
        low += (rnd() - low) * 0.12
        out[from + i] += steps
          ? (Math.sin(2 * Math.PI * (95 - 260 * t) * t) * 0.6 + low) * Math.exp(-34 * t)
          : (Math.sin(2 * Math.PI * tone * t) + 0.4 * Math.sin(2 * Math.PI * tone * 2.76 * t) * Math.exp(-5 * t)) * 0.2 * Math.exp(-2.6 * t)
      }
    }
  }
  const fade = RATE * 0.05
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i] * Math.min(1, i / fade, (out.length - i) / fade)))
  return out
}

/** 16-bit mono WAV */
export function wav(data: Float32Array) {
  const v = new DataView(new ArrayBuffer(44 + data.length * 2))
  const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); v.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  text(36, 'data'); v.setUint32(40, data.length * 2, true)
  data.forEach((s, i) => v.setInt16(44 + i * 2, s * 32767, true))
  return v.buffer as ArrayBuffer
}

/** Loudest value in each of `bars` equal parts, for the drawn wave */
export function peaks(data: Float32Array, bars: number) {
  const size = Math.floor(data.length / bars)
  return Array.from({ length: bars }, (_, b) => {
    let top = 0
    for (let i = b * size; i < (b + 1) * size; i++) top = Math.max(top, Math.abs(data[i]))
    return top
  })
}
