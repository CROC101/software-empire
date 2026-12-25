import { ViewTransition, type ReactNode } from "react";
import { Cast, type Caster } from "./cast";
import { Owl, OWL_OUTLINE } from "./owl";
import type { useStage } from "./scene";

/** The height of the bar on top: page positions are counted from above it. */
export const barOf = (w: number) => (w < 1024 ? 56 : 64);

/** What stands on the table behind a quiet page: the owl, and anything else with its shadow. */
export function QuietTable({
  stage,
  owl,
  asleep,
  things = [],
  children,
}: {
  stage: ReturnType<typeof useStage>;
  /** where its feet are, and how tall it is; px from the top left of the page */
  owl: { x: number; y: number; h: number };
  asleep?: boolean;
  things?: Caster[];
  children?: ReactNode;
}) {
  const { w } = stage;
  return (
    <>
      <Cast
        stage={stage}
        things={[
          {
            x: owl.x,
            y: owl.y - owl.h * 0.025,
            size: owl.h,
            length: owl.h * 0.45,
            half: OWL_OUTLINE,
            foot: [owl.h * 0.2, owl.h * 0.03],
            fade: 0.3,
          },
          ...things,
        ]}
      />
      <div className="absolute left-1/2 w-0" style={{ top: -barOf(w) }}>
        <div className="absolute overflow-x-clip" style={{ left: -w / 2, width: w }}>
          <ViewTransition name="tt-owl" share="tt-owl">
            <Owl
              asleep={asleep}
              className="absolute"
              style={{ left: owl.x - (owl.h * 172) / 268 / 2, top: owl.y - owl.h, height: owl.h }}
            />
          </ViewTransition>
          {children}
        </div>
      </div>
    </>
  );
}
