import { useEffect, useRef, useState } from 'react';
import { subscribeTheme } from '@empire/core/theme';
import { cx } from '@/components/base/primitives';
import { measure, RULER_UNITS, rulerStep } from '@/lib/editor/ruler';
import { currentPage, selectionBox, useEditor } from '@/lib/editor/store';
import { useEditorUi } from '@/lib/editor/ui-store';

/// ไม้บรรทัดสองอัน เส้นไกด์ ขอบหน้ากระดาษ ระยะตัดตก และตารางกริด
///
/// กดบนไม้บรรทัดแล้วลากเข้ามาในหน้า = เส้นไกด์ขนานกับไม้บรรทัดอันนั้น · ลากกลับไปวางบนไม้บรรทัด = เก็บเส้นคืน
/// เส้นไกด์เป็นของหน้าจอเท่านั้น ไม่บันทึกลงงานและไม่ออกในไฟล์ที่ดาวน์โหลด

type Axis = 'x' | 'y';

/// ระยะตัดตก 3 มม.
const BLEED_PX = 3 * RULER_UNITS.mm;

export function Rulers({ on }: { on: boolean }) {
  const margins = useEditorUi((s) => s.margins);
  const bleed = useEditorUi((s) => s.bleed);
  const grid = useEditorUi((s) => s.gridSnap);
  const guides = useEditorUi((s) => s.guideLines);
  const unit = useEditorUi((s) => s.rulerUnit);
  const zoom = useEditor((s) => s.zoom);
  const pan = useEditor((s) => s.pan);
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const layer = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const left = useRef<HTMLCanvasElement>(null);
  const [held, setHeld] = useState<number | null>(null);

  // วาดขีดตามมุมมอง ตำแหน่งเมาส์ และขอบเขตของชิ้นงานที่เลือก
  useEffect(() => {
    if (!on) return;

    const bench = layer.current!.parentElement!;
    let cursor: { x: number; y: number } | null = null;
    let frame = 0;
    const draw = () => {
      frame = 0;
      paint(top.current!, 'x', cursor?.x);
      paint(left.current!, 'y', cursor?.y);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const onMove = (event: PointerEvent) => {
      const box = layer.current!.getBoundingClientRect();

      cursor = event.pointerType === 'touch' ? null : { x: event.clientX - box.left, y: event.clientY - box.top };
      ask();
    };
    const onLeave = () => {
      cursor = null;
      ask();
    };
    const resize = new ResizeObserver(draw);
    const stops = [useEditor.subscribe(ask), useEditorUi.subscribe(ask), subscribeTheme(ask)];

    resize.observe(top.current!);
    resize.observe(left.current!);
    bench.addEventListener('pointermove', onMove);
    bench.addEventListener('pointerleave', onLeave);
    void document.fonts?.ready.then(() => top.current && ask());

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      stops.forEach((stop) => stop());
      bench.removeEventListener('pointermove', onMove);
      bench.removeEventListener('pointerleave', onLeave);
    };
  }, [on]);

  const sizeOf = (axis: Axis) => (axis === 'x' ? width : height);

  /// จับเส้นไว้จนปล่อยมือ ใกล้ขอบหรือกลางหน้าจะเข้าที่เอง
  const drag = (axis: Axis, index: number, event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;

    const el: HTMLElement = event.currentTarget;
    const stop = new AbortController();
    const place = (e: PointerEvent) => {
      const box = layer.current!.getBoundingClientRect();

      return axis === 'x' ? e.clientX - box.left : e.clientY - box.top;
    };
    const end = () => {
      stop.abort();
      setHeld(null);
    };

    event.preventDefault();
    event.stopPropagation();
    el.setPointerCapture(event.pointerId);
    setHeld(index);
    el.addEventListener(
      'pointermove',
      (e) => {
        const view = useEditor.getState();
        const at = (place(e) - view.pan[axis]) / view.zoom;
        const stopAt = [0, sizeOf(axis) / 2, sizeOf(axis)].find((edge) => Math.abs(edge - at) * view.zoom < 5);

        useEditorUi.getState().moveGuide(index, stopAt ?? Math.round(at));
      },
      { signal: stop.signal },
    );
    el.addEventListener(
      'pointerup',
      (e) => {
        end();
        if (place(e) < 0) useEditorUi.getState().moveGuide(index, null);
      },
      { signal: stop.signal },
    );
    el.addEventListener('pointercancel', end, { signal: stop.signal });
  };

  /// เส้นใหม่ คืนลำดับของเส้น
  const lay = (axis: Axis, at: number) => {
    useEditorUi.getState().addGuide({ axis, at });

    return useEditorUi.getState().guideLines.length - 1;
  };

  const pull = (axis: Axis, event: React.PointerEvent<HTMLElement>) => {
    const box = layer.current!.getBoundingClientRect();
    const at = axis === 'x' ? event.clientX - box.left - pan.x : event.clientY - box.top - pan.y;

    if (event.button === 0) drag(axis, lay(axis, Math.round(at / zoom)), event);
  };

  /// กดด้วยคีย์บอร์ด: วางเส้นไว้กลางหน้า แล้วเลื่อนต่อด้วยลูกศร
  const layByKey = (axis: Axis, event: React.MouseEvent) => {
    if (event.detail !== 0) return;

    const index = lay(axis, sizeOf(axis) / 2);

    requestAnimationFrame(() => layer.current?.querySelector<HTMLElement>(`[data-guide="${index}"]`)?.focus());
  };

  const onGuideKey = (event: React.KeyboardEvent, axis: Axis, index: number, at: number) => {
    const by = ({ ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as Record<string, number>)[event.key];

    if (by) useEditorUi.getState().moveGuide(index, at + by * (event.shiftKey ? 10 : 1));
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      useEditorUi.getState().moveGuide(index, null);
      (axis === 'y' ? top : left).current?.parentElement?.focus();
    } else return;

    // ไม่ให้คีย์เดียวกันไปขยับหรือลบชิ้นงานที่เลือกอยู่
    event.preventDefault();
    event.stopPropagation();
  };

  const margin = Math.round(Math.min(width, height) * 0.05);
  const box = (inset: number) => ({
    left: pan.x + inset * zoom,
    top: pan.y + inset * zoom,
    width: (width - inset * 2) * zoom,
    height: (height - inset * 2) * zoom,
  });

  return (
    <>
      {on && (
        <>
          <button
            type="button"
            aria-label={`หน่วยบนไม้บรรทัด ${unit === 'px' ? 'พิกเซล' : 'มิลลิเมตร'}`}
            title={unit === 'px' ? 'เปลี่ยนเป็นมิลลิเมตร' : 'เปลี่ยนเป็นพิกเซล'}
            onClick={() => useEditorUi.getState().set({ rulerUnit: unit === 'px' ? 'mm' : 'px' })}
            className="z-10 border-r border-b border-line bg-surface text-cv-micro leading-none text-muted hover:text-ink"
            style={{ gridArea: '1 / 1' }}
          >
            {unit === 'px' ? 'px' : 'มม'}
          </button>
          <button
            type="button"
            aria-label="ไม้บรรทัดบน ลากลงมาเพื่อวางเส้นไกด์แนวนอน"
            onPointerDown={(event) => pull('y', event)}
            onClick={(event) => layByKey('y', event)}
            className="cv-ruler cursor-row-resize border-b"
            style={{ gridArea: '1 / 2' }}
          >
            <canvas ref={top} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="ไม้บรรทัดซ้าย ลากไปทางขวาเพื่อวางเส้นไกด์แนวตั้ง"
            onPointerDown={(event) => pull('x', event)}
            onClick={(event) => layByKey('x', event)}
            className="cv-ruler cursor-col-resize border-r"
            style={{ gridArea: '2 / 1' }}
          >
            <canvas ref={left} aria-hidden />
          </button>
        </>
      )}
      <div ref={layer} className="pointer-events-none relative z-10 overflow-hidden" style={{ gridArea: '2 / 2' }}>
        {grid && (
          <div
            aria-hidden
            className="absolute text-accent opacity-25"
            style={{
              ...box(0),
              backgroundImage: 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
              backgroundSize: `${grid * zoom}px ${grid * zoom}px`,
            }}
          />
        )}
        {margins && <div aria-hidden className="absolute border border-dashed border-accent" style={box(margin)} />}
        {bleed && <div aria-hidden className="absolute border border-dashed border-danger" style={box(-BLEED_PX)} />}
        {on &&
          guides.map((g, index) => (
            <div
              key={index}
              data-guide={index}
              role="separator"
              tabIndex={0}
              aria-orientation={g.axis === 'x' ? 'vertical' : 'horizontal'}
              aria-label={g.axis === 'x' ? 'เส้นไกด์แนวตั้ง ใช้ลูกศรเลื่อน กด Delete เพื่อเก็บคืน' : 'เส้นไกด์แนวนอน ใช้ลูกศรเลื่อน กด Delete เพื่อเก็บคืน'}
              aria-valuemin={0}
              aria-valuemax={sizeOf(g.axis)}
              aria-valuenow={g.at}
              data-held={held === index || undefined}
              onPointerDown={(event) => drag(g.axis, index, event)}
              onKeyDown={(event) => onGuideKey(event, g.axis, index, g.at)}
              className={cx('cv-guide', g.axis === 'x' ? 'cv-guide-x' : 'cv-guide-y')}
              style={{ transform: g.axis === 'x' ? `translateX(${Math.round(pan.x + g.at * zoom)}px)` : `translateY(${Math.round(pan.y + g.at * zoom)}px)` }}
            >
              <span className="cv-guide-tag">{measure(g.at, unit)}</span>
            </div>
          ))}
      </div>
    </>
  );
}

/// วาดไม้บรรทัดหนึ่งอัน: u ไปตามความยาว v จากขอบนอกเข้าหางาน อันซ้ายคืออันบนที่สลับแกน
function paint(canvas: HTMLCanvasElement, axis: Axis, cursor?: number) {
  const ctx = canvas.getContext('2d');

  if (!ctx) return;

  const across = axis === 'x';
  const dpr = window.devicePixelRatio || 1;
  const length = across ? canvas.clientWidth : canvas.clientHeight;
  const depth = across ? canvas.clientHeight : canvas.clientWidth;
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(`--cv-color-${name}`);
  const state = useEditor.getState();
  const unit = RULER_UNITS[useEditorUi.getState().rulerUnit];
  const start = state.pan[axis];
  const scale = state.zoom * unit;
  const step = rulerStep(scale);
  const selected = selectionBox(currentPage(state), state.selection);
  const crisp = (u: number) => Math.round(u * dpr) / dpr;
  const bar = (u: number, v: number, w: number, h: number, name: string) => {
    ctx.fillStyle = color(name);
    ctx.fillRect(crisp(u), v, w, h);
  };

  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  if (across) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  else ctx.setTransform(0, dpr, dpr, 0, 0, 0);

  // ส่วนที่อยู่นอกหน้ากระดาษเข้มกว่า ส่วนที่ชิ้นงานกินที่เป็นสีเน้น
  bar(0, 0, length, depth, 'surface-muted');
  bar(start, 0, (across ? state.width : state.height) * state.zoom, depth, 'surface');
  if (selected) bar(start + selected[axis] * state.zoom, 0, (across ? selected.width : selected.height) * state.zoom, depth, 'accent-soft');

  const first = Math.floor(-start / scale / step);
  const labels: [number, string][] = [];

  for (let i = first * 10; ; i++) {
    const u = start + (i * step * scale) / 10;

    if (u > length) break;

    const major = i % 10 === 0;
    const tall = major ? depth : i % 5 === 0 ? 8 : 5;

    bar(u, depth - tall, 1, tall, major ? 'border-strong' : 'text-muted');
    if (major) labels.push([u, String((i / 10) * step)]);
  }

  if (selected) {
    bar(start + selected[axis] * state.zoom, 0, 1, depth, 'accent');
    bar(start + (selected[axis] + (across ? selected.width : selected.height)) * state.zoom, 0, 1, depth, 'accent');
  }
  if (cursor !== undefined) bar(cursor, 0, 1, depth, 'text');

  ctx.font = css.font;
  ctx.fillStyle = color('text-muted');
  for (const [u, label] of labels) {
    if (across) ctx.setTransform(dpr, 0, 0, dpr, (u + 4) * dpr, 12 * dpr);
    else ctx.setTransform(0, -dpr, dpr, 0, 12 * dpr, (u - 4) * dpr);
    ctx.fillText(label, 0, 0);
  }
}
