import { Fragment } from "react";

/**
 * Thai is written without spaces between words, and a browser that does not know a word may break
 * a line in the middle of it. This only lets a line end at a real space.
 */
export function Phrases({ children }: { children: string }) {
  return children.split(" ").map((phrase, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="inline-block">{phrase}</span>
    </Fragment>
  ));
}
