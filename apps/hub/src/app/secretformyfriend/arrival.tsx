import Image from "next/image";
import type { CSSProperties } from "react";
import rider from "./cats/wave.webp";
import { along, clock, STOPS, wall, type When } from "./time";
import { trip } from "./words";

const place = (part: number) => ({ "--part": part }) as CSSProperties;

/** How long 2027 still needs to get to Bri, and a kitten that shows how far round the planet it has come. */
export function Arrival({ now, time }: { now: number; time: When }) {
  const { left, since, part } = time,
    last = left > 0 && left <= 60;
  const digits = last ? String(left) : clock(left || since);
  return (
    <div className="arrival">
      <p>{left ? "2027 lands on your side in" : "2027 has been yours for"}</p>
      <p className={last ? "count last" : "count"} role="timer" aria-label={digits}>
        {Array.from(digits, (d, i) => (
          <span key={`${i}${d}`}>{d}</span>
        ))}
      </p>
      <div className="trip" aria-hidden="true">
        {STOPS.map(([hour, name]) => (
          <i
            key={name}
            className={!left || along(hour) < part ? "on" : undefined}
            style={place(along(hour))}
          />
        ))}
        <span style={place(part)}>
          <Image src={rider} alt="" unoptimized />
        </span>
      </div>
      <p>{trip(time)}</p>
      <p className="sides">
        <span>{wall(now, "Asia/Bangkok")}, my side</span>
        <span>{wall(now, "America/Chicago")}, your side</span>
      </p>
    </div>
  );
}
