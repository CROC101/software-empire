// shortcut: loose types for the vendored pixelfx JS, only what PixelHit uses
export type Frame = { w: number; h: number };
export type Fx = { update(dt: number): void; draw(f: Frame): void; done(): boolean };
export function createFrame(w: number, h: number): Frame;
export function clearFrame(f: Frame): void;
export function createFx(mod: unknown, o?: Record<string, unknown>): Fx;
export function composite(f: Frame, out: Uint8ClampedArray, bg?: null): Uint8ClampedArray;
