import { LogIn } from 'lucide-react';
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { DESIGN_TYPES } from '@/lib/design-types';
import { cx } from '../base/primitives';
import { Sheet } from '../desk/sheet';
import { Knife, LogoMark, MatPrint, SteelRuler } from '../desk/tools';

/// แผ่นที่วางไว้บนโต๊ะ: เลขเทมเพลต ขนาดจริง จุดกึ่งกลาง (% ของที่ว่าง) และมุมเอียง · แผ่นแรกตั้งอยู่บนไม้บรรทัด
const LOOSE = [
  { n: 1, width: 1920, height: 1080, x: 33, y: 100, turn: 0, z: 7 },
  { n: 9, width: 1123, height: 1587, x: 55, y: 31, turn: -5, z: 4 },
  { n: 10, width: 1080, height: 1920, x: 84, y: 38, turn: 6, z: 3 },
  { n: 3, width: 1123, height: 794, x: 21, y: 23, turn: 9, z: 2 },
  { n: 12, width: 1050, height: 600, x: 78, y: 84, turn: -8, z: 6 },
  { n: 17, width: 1410, height: 2250, x: 104, y: 70, turn: 3, z: 1 },
  { n: 14, width: 1080, height: 1080, x: 22, y: 59, turn: -4, z: 5 },
];

const preview = (n: number) => `/library/templates/6f1c2a10-0d1e-4c6a-9a11-${String(n).padStart(12, '0')}.webp`;

/// หน้าก่อนเข้าสู่ระบบ: โต๊ะจริงที่มีงานวางอยู่ จับแผ่นไหนลาก ไม้บรรทัดก็เลื่อนตามไปวัดให้
export function SignIn({ href, returning }: { href: string; returning: boolean }) {
  const mat = useRef<HTMLElement>(null);
  const grip = useRef({ x: 0, y: 0, last: 0 });
  const top = useRef(LOOSE.length);
  const [measured, setMeasured] = useState(0);
  const [held, setHeld] = useState(false);

  /// เอาเลขศูนย์ของไม้บรรทัดไปชนขอบซ้ายของแผ่นที่วัดอยู่
  const align = useCallback(() => {
    const sheet = mat.current?.querySelector<HTMLElement>('[data-measured="true"]');

    if (!mat.current || !sheet) return;

    const table = sheet.parentElement?.offsetLeft ?? 0;
    const left = table + sheet.offsetLeft - sheet.offsetWidth / 2 + Number(sheet.dataset.x ?? 0);

    mat.current.style.setProperty('--zero', `${left.toFixed(1)}px`);
  }, []);

  useLayoutEffect(() => {
    align();

    const observer = new ResizeObserver(align);

    if (mat.current) observer.observe(mat.current);

    return () => observer.disconnect();
  }, [align, measured]);

  const grab = (event: PointerEvent<HTMLElement>, index: number) => {
    if (event.button !== 0) return;

    const el = event.currentTarget;

    el.setPointerCapture(event.pointerId);
    grip.current = { x: event.clientX - Number(el.dataset.x ?? 0), y: event.clientY - Number(el.dataset.y ?? 0), last: event.clientX };
    top.current += 1;
    el.style.zIndex = String(top.current);
    setMeasured(index);
    setHeld(true);
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const el = event.currentTarget;

    if (!el.hasPointerCapture(event.pointerId)) return;

    const x = event.clientX - grip.current.x;
    const y = event.clientY - grip.current.y;

    el.dataset.x = String(x);
    el.dataset.y = String(y);
    el.style.translate = `calc(-50% + ${x}px) calc(-50% + ${y}px)`;
    // กระดาษเอนตามทางที่ลาก ยิ่งเร็วยิ่งเอน
    el.style.setProperty('--turn', `${Math.max(-6, Math.min(6, (event.clientX - grip.current.last) * 0.4)).toFixed(1)}deg`);
    grip.current.last = event.clientX;
    align();
  };

  const drop = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--turn', '0deg');
    setHeld(false);
  };

  return (
    <main ref={mat} className="cv-mat cv-mat-framed cv-welcome flex min-h-dvh flex-col overflow-clip">
      <MatPrint />
      <div className="relative z-20 px-5 pt-11 pointer-events-none md:px-14 lg:flex lg:w-[48%] lg:flex-1 lg:pr-0 lg:flex-col lg:pt-14 lg:pb-32">
        <p className="flex items-center gap-2.5 font-medium">
          <LogoMark className="size-7" />
          Empire Canvas
        </p>
        <div className="pt-9 lg:my-auto lg:pt-0">
          <h1 className="text-[min(8.2vw,2.75rem)] leading-[1.25] font-semibold whitespace-nowrap lg:text-[min(3.75vw,4.5rem)]">
            <span className="block">สไลด์ โปสเตอร์ เกียรติบัตร</span>
            <span className="block">ทำบนโต๊ะตัวเดียว</span>
          </h1>
          <p className="mt-4 max-w-md text-pretty text-mat-note md:mt-6 md:text-lg md:leading-relaxed">
            <span className="block">{returning ? 'งานชิ้นนี้ต้องเข้าสู่ระบบก่อนเปิด' : `มีแผ่นเปล่า ${DESIGN_TYPES.length} ขนาด กับเทมเพลตที่แก้ได้ทุกชิ้น`}</span>
            <span className="block">{returning ? 'เข้าแล้วจะพากลับมาที่งานเดิม' : 'เข้าสู่ระบบแล้วหยิบแผ่นแรกได้เลย'}</span>
          </p>
          <a href={href} className="pointer-events-auto mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-paper px-5 font-medium text-paper-ink transition-colors hover:bg-(--em-ink-200) active:translate-y-px md:mt-9">
            <LogIn aria-hidden className="size-4.5" strokeWidth={1.5} />
            เข้าสู่ระบบด้วย crocwork
          </a>
          <p className="mt-3 text-mat-note">
            ยังไม่มีบัญชี?{' '}
            <a
              // the same hub page, opened on its sign-up side
              href={`${href}${href.includes('?') ? '&' : '?'}mode=signup`}
              className="pointer-events-auto inline-block py-1 underline underline-offset-4"
            >
              สมัครสมาชิก
            </a>
          </p>
        </div>
      </div>
      <Knife className="absolute bottom-[15%] left-[25%] hidden w-75 rotate-[17deg] lg:block" />
      <div aria-hidden className="relative min-h-90 flex-1 lg:absolute lg:inset-y-0 lg:right-0 lg:bottom-12.5 lg:left-[44%]">
        {LOOSE.map((sheet, i) => (
          <div
            key={sheet.n}
            data-measured={i === measured}
            className={cx('cv-loose', i === 0 && 'cv-loose-first')}
            style={{ left: `${sheet.x}%`, top: `${sheet.y}%`, width: `calc(var(--u) * ${sheet.width})`, zIndex: sheet.z, '--turn': `${sheet.turn}deg`, '--i': i } as CSSProperties}
            onPointerDown={(event) => grab(event, i)}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={drop}
          >
            <span className="cv-pick block" data-held={held && i === measured}>
              <Sheet src={preview(sheet.n)} width={sheet.width} height={sheet.height} eager />
            </span>
          </div>
        ))}
      </div>
      <SteelRuler value={LOOSE[measured]?.width ?? 0} className="shrink-0 lg:mt-auto" />
    </main>
  );
}
