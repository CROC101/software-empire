/** numbers the studio can change: ultimate strength and how hits look */
export const SKILLS = {
  blast: { mult: 1.4, bossMult: 1.1 },
  strike: { mult: 3.2 },
  heal: { hpPct: 0.2, atkMult: 1.5 },
  guard: { shieldPct: 0.3, mult: 1.2 },
  rally: { mult: 1.8, turns: 2 },
  timestop: { knives: 5, mult: 0.7 },
};
export type Skills = typeof SKILLS;

export const FX = {
  sparks: 8,
  sparksBig: 16,
  radius: 30,
  radiusBig: 56,
  ring: true,
  slash: true,
  shake: true,
  embers: true,
  pixel: true,
};
export type Fx = typeof FX;
