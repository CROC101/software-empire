// Runs in <head> on every page, before the first paint.
(() => {
  const root = document.documentElement;

  // The crocodile house has one picture for each sky: html[data-house] = night | dawn | day | dusk.
  const mood = () => {
    const { sun } = root.dataset;
    root.dataset.house =
      sun === "dawn" || sun === "dusk" ? sun : root.classList.contains("dark") ? "night" : "day";
  };
  mood();
  new MutationObserver(mood).observe(root, {
    attributes: true,
    attributeFilter: ["class", "data-sun"],
  });

  // The opening film: the world as a video, then the house opens its eyes (that part is house.css).
  // It lies over the finished page and never holds it up. Whatever goes wrong, the page is there.
  const en = /(?:^|;\s*)em-lang=en(?:;|$)/.test(document.cookie);
  // the four stations, from and to in seconds of the film
  const TIMES = [
    [0.2, 1.9],
    [2.3, 4],
    [4.75, 6.5],
    [7.1, 99],
  ];
  // Title and line in Thai, then in English. Each film gets only what can be seen in it: squid boats
  // in the dark, city lamps until sunrise.
  const EARTH = [
    "โลกตอนนี้",
    "กลางวันและกลางคืนตรงกับเวลาจริง",
    "Earth right now",
    "Day and night are where they really are",
  ];
  const BOATS = [
    "อ่าวไทย",
    "ไฟสีเขียวกลางทะเลคือเรือไดหมึก",
    "Gulf of Thailand",
    "The green lights at sea are squid boats",
  ];
  const MOAT = [
    "เชียงใหม่",
    "กรอบสี่เหลี่ยมตรงกลางคือคูเมือง",
    "Chiang Mai",
    "The square in the middle is the old city moat",
  ];
  const WORDS = {
    night: [
      EARTH,
      BOATS,
      MOAT,
      [
        "คืนยี่เป็ง",
        "โคมลอยขึ้นจากริมแม่น้ำปิง",
        "Yi Peng night",
        "Lanterns rise along the Ping river",
      ],
    ],
    dawn: [
      EARTH,
      [
        "อ่าวไทย",
        "ฟ้าเริ่มสว่าง ไฟเมืองยังไม่ดับ",
        "Gulf of Thailand",
        "First light, and the city lamps are still on",
      ],
      MOAT,
      [
        "เช้ามืดริมแม่น้ำปิง",
        "โคมลอยขึ้นรับแสงแรกของวัน",
        "Early morning by the Ping",
        "Lanterns rise to meet the first light",
      ],
    ],
    day: [
      EARTH,
      [
        "อ่าวไทย",
        "ตอนบนของอ่าวเป็นรูปตัว ก",
        "Gulf of Thailand",
        "The top of it is shaped like the Thai letter ก",
      ],
      MOAT,
      [
        "แม่น้ำปิงตอนกลางวัน",
        "โคมกระดาษลอยอยู่เหนือเมือง",
        "The river Ping by day",
        "Paper lanterns drift over the city",
      ],
    ],
    dusk: [
      EARTH,
      BOATS,
      MOAT,
      [
        "ค่ำวันยี่เป็ง",
        "โคมลอยขึ้นจากริมแม่น้ำปิง",
        "Yi Peng evening",
        "Lanterns rise along the Ping river",
      ],
    ],
  };
  // and the eyes: the house has its own hour, it is night there in the dark theme
  const LAMP = ["บ้านของผม", "ไฟดวงนี้ก็ยังเปิดอยู่", "My house", "This light is still on, too"];
  const AWAKE = ["บ้านของผม", "ตื่นแล้ว แวะเข้ามาได้เลย", "My house", "It is awake. Come in."];

  const make = (tag, props, ...inside) => {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...inside);
    return el;
  };
  // the same file that house.css picks, so it is fetched once
  const picture = (name) =>
    make("img", {
      fetchPriority: "high",
      src: `/house/${name}${matchMedia("(min-width: 900px)").matches ? "" : "-1200"}.webp`,
    });
  const ready = (img) => img && img.complete && img.naturalWidth > 0;

  // The files of one film, the best first (scripts/house/film-encode.py makes them): -hd is HEVC, for a chip
  // that plays exactly that. The plain one is H.264, small enough for a slow line and a weak computer.
  const films = async (name) => {
    const tall = name.endsWith("-tall");
    const file = `/intro/world-${name}`;
    // not `downlink`: until Chrome has measured the line it says 1.5 to 2.7 Mbit/s, also for a fast one
    const { effectiveType = "4g" } = navigator.connection ?? {};
    // the plain file has all that a small screen can show
    const small = innerWidth * devicePixelRatio <= (tall ? 800 : 1600);
    if (small || effectiveType !== "4g") return [`${file}.mp4`];
    const hd = navigator.mediaCapabilities?.decodingInfo({
      type: "file",
      video: {
        contentType: `video/mp4; codecs="hvc1.2.4.L${tall ? 150 : 123}.90"`,
        width: tall ? 1080 : 1920,
        height: tall ? 2340 : 1080,
        bitrate: 4e6,
        framerate: 60,
      },
    });
    const able = await Promise.race([
      hd?.catch(() => undefined),
      new Promise((done) => setTimeout(done, 150)),
    ]);
    return able?.supported && able.smooth && able.powerEfficient
      ? [`${file}-hd.mp4`, `${file}.mp4`]
      : [`${file}.mp4`];
  };

  let playing = false;
  const play = () => {
    if (playing || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    playing = true;
    const began = performance.now();

    const { sun, house } = root.dataset;
    const name = matchMedia("(max-aspect-ratio: 1/1)").matches ? `${sun}-tall` : sun;
    const lit = picture(house);
    const off = house === "night" && picture("off");
    const lids = make("img", { src: `/house/${house}-lids.webp` });
    // the eyes from near by; they come while the film plays, and the opening does without them
    let near;
    // autoplay starts it only when it can play through to the end, and loads it on mobile data as well
    const video = make("video", {
      muted: true,
      autoplay: true,
      playsInline: true,
      preload: "auto",
    });
    const words = [...WORDS[sun], house === "day" ? AWAKE : LAMP].map((all) => {
      const [title, line] = all.slice(en ? 2 : 0);
      return make("p", {}, title, make("small", { textContent: line }));
    });
    // a tag of its own: React skips it when it takes over <body>
    const film = make(
      "house-film",
      { lang: en ? "en" : "th" },
      make("div", {}, video),
      ...words,
      make("button", { type: "button", textContent: en ? "Skip" : "ข้าม" }),
    );
    film.setAttribute("role", "region");
    film.setAttribute("aria-label", en ? "Opening film" : "ภาพเปิดเรื่อง");

    const stop = new AbortController();
    const get = new AbortController();
    const on = (target, types, run) => {
      for (const type of types)
        target.addEventListener(type, run, { signal: stop.signal, passive: true });
    };
    const say = (i) => {
      words.forEach((p, n) => p.toggleAttribute("data-on", n === i));
    };

    const drop = () => {
      get.abort();
      URL.revokeObjectURL(video.src);
      video.removeAttribute("src");
      video.load();
    };
    const end = () => {
      stop.abort();
      timers.forEach(clearTimeout);
      root.classList.remove("em-intro", "em-intro-go", "em-intro-lamps");
      root.style.removeProperty("--house-near");
      film.remove();
      drop();
      playing = false;
    };

    // the film is over, skipped, or never came: open the eyes
    let woken = 0;
    const wake = async () => {
      if (woken) return;
      woken = performance.now();
      // it must not start under the eyes, nor keep the line from their pictures
      if (!there) drop();
      const wait = new Promise((done) => timers.push(setTimeout(done, 2500, true)));
      const extras = [off, near].filter(ready);
      const late = await Promise.race([
        Promise.all([lit, lids, ...extras].map((img) => img.decode())).catch(() => true),
        wait,
      ]);
      if (stop.signal.aborted) return;
      if (late === true) {
        end();
        return;
      }
      if (extras.includes(off)) root.classList.add("em-intro-lamps");
      // at night it shows the dark house
      if (extras.includes(near) && (!off || extras.includes(off)))
        root.style.setProperty("--house-near", `url("${near.src}")`);
      root.classList.add("em-intro-go");
      // while the lids are down a second tap must not open a link that nobody can see yet
      film.style.pointerEvents = "auto";
      timers.push(setTimeout(() => film.style.removeProperty("pointer-events"), 2300));
      say(4);
    };
    // once more: the rest of it goes eight times as fast, which ends in the same picture
    const next = (e) => {
      // the click on "play it again" passes here as well
      if (e.timeStamp < began || e.repeat) return;
      if (e.type === "keydown" && !/^(Escape|Enter| |Tab|Arrow|Page|Home|End)/.test(e.key)) return;
      if (!woken) void wake();
      else if (performance.now() - woken > 700)
        for (const move of document.getAnimations())
          // not the ones that follow the scroll: they never end, and stay at that speed
          if (move.timeline === document.timeline && move.animationName?.startsWith("house-"))
            move.updatePlaybackRate(8);
    };

    // the film has come
    let there = false;
    const timers = [
      setTimeout(() => {
        if (!there) void wake();
      }, 1800),
      setTimeout(end, 20000),
    ];

    // The live server knows no byte ranges, and Safari (on an iPhone every browser is Safari) plays no
    // film without them: it gets the whole file first.
    // shortcut: a slow line runs into the 1.8 s above; ManagedMediaSource could start on the first bytes
    let files;
    const load = async () => {
      files ??= await films(name);
      if (woken || stop.signal.aborted) return;
      // one that breaks off in the middle does not start again
      const file = !there && files.shift();
      if (!file) {
        void wake();
        return;
      }
      if (!("GestureEvent" in window)) {
        video.src = file;
        video.playbackRate = 0;
        // a slow line has brought less than two seconds of it by now: the lighter one still comes in time
        timers.push(
          setTimeout(() => {
            const { buffered } = video;
            if (there || (buffered.length && buffered.end(0) > 2)) return;
            if (files.length) void load();
          }, 900),
        );
        return;
      }
      try {
        const whole = await (await fetch(file, { signal: get.signal })).blob();
        if (!woken) video.src = URL.createObjectURL(whole);
      } catch {
        void load();
      }
    };
    on(video, ["error"], load);

    // Underneath, the page and the closed eyes draw themselves for the first time, and that can hold up everything
    // on the screen for half a second. The film shows its dark first picture until the screen keeps time, then it
    // moves off.
    on(video, ["playing"], () => {
      if (there) return;
      there = true;
      if (ready(off)) root.classList.add("em-intro-lamps");
      const late = performance.now() + 700;
      let last = 0;
      let calm = 0;
      const look = (now) => {
        if (woken || stop.signal.aborted) return;
        if (now - last > 34) calm = now;
        last = now;
        if (now - calm < 100 && now < late) {
          requestAnimationFrame(look);
          return;
        }
        video.playbackRate = 1;
        film.dataset.playing = "";
        near = make("img", {
          fetchPriority: "low",
          src: `/house/${off ? "off" : house}-eyes.webp`,
        });
      };
      requestAnimationFrame(look);
    });
    // a line that runs dry: no frozen picture for longer than this
    on(video, ["waiting"], () => {
      timers.push(
        setTimeout(() => {
          if (there && video.readyState < 3) void wake();
        }, 1000),
      );
    });
    let judged = false;
    on(video, ["timeupdate"], () => {
      if (woken) return;
      const now = video.currentTime;
      say(TIMES.findIndex(([from, to]) => now >= from && now < to));
      // it moves on while it fades, so that the last picture never stands still
      if (video.duration - now < 0.5) void wake();
      // fewer than 20 of the 60 pictures a second: straight to the house (a 30 Hz screen shows 30)
      if (judged || now < 1.5) return;
      judged = true;
      const { droppedVideoFrames, totalVideoFrames } = video.getVideoPlaybackQuality();
      if (droppedVideoFrames > (totalVideoFrames * 2) / 3) void wake();
    });
    on(video, ["ended"], wake);
    // faded out: it needs no more decoding under the opening eyes
    on(video.parentNode, ["transitionend"], () => {
      video.pause();
    });
    // touchend: an iPhone sends no click for a tap beside a button
    on(window, ["click", "touchend", "wheel", "touchmove", "keydown"], next);
    on(window, ["animationend"], (e) => {
      if (e.animationName === "house-words") end();
    });
    on(window, ["scroll"], () => {
      // the camera is in the hall long before half a screen
      if (scrollY > 8) end();
    });

    root.classList.add("em-intro");
    void load();
    const mount = () => {
      if (document.body) document.body.append(film);
      else requestAnimationFrame(mount);
    };
    mount();
  };

  // /crocbyte was opened before in this tab: its splash does not cover the page again (elias.tsx)
  try {
    if (sessionStorage.getItem("em-elias-seen")) root.dataset.eliasSeen = "";
  } catch {
    // storage blocked: the entrance plays
  }

  // replay-intro.tsx
  addEventListener("house-intro", () => {
    scrollTo({ top: 0, behavior: "instant" });
    play();
  });
  if (location.pathname !== "/") return;
  picture(root.dataset.house);
  try {
    const asked = location.search.includes("intro");
    if (
      asked ||
      (!localStorage.getItem("house-intro") && !location.hash && !navigator.connection?.saveData)
    ) {
      localStorage.setItem("house-intro", "1");
      // the guide and the building tour ask for this one before they start by themselves
      localStorage.setItem("em-intro-seen", "1");
      if (document.hidden) addEventListener("visibilitychange", play, { once: true });
      else play();
    }
  } catch {
    // storage blocked: skip the film rather than risk showing it on every page
  }
})();
