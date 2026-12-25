import type { ReactNode } from 'react';

/// ของแต่ละหมวดในแผงองค์ประกอบ วาดเป็นของจริงขาวดำวางบนแผง แสงมาจากขวาบน เงาตกซ้ายล่าง
///
/// ช่องวาด 72 × 52 หน่วยเท่าขนาดจริงบนจอ เส้นจึงคมที่ขอบพิกเซล

export type TileKind =
  | 'shapes' | 'graphics' | 'photos' | 'sources' | 'imported' | 'videos' | 'audio' | 'stickers' | 'tables' | 'charts' | 'frames' | 'grids' | 'lines' | 'icons' | 'sticky';

/// กระดาษขาวขอบบาง ใช้เหมือนกันทั้งธีมสว่างและมืด
const paper = { className: 'fill-paper stroke-line-strong', strokeWidth: 0.75 };

/// ภาพถ่ายบนกระดาษ: ท้องฟ้า ดวงอาทิตย์ ภูเขา
function Print({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const [ix, iy, iw, ih] = [x + 3, y + 3, w - 6, h - 6];
  const at = (px: number, py: number) => `${(ix + iw * px).toFixed(1)} ${(iy + ih * py).toFixed(1)}`;

  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={1} {...paper} />
      <rect x={ix} y={iy} width={iw} height={ih} className="fill-paper-note" opacity={0.45} />
      <circle cx={ix + iw * 0.76} cy={iy + ih * 0.26} r={ih * 0.12} className="fill-paper" />
      <path d={`M${at(0, 1)}L${at(0, 0.82)}L${at(0.3, 0.36)}L${at(0.52, 0.72)}L${at(0.68, 0.54)}L${at(1, 0.9)}L${at(1, 1)}Z`} className="fill-paper-ink" />
    </>
  );
}

const WAVE = [6, 14, 24, 12, 32, 20, 38, 16, 28, 10, 18, 8];

const TILES: Record<TileKind, ReactNode> = {
  shapes: (
    <>
      <rect x={8} y={20} width={24} height={24} className="fill-muted" />
      <circle cx={43} cy={18} r={13} className="fill-ink" />
      <path d="M36 46L50 22L64 46Z" {...paper} />
    </>
  ),
  graphics: (
    <>
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <ellipse key={turn} cx={36} cy={14.5} rx={7} ry={11} transform={`rotate(${turn} 36 26)`} className="fill-ink" />
      ))}
      <circle cx={36} cy={26} r={5.5} className="fill-surface" />
    </>
  ),
  photos: (
    <g transform="rotate(-5 36 26)">
      <Print x={12} y={6} w={48} h={39} />
    </g>
  ),
  sources: (
    <>
      <Print x={9} y={7} w={42} h={33} />
      <circle cx={48} cy={29} r={10} className="fill-surface/60 stroke-ink" strokeWidth={2.5} />
      <path d="M55.5 36.5L64 45" className="stroke-ink" strokeWidth={4.5} strokeLinecap="round" />
    </>
  ),
  imported: (
    <>
      <g transform="rotate(7 38 15)">
        <Print x={22} y={2} w={31} h={27} />
      </g>
      <path d="M9 28H22L26 34H46L50 28H63V44a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2Z" className="fill-ink" />
    </>
  ),
  videos: (
    <>
      <rect x={8} y={8} width={56} height={36} rx={1.5} className="fill-ink" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={`M${11 + i * 7.7} 11h4v3h-4zM${11 + i * 7.7} 38h4v3h-4z`} className="fill-surface" />
      ))}
      <path d="M31 19L43 26L31 33Z" className="fill-surface" />
    </>
  ),
  audio: (
    <>
      {WAVE.map((h, i) => (
        <rect key={i} x={7.5 + i * 5} y={26 - h / 2} width={2.5} height={h} rx={1.25} className={i < 7 ? 'fill-ink' : 'fill-muted'} />
      ))}
    </>
  ),
  stickers: (
    <>
      <circle cx={36} cy={26} r={21} {...paper} />
      <circle cx={36} cy={26} r={17.5} className="fill-paper-ink" />
      <circle cx={30} cy={22} r={2.2} className="fill-paper" />
      <circle cx={42} cy={22} r={2.2} className="fill-paper" />
      <path d="M27.5 30Q36 39 44.5 30" fill="none" className="stroke-paper" strokeWidth={2.4} strokeLinecap="round" />
      {/* มุมที่ลอกขึ้นมา */}
      <path d="M58 30L40 48H58Z" className="fill-surface" />
      <path d="M56.6 31.4L41.4 46.6Q42.4 37.4 46 35.6Q49 34 56.6 31.4Z" {...paper} />
    </>
  ),
  tables: (
    <>
      <rect x={9} y={8} width={54} height={36} rx={1} {...paper} />
      <path d="M9 9a1 1 0 0 1 1-1H62a1 1 0 0 1 1 1V17H9Z" className="fill-paper-ink" />
      <path d="M9 26H63M9 35H63M27 17V44M45 17V44" className="stroke-paper-note" strokeWidth={0.75} opacity={0.6} />
      <path d="M13 12.5H22M31 12.5H40M49 12.5H57" className="stroke-paper" strokeWidth={1.75} />
      <path d="M13 21.5H21M13 30.5H23M13 39.5H19M31 21.5H36M31 30.5H38M31 39.5H35M49 21.5H55M49 30.5H53M49 39.5H56" className="stroke-paper-note" strokeWidth={1.75} />
    </>
  ),
  charts: (
    <>
      <rect x={13} y={30} width={9} height={14} className="fill-muted" />
      <rect x={25} y={21} width={9} height={23} className="fill-muted" />
      <rect x={37} y={26} width={9} height={18} className="fill-muted" />
      <rect x={49} y={9} width={9} height={35} className="fill-ink" />
      <path d="M8 44.5H64" className="stroke-ink" strokeWidth={1.5} />
    </>
  ),
  frames: (
    <>
      {Array.from({ length: 10 }, (_, i) => (i * Math.PI) / 5).map((a) => (
        <circle key={a} cx={36 + Math.sin(a) * 16} cy={26 - Math.cos(a) * 16} r={6.6} className="fill-ink" />
      ))}
      <circle cx={36} cy={26} r={14.5} {...paper} />
      <circle cx={42} cy={20} r={2.6} className="fill-paper-note" />
      <path d="M22.6 31.4L30 21L36.5 30L41 25.4L48.8 32.6A14.4 14.4 0 0 1 22.6 31.4Z" className="fill-paper-ink" />
    </>
  ),
  grids: (
    <>
      <rect x={10} y={7} width={27} height={38} className="fill-ink" />
      <rect x={40} y={7} width={22} height={16} className="fill-muted" />
      <Print x={40} y={26} w={22} h={19} />
    </>
  ),
  lines: (
    <>
      <path d="M46 6L64 16" className="stroke-muted" strokeWidth={1} />
      <circle cx={46} cy={6} r={2.5} className="fill-muted" />
      <path d="M11 41C22 4 40 52 64 16" fill="none" className="stroke-ink" strokeWidth={2.5} />
      <rect x={8} y={38} width={6} height={6} className="fill-surface stroke-ink" strokeWidth={1.5} />
      <rect x={61} y={13} width={6} height={6} className="fill-surface stroke-ink" strokeWidth={1.5} />
    </>
  ),
  icons: (
    <>
      <path d="M17 15L20.2 22.3L28 23L22.1 28.2L23.9 36L17 31.8L10.1 36L11.9 28.2L6 23L13.8 22.3Z" className="fill-ink" />
      <path d="M39 37C24 28 28.5 15.5 39 21.5C49.5 15.5 54 28 39 37Z" className="fill-muted" />
      <path d="M61 12L51.5 28H57.5L55 40L66 23.5H59.5Z" className="fill-ink" />
    </>
  ),
  sticky: (
    <g transform="rotate(-5 36 26)">
      <path d="M16 6H57V35L46 46H16Z" {...paper} />
      <path d="M57 35H46V46Z" className="fill-paper-note" opacity={0.7} />
      <path d="M22 15.5H49M22 23H51M22 30.5H39" className="stroke-paper-ink" strokeWidth={2} />
    </g>
  ),
};

export function CategoryTile({ kind }: { kind: TileKind }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 72 52"
      className="h-13 w-18 overflow-visible drop-shadow-[-1px_2px_1.5px_rgb(0_0_0/0.22)] transition-transform duration-(--cv-duration-base) ease-(--cv-ease-standard) group-hover:-translate-y-1 group-active:translate-y-0"
    >
      {TILES[kind]}
    </svg>
  );
}
