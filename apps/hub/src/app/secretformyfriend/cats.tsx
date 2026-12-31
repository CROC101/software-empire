"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useState, type CSSProperties } from "react";

import beg from "./cats/beg.webp";
import boxer from "./cats/boxer.webp";
import grump from "./cats/grump.webp";
import jacket from "./cats/jacket.webp";
import laugh from "./cats/laugh.webp";
import look from "./cats/look.webp";
import peek from "./cats/peek.webp";
import shades from "./cats/shades.webp";
import shock from "./cats/shock.webp";
import stand from "./cats/stand.webp";
import tongue from "./cats/tongue.webp";
import tux from "./cats/tux.webp";
import walk from "./cats/walk.webp";
import wall from "./cats/wall.webp";
import wave from "./cats/wave.webp";
import { GUESTS, LOOKS, type Guest, type Name, type Spot } from "./guests";
import type { Scene } from "./show";

const PICTURES: Record<Name, StaticImageData> = {
  beg,
  boxer,
  grump,
  jacket,
  laugh,
  look,
  peek,
  shades,
  shock,
  stand,
  tongue,
  tux,
  walk,
  wall,
  wave,
};

const place = (key: string, [x, size, up = 0]: Spot) => ({
  [`--${key}x`]: `${x}%`,
  [`--${key}h`]: `${size}vmin`,
  [`--${key}y`]: `${up}vmin`,
});

type Pet = (who: Name) => void;

/** Everybody else who came to the party. */
export function Cats({ scene, n, pet }: { scene: Scene; n: number; pet: Pet }) {
  // a cat's picture is here before the cat is: this scene's and the next one's
  useEffect(() => {
    const scenes = Object.keys(GUESTS) as Scene[],
      next = scenes[scenes.indexOf(scene) + 1];
    for (const { who } of [...GUESTS[scene], ...(next ? GUESTS[next] : [])]) {
      const picture = new window.Image();
      picture.src = PICTURES[who].src;
    }
  }, [scene]);

  return (
    <div className="cats">
      {GUESTS[scene].map((cat, i) => {
        const { from = 0, till = n } = cat;
        return n >= from && n <= till && <Cat key={i} {...cat} n={n - from} pet={pet} />;
      })}
    </div>
  );
}

export function Cat({
  who,
  wide,
  tall,
  say = [""],
  edge,
  does,
  late = 0.3,
  n,
  pet,
}: Guest & { n: number; pet: Pet }) {
  const [up, setUp] = useState(false);
  const line = say[Math.min(n, say.length - 1)] || (up && "meow!");
  const spots = {
    ...(wide && place("w", wide)),
    ...(tall && place("t", tall)),
    "--late": `${late}s`,
  };
  const side = (wide ?? tall ?? [0])[0] > 50 || edge === "right" ? "says before" : "says";
  return (
    <button
      type="button"
      className={["cat", edge, does, !wide && "tall", !tall && "wide", up && "up"]
        .filter(Boolean)
        .join(" ")}
      style={spots as CSSProperties}
      onClick={() => {
        setUp(true);
        pet(who);
      }}
      onAnimationEnd={(e) => {
        if (e.animationName === "boing") setUp(false);
      }}
    >
      <span className="fur">
        <Image src={PICTURES[who]} alt={LOOKS[who]} unoptimized draggable={false} />
      </span>
      {line && (
        <span key={line} className={side}>
          {line}
        </span>
      )}
    </button>
  );
}
