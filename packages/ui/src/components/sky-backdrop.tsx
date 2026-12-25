"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { currentPlace } from "@empire/core/place";
import { moonPath, moonPhase, skyNow } from "@empire/core/sky";

const MINUTE = 60_000;

/**
 * The real sky behind the page: gradient, sun or moon at their true place for the visitor's
 * position, stars at night. It sits under the content (z-index -1), so any opaque wrapper hides
 * it. `rich` (the hub) adds clouds; `season` tints the air.
 */
export function SkyBackdrop({
  season,
  dark,
  rich,
}: {
  season: string;
  dark: boolean;
  rich: boolean;
}) {
  const [at, setAt] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAt(Date.now()), MINUTE);
    return () => clearInterval(id);
  }, []);
  const { lat, lon } = currentPlace();
  const sky = skyNow(at, lat, lon);
  // a theme chosen by hand wins: no black sky under dark text, no pale one under light text
  const phase =
    dark && sky.phase === "day" ? "night" : !dark && sky.phase === "night" ? "day" : sky.phase;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.phase = phase;
    root.dataset.season = season;
    return () => {
      delete root.dataset.phase;
      delete root.dataset.season;
    };
  }, [phase, season]);

  const orb = {
    "--sx": `${(6 + sky.across * 88).toFixed(1)}%`,
    "--sy": `${(58 - sky.lift * 50).toFixed(1)}%`,
  } as CSSProperties;
  return (
    <div
      aria-hidden
      className="em-sky"
      data-phase={phase}
      data-season={season}
      data-rich={rich || undefined}
    >
      {dark && (
        <>
          <i className="em-sky-stars" />
          <i className="em-sky-stars" data-near />
        </>
      )}
      {sky.up && !dark && <i className="em-sky-sun" style={orb} />}
      {!sky.up && dark && (
        <svg className="em-sky-moon" viewBox="-12 -12 24 24" style={orb}>
          <circle r="10" className="em-sky-moon-dark" />
          {/* south of the equator the same moon is seen upside down */}
          <path d={moonPath(moonPhase(at))} transform={lat < 0 ? "rotate(180)" : undefined} />
        </svg>
      )}
      {rich && (
        <>
          <i
            className="em-sky-cloud"
            style={{ "--cy": "14%", "--ct": "140s", "--cs": 1 } as CSSProperties}
          />
          <i
            className="em-sky-cloud"
            style={
              {
                "--cy": "30%",
                "--ct": "190s",
                "--cs": 0.6,
                animationDelay: "-70s",
              } as CSSProperties
            }
          />
          <i
            className="em-sky-cloud"
            style={
              {
                "--cy": "46%",
                "--ct": "230s",
                "--cs": 1.4,
                animationDelay: "-150s",
              } as CSSProperties
            }
          />
        </>
      )}
    </div>
  );
}
