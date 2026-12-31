"use client";

import "@fontsource/bodoni-moda/500.css";
import "@fontsource/bodoni-moda/700.css";
import "@fontsource/caveat/500.css";
import "@fontsource/fleur-de-leah/400.css";
import "./secret.css";
import { Phone, PhoneOff, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { Arrival } from "./arrival";
import { Pad } from "./pad";
import { Cat, Cats } from "./cats";
import rider from "./cats/wave.webp";
import type { Name } from "./guests";
import { at as item, CAT, HEART, type Point } from "./shape";
import { copy, count, midnight, month, shell, SHOW, write, type Scene } from "./show";
import { openSound, type Sound } from "./sound";
import { openStage, type Stage } from "./stage";
import { when } from "./time";
import { DECLINED, DRAWN, FROM, letter, news, POKED, SIGNED, WISHES } from "./words";

/** Looked at ten times a second, so that a number never changes late. */
const tenth = (tell: () => void) => {
  const id = setInterval(tell, 100);
  return () => clearInterval(id);
};
/** Things that happen later in a scene, and the way to call them off. */
const later = () => {
  const ids: number[] = [];
  return {
    at: (s: number, run: () => void) => ids.push(window.setTimeout(run, s * 1000)),
    every: (s: number, run: () => void) => {
      run();
      ids.push(window.setInterval(run, s * 1000));
    },
    stop: () => ids.forEach((id) => clearTimeout(id)),
  };
};
/** Where the Decline button jumps to, in pixels from where it belongs. */
const AWAY = [
  [0, 0],
  [46, -150],
  [4, -262],
  [92, -84],
  [0, 0],
] as const;
/** A new scene takes the focus, so that a keyboard or a screen reader starts at its first line. */
const focus = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

export function Secret() {
  const sky = useRef<HTMLCanvasElement>(null);
  const sound = useRef<Sound | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [scene, setScene] = useState<Scene>("call");
  /** how often the thing to do in this scene has been done */
  const [n, setN] = useState(0);
  const [muted, setMuted] = useState(false);
  const second = useSyncExternalStore(
    tenth,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
  const time = when(second * 1000);

  useEffect(() => {
    const canvas = sky.current;
    if (!canvas) return;
    let gone = false,
      mine: Stage | undefined;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const heard = {
      launch: (x: number, wait: number) => sound.current?.launch(x, wait),
      boom: (...b: Parameters<Sound["boom"]>) => sound.current?.boom(...b),
    };
    const fonts = ["700 90px 'Bodoni Moda'", "400 90px 'Fleur De Leah'", "500 76px Caveat"].map(
      (f) => document.fonts.load(f),
    );
    Promise.all([openStage(canvas, heard, calm), Promise.allSettled(fonts)]).then(
      ([opened]) => {
        if (gone) {
          opened.close();
          return;
        }
        mine = opened;
        opened.play();
        setStage(opened);
      },
      () => {}, // without WebGL2 there is no sky, but every word and button still works
    );
    return () => {
      gone = true;
      mine?.close();
    };
  }, []);

  useEffect(() => {
    if (!stage) return;
    const timers = later();
    SHOW[scene](stage, sound.current, timers);
    return timers.stop;
  }, [scene, stage]);

  // The sky counts down and celebrates in every scene after the call. Whoever opens the page later gets no replay.
  const live = scene === "call" ? null : stage,
    eve = second > 0 && time.left > 0,
    waited = useRef(false);
  useEffect(() => {
    if (live) count(live, time.left);
  }, [live, time.left]);
  useEffect(() => {
    if (eve || !waited.current) {
      waited.current = eve;
      return;
    }
    waited.current = false;
    if (!live) return;
    const timers = later();
    midnight(live, sound.current, timers);
    return timers.stop;
  }, [eve, live]);

  useEffect(() => {
    const turn = () => {
      if (document.hidden) stage?.pause();
      else stage?.play();
      sound.current?.rest(document.hidden);
    };
    document.addEventListener("visibilitychange", turn);
    return () => document.removeEventListener("visibilitychange", turn);
  }, [stage]);

  useEffect(
    () => () => {
      sound.current?.close();
    },
    [],
  );

  const go = (next: Scene) => {
    sound.current ??= openSound();
    setScene(next);
    setN(0);
  };

  useEffect(() => {
    if (scene !== "lantern" || !n) return;
    const id = setTimeout(() => {
      setScene("end");
      setN(0);
    }, 5600);
    return () => clearTimeout(id);
  }, [scene, n]);

  const poke = (at?: Point) => {
    if (n === 2) {
      go("new");
      return;
    }
    stage?.poke(3, at);
    sound.current?.squeak();
    setN(n + 1);
  };
  const wish = (at?: Point) => {
    if (n === 12) return;
    if (stage) month(stage, n, at);
    setN(n + 1);
  };
  /** it meows and a firework goes up. The boxer does what it came for. */
  const pet = (who: Name) => {
    (sound.current ??= openSound()).meow();
    if (who === "boxer" && scene === "old") poke();
    else if (stage) {
      const { aspect, horizon } = stage.room();
      stage.fire(
        shell({ x: (Math.random() - 0.5) * 1.5 * aspect, y: horizon + 0.7, size: 0.28, rise: 0.7 }),
      );
    }
  };
  const touch = (e: PointerEvent) => {
    if (!stage || scene === "call") return;
    const at = stage.where(e.clientX, e.clientY),
      hit = stage.touch(at);
    if (hit === 3 && scene === "old") poke(at);
    else if (hit >= 0) {
      stage.poke(hit, at);
      sound.current?.squeak();
    } else if (scene === "wishes") wish(at);
    else
      stage.fire(
        shell({ x: at[0], y: Math.max(at[1], stage.room().horizon + 0.2), size: 0.28, rise: 0.7 }),
      );
  };

  const paragraphs = letter(time),
    [dx, dy] = item(AWAY, n);
  const written = paragraphs.join(" ").split(" ").length / 10;
  const [head, wished] = n
    ? item(WISHES, n - 1)
    : ["Twelve wishes, one for each month.", "Tap the sky."];
  const words = {
    call: () => (
      <>
        <p>Incoming call</p>
        <h1 className="year">2027</h1>
        <p>{FROM}</p>
        <p className="line" aria-live="polite">
          {DECLINED[n - 1]}
        </p>
        <div className="phone">
          <button
            className={n < 4 ? "no" : "yes"}
            style={{ transform: `translate(${dx}px, ${dy}px)` }}
            onPointerEnter={(e) => e.pointerType === "mouse" && n < 4 && setN(n + 1)}
            onClick={() => (n < 4 ? setN(n + 1) : go("old"))}
          >
            <span>{n < 4 ? <PhoneOff aria-hidden="true" /> : <Phone aria-hidden="true" />}</span>
            {n < 4 ? "Decline" : "Answer"}
          </button>
          <button className="yes" onClick={() => go("old")}>
            <span>
              <Phone aria-hidden="true" />
            </span>
            Answer
          </button>
        </div>
      </>
    ),
    old: () => (
      <>
        <h1>Hi Bri. It&apos;s me, the new year.</h1>
        <p aria-live="polite">{POKED[n]}</p>
        <button className="main" onClick={() => poke()}>
          Pop the 6
        </button>
      </>
    ),
    new: () => (
      <>
        <h1>
          Happy New Year, <b>Bri</b>
        </h1>
        <p>{news(time)}</p>
        <Arrival now={second * 1000} time={time} />
        <button className="main" onClick={() => go("draw")}>
          Keep going
        </button>
      </>
    ),
    draw: () => (
      <>
        <h1>Draw anything. The sky copies it.</h1>
        <p aria-live="polite">{DRAWN[Math.min(n, 3)]}</p>
        <div className="row">
          <button
            className="soft"
            onClick={() => {
              if (stage)
                copy(
                  stage,
                  (n % 2 ? CAT : HEART).map((line) =>
                    line.map(([x, y]): Point => (n % 2 ? [x, y] : [x / 16, y / 16])),
                  ),
                );
              setN(n + 1);
            }}
          >
            {n % 2 ? "Draw me a cat" : "Draw me a heart"}
          </button>
          <button className="main" onClick={() => go("wishes")}>
            Next
          </button>
        </div>
      </>
    ),
    wishes: () => (
      <>
        <div className="wish" key={n} aria-live="polite">
          <h1>{head}</h1>
          <p>{wished}</p>
        </div>
        <div className="row">
          {n < 12 && (
            <button className="soft" onClick={() => go("letter")}>
              Skip to the letter
            </button>
          )}
          <button className="main" onClick={() => (n < 12 ? wish() : go("letter"))}>
            {n === 12 ? "Open the letter" : n ? "Next wish" : "First wish"}
          </button>
        </div>
      </>
    ),
    letter: () => (
      <div className={n ? "paper all" : "paper"} onClick={() => setN(1)}>
        <h1>Dear Bri,</h1>
        {paragraphs.map((text, k) => (
          <p key={k}>
            {text.split(" ").map((w, i) => (
              <span
                key={i}
                style={{
                  animationDelay: `${((paragraphs.slice(0, k).join(" ").split(" ").length + i) * 0.1).toFixed(1)}s`,
                }}
              >
                {w}{" "}
              </span>
            ))}
          </p>
        ))}
        <p>
          <span style={{ animationDelay: `${written}s` }}>
            Happy New Year, Bri. <i lang="th">สวัสดีปีใหม่</i> (sa-wat-dee pee mai).
          </span>
        </p>
        <p className="signed">
          <span style={{ animationDelay: `${written + 1.2}s` }}>{SIGNED}</span>
        </p>
        <Cat
          who="tongue"
          tall={[0, 38]}
          say={["I only licked the envelope."]}
          late={written + 2}
          n={0}
          pet={pet}
        />
        <button
          className="main"
          onClick={(e) => {
            e.stopPropagation();
            go("lantern");
          }}
        >
          One last thing
        </button>
      </div>
    ),
    lantern: () =>
      n ? (
        <h1>There it goes.</h1>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            stage?.letGo();
            sound.current?.launch(0, 1.4);
            setN(1);
          }}
        >
          <h1>Make a wish. Write it on the lantern.</h1>
          <label htmlFor="her-wish">It stays between you and the sky. I can&apos;t read it.</label>
          <input
            id="her-wish"
            maxLength={60}
            autoComplete="off"
            onChange={(e) => stage && write(stage, e.target.value)}
          />
          <button className="main">Let it go</button>
        </form>
      ),
    end: () => (
      <>
        <h1>
          {time.left > 60
            ? "See you in the future"
            : time.left
              ? "See you in a minute"
              : "We're both in the future now"}
          , <b>Bri</b>
        </h1>
        <Arrival now={second * 1000} time={time} />
        <button className="main" onClick={() => go("old")}>
          Play it again
        </button>
      </>
    ),
  }[scene];

  return (
    <main
      id="secret"
      lang="en"
      data-scene={scene}
      data-hush={time.left && time.left < 12 ? "" : undefined}
      data-party={!time.left && time.since < 45 ? "" : undefined}
    >
      <canvas ref={sky} className="sky" aria-hidden="true" onPointerDown={touch} />
      {scene === "draw" && stage && (
        <Pad stage={stage} sound={sound} sent={() => setN((k) => k + 1)} />
      )}
      {!stage && (scene === "old" || scene === "new") && (
        <p className="year still">{scene === "old" ? 2026 : 2027}</p>
      )}
      {scene !== "call" && scene !== "letter" && scene !== "end" && (
        <Croc splash={() => sound.current?.splash()} />
      )}
      <section key={scene} ref={focus} tabIndex={-1}>
        {words()}
        <Cats scene={scene} n={n} pet={pet} />
      </section>
      {scene !== "call" && (
        <button
          className="mute"
          aria-label={muted ? "Turn the sound on" : "Turn the sound off"}
          onClick={() => {
            sound.current?.mute(!muted);
            setMuted(!muted);
          }}
        >
          {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </button>
      )}
    </main>
  );
}

/** Somebody came to the party by water. */
function Croc({ splash }: { splash: () => void }) {
  const [under, setUnder] = useState(false);
  const body =
    "M4 78 L10 70 L16 72 L22 63 L29 67 L36 57 L44 62 L52 52 L60 58 L68 47 L76 53 L86 45 C92 33 108 28 118 36 C124 41 126 49 132 54 C146 60 164 61 180 59 C186 52 198 51 204 58 C210 64 213 71 214 78 Z";
  return (
    <button
      className={under ? "croc under" : "croc"}
      aria-label="A crocodile in a party hat, giving a kitten a ride"
      onClick={() => {
        setUnder(true);
        splash();
      }}
      onAnimationEnd={() => setUnder(false)}
    >
      <svg viewBox="0 0 220 120" aria-hidden="true">
        <linearGradient id="skin" x2="0" y2="1">
          <stop stopColor="#a32c61" />
          <stop offset=".5" stopColor="#4d1130" />
          <stop offset="1" stopColor="#1c0714" />
        </linearGradient>
        <g className="up">
          <path d="M84 40 L98 2 L117 33 Z" fill="var(--pink)" />
          <path d="M90 25 L109 19 M87 34 L114 27" stroke="var(--white)" strokeWidth="3" />
          <circle cx="98" cy="3" r="5" fill="var(--amber)" />
          <image href={rider.src} x="140" y="-14" width="42" height="76" />
          <path d={body} fill="url(#skin)" stroke="var(--rim)" strokeWidth="2" />
          <path
            d="M138 69 l4 8 4-8 M152 71 l4 7 4-7 M167 71 l4 7 4-7 M182 71 l4 7 4-7 M196 70 l3 7 4-7"
            fill="var(--white)"
          />
          <path
            d="M126 64 C146 72 178 73 212 70"
            fill="none"
            stroke="var(--rim)"
            strokeWidth="1.6"
          />
          <ellipse cx="111" cy="46" rx="8" ry="7" fill="var(--amber)" />
          <path d="M111 41 V51" stroke="#1c0714" strokeWidth="2.4" />
        </g>
        <path
          className="down"
          d={body}
          transform="matrix(1 0 0 -.42 0 112)"
          fill="#1c0714"
          opacity=".5"
        />
      </svg>
    </button>
  );
}
