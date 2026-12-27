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
  // from and to in seconds of the film; the last one belongs to the eyes
  const WORDS = [
    [0, 2.9, "โลกตอนนี้", "กลางวันและกลางคืนตรงกับเวลาจริง"],
    [3.5, 5, "อ่าวไทย", "ไฟสีเขียวกลางทะเลคือเรือไดหมึก"],
    [5.9, 7.5, "เชียงใหม่", "กรอบมืดตรงกลางคือคูเมือง"],
    [8.8, 10.2, "คืนยี่เป็ง", "โคมลอยขึ้นจากริมแม่น้ำปิง"],
    [99, 99, "บ้านของผม", "ไฟดวงนี้ก็ยังเปิดอยู่"],
  ];
  if (en)
    [
      ["Earth right now", "Day and night are where they really are"],
      ["Gulf of Thailand", "The green lights at sea are squid boats"],
      ["Chiang Mai", "The dark square is the old city moat"],
      ["Yi Peng night", "Lanterns rise along the Ping river"],
      ["My house", "This light is still on, too"],
    ].forEach((words, i) => WORDS[i].splice(2, 2, ...words));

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

  let playing = false;
  const play = () => {
    if (playing || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    playing = true;
    const began = performance.now();

    const night = root.dataset.house === "night";
    const lit = picture(root.dataset.house);
    const off = night && picture("off");
    const lids = make("img", { src: `/house/${root.dataset.house}-lids.webp` });
    // autoplay starts it only when it can play through to the end
    const video = make("video", {
      muted: true,
      autoplay: true,
      playsInline: true,
      preload: "auto",
      src: `/intro/world-${root.dataset.sun}.mp4`,
    });
    const words = WORDS.map(([, , title, line]) =>
      make("p", {}, title, make("small", { textContent: line })),
    );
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
    const on = (target, types, run) => {
      for (const type of types)
        target.addEventListener(type, run, { signal: stop.signal, passive: true });
    };
    const say = (i) => {
      words.forEach((p, n) => p.toggleAttribute("data-on", n === i));
    };

    const end = () => {
      stop.abort();
      timers.forEach(clearTimeout);
      root.classList.remove("em-intro", "em-intro-go", "em-intro-lamps");
      film.remove();
      // ends the download too
      video.removeAttribute("src");
      video.load();
      playing = false;
    };

    // the film is over, skipped, or never came: open the eyes
    let woken = 0;
    const wake = async () => {
      if (woken) return;
      woken = performance.now();
      video.pause();
      const wait = new Promise((done) => timers.push(setTimeout(done, 2500, true)));
      const late = await Promise.race([
        Promise.all([lit.decode(), lids.decode()]).catch(() => true),
        wait,
      ]);
      if (stop.signal.aborted) return;
      if (late === true) {
        end();
        return;
      }
      if (off && off.complete && off.naturalWidth) root.classList.add("em-intro-lamps");
      root.classList.add("em-intro-go");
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
          if (move.animationName?.startsWith("house-")) move.updatePlaybackRate(8);
    };

    const timers = [
      setTimeout(() => {
        if (!("playing" in film.dataset)) void wake();
      }, 1800),
      setTimeout(end, 20000),
    ];
    on(video, ["playing"], () => {
      film.dataset.playing = "";
    });
    let judged = false;
    on(video, ["timeupdate"], () => {
      if (woken) return;
      const now = video.currentTime;
      say(WORDS.findIndex(([from, to]) => now >= from && now < to));
      // a computer that loses every second frame goes straight to the house
      if (judged || now < 1.5) return;
      judged = true;
      const { droppedVideoFrames, totalVideoFrames } = video.getVideoPlaybackQuality();
      if (droppedVideoFrames > totalVideoFrames / 2) void wake();
    });
    on(video, ["ended", "error"], wake);
    on(window, ["click", "wheel", "touchmove", "keydown"], next);
    on(window, ["animationend"], (e) => {
      if (e.animationName === "house-words") end();
    });
    on(window, ["scroll"], () => {
      if (scrollY > innerHeight / 2) end();
    });

    root.classList.add("em-intro");
    const mount = () => {
      if (document.body) document.body.append(film);
      else requestAnimationFrame(mount);
    };
    mount();
  };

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
