import { useRef, useState, type CSSProperties } from 'react';
import { designType } from '@/lib/design-types';
import { PickButton } from '../designs/cards';
import { TypeArt } from '../designs/type-art';
import { useStart } from '../designs/use-start';
import { Sheet } from '../desk/sheet';
import { SteelRuler } from '../desk/tools';

/// ชื่อสั้นที่พอดีกับแผ่น (ขนาดพิมพ์อยู่ใต้ชื่ออยู่แล้ว)
const SHORT: [key: string, name: string][] = [
  ['poster', 'โปสเตอร์ A3'],
  ['story', 'สตอรี'],
  ['instagram-post', 'โพสต์ Instagram'],
  ['document-a4', 'เอกสาร A4'],
  ['presentation', 'สไลด์นำเสนอ'],
  ['social-square', 'โพสต์จัตุรัส'],
  ['certificate', 'เกียรติบัตร'],
  ['business-card', 'นามบัตร'],
];
const TYPES = SHORT.flatMap(([key, name]) => {
  const type = designType(key);

  return type ? [{ ...type, name }] : [];
});

/// ความกว้างรวม (พิกเซลของงาน) ของแผ่นที่อยู่ก่อนหน้าแผ่นที่ i
const BEFORE = TYPES.map((_, i) => TYPES.slice(0, i).reduce((sum, type) => sum + type.width, 0));

/// แผ่นเปล่าขนาดจริงตามสัดส่วนเดียวกันทั้งแถว ตั้งอยู่บนไม้บรรทัดเหล็ก
/// ชี้แผ่นไหน ไม้บรรทัดเลื่อนเอาเลขศูนย์ไปชนขอบแผ่นนั้นแล้วอ่านความกว้างให้ · จอแคบแถวเลื่อนได้ แผ่นที่ชิดซ้ายคือแผ่นที่ถูกวัด
export function BlankRow() {
  const { blank } = useStart();
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  // แผ่นที่ถูกยกโผล่พ้นขอบแถวได้ จึงดูจากโหมดของแถว ไม่ใช่ความกว้างของเนื้อหา
  const scrollable = () => list.current !== null && getComputedStyle(list.current).overflowX === 'auto';
  const point = (index: number) => {
    if (!scrollable()) setActive(index);
  };

  const onScroll = () => {
    const el = list.current;

    if (!el || !scrollable()) return;

    const start = el.scrollLeft + parseFloat(getComputedStyle(el).paddingLeft);
    const gaps = Array.from(el.children, (item) => Math.abs((item as HTMLElement).offsetLeft - start));

    setActive(gaps.indexOf(Math.min(...gaps)));
  };

  return (
    <div className="cv-row mt-10 [--row-pad:20px] md:mt-12 md:[--row-pad:56px]">
      <div className="cv-row-in">
        <ul ref={list} onScroll={onScroll} aria-label="เริ่มจากแผ่นเปล่า" className="cv-row-sheets relative">
          {TYPES.map((type, i) => (
            <li key={type.key} className="cv-lay shrink-0" style={{ '--i': i, width: `calc(var(--u) * ${type.width})` } as CSSProperties} onPointerEnter={() => point(i)} onFocus={() => point(i)}>
              <PickButton sheet={{ src: null, width: type.width, height: type.height }} onPick={() => blank(type)} className="block w-full">
                <Sheet src={null} width={type.width} height={type.height}>
                  <TypeArt type={type} untitled className="absolute inset-0 size-full" />
                  <span className="absolute inset-x-2.5 top-2.5 leading-tight text-paper-ink">
                    <span className="block truncate text-[13px] font-semibold">{type.name}</span>
                    <span className="block text-cv-micro text-paper-note tabular-nums">
                      {type.width} × {type.height}
                    </span>
                  </span>
                </Sheet>
              </PickButton>
            </li>
          ))}
        </ul>
        <SteelRuler value={TYPES[active]?.width ?? 0} style={{ '--zero': `calc(var(--u) * ${BEFORE[active] ?? 0} + ${active * 24}px)` } as CSSProperties} />
      </div>
    </div>
  );
}
