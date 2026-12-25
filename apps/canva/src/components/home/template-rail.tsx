import { useRef, type UIEvent } from 'react';
import type { TemplateSummary } from '@/lib/types';
import { TemplateCard } from '../designs/cards';
import { Carousel } from '../designs/carousel';
import { useStart } from '../designs/use-start';

/// เทมเพลตหนีบอยู่บนราวเหล็ก ขนาดเทียบกันตามจริง · เลื่อนราวแล้วแผ่นที่แขวนอยู่แกว่งตาม
export function TemplateRail({ templates }: { templates: TemplateSummary[] }) {
  const { template: start } = useStart();
  const last = useRef(0);
  const rest = useRef(0);

  const sway = (event: UIEvent<HTMLUListElement>) => {
    const list = event.currentTarget;
    const speed = list.scrollLeft - last.current;

    last.current = list.scrollLeft;
    list.style.setProperty('--sway', `${Math.max(-4, Math.min(4, speed * -0.1)).toFixed(2)}deg`);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => list.style.removeProperty('--sway'), 90);
  };

  return (
    <div className="relative [--arrow:8.5rem]">
      <span aria-hidden className="cv-rail-bar cv-steel" />
      <Carousel label="เทมเพลต" className="cv-rail" onScroll={sway}>
        {templates.map((template) => (
          <TemplateCard key={template.id} template={template} onUse={() => start(template)} />
        ))}
      </Carousel>
    </div>
  );
}
