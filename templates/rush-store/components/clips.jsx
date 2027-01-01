"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronUp,
  ChevronDown,
  X,
  Pause,
  Play,
  Share2,
  Plus,
  Radio,
  ShoppingBag,
} from "lucide-react";
import { base, clips, get, money } from "../lib/catalog.mjs";
import { Quick, Like } from "./shopping";
import { useStore } from "./store";
export function Feed({ start, live }) {
  const [idx, setIdx] = useState(start),
    [chosen, pick] = useState(null),
    [paused, pause] = useState(false);
  const c = clips[idx],
    main = get(c.ids[0]);
  const video = useRef(),
    touch = useRef(),
    lock = useRef(0),
    progress = useRef();
  const router = useRouter(),
    { toast, cart } = useStore();
  const count = cart.reduce((total, l) => total + l.qty, 0);
  function move(n) {
    const newIndex = (idx + n + clips.length) % clips.length;
    if (!live)
      window.history.replaceState(null, "", "/clips/" + (newIndex + 1) + "/");
    pause(false);
    setIdx(newIndex);
  }
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) pause(true);
  }, []);
  useEffect(() => {
    const v = video.current;
    if (chosen || paused) v.pause();
    else
      v.play().catch((e) => {
        if (e.name !== "AbortError") pause(true);
      });
  }, [chosen, paused, idx]);
  useEffect(() => {
    const handler = (e) => {
      if (chosen) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        move(e.key === "ArrowDown" ? 1 : -1);
      }
      if (e.key === "Escape") router.push("/");
    };
    addEventListener("keydown", handler);
    return () => removeEventListener("keydown", handler);
  });
  async function share() {
    try {
      await navigator.clipboard.writeText(
        location.origin + base + "/clips/" + c.id + "/",
      );
      toast("คัดลอกลิงก์ลุคนี้แล้ว");
    } catch {
      toast("คัดลอกลิงก์จากแถบที่อยู่ได้เลย");
    }
  }
  return (
    <div
      className="feed"
      onWheel={(e) => {
        if (!chosen && Math.abs(e.deltaY) > 18 && Date.now() > lock.current) {
          lock.current = Date.now() + 650;
          move(Math.sign(e.deltaY));
        }
      }}
    >
      <Link href="/" className="icon closefeed" aria-label="ปิดคลิป">
        <X />
      </Link>
      <div
        className="film"
        onTouchStart={(e) => (touch.current = e.touches[0].clientY)}
        onTouchEnd={(e) => {
          const dy = touch.current - e.changedTouches[0].clientY;
          if (Math.abs(dy) > 48) move(Math.sign(dy));
        }}
      >
        <video
          key={idx}
          ref={video}
          muted
          playsInline
          poster={c.img}
          src={base + "/media/look" + c.id + ".mp4"}
          onEnded={() => move(1)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration && progress.current)
              progress.current.style.transform =
                "scaleX(" + v.currentTime / v.duration + ")";
          }}
          aria-label={c.title}
        />
        <span className="progress" ref={progress} key={c.title} />
        <button
          aria-label={paused ? "เล่นคลิป" : "หยุดคลิป"}
          className="hit"
          onClick={() => pause(!paused)}
        >
          {paused && <Play size={48} fill="white" />}
        </button>
        <div className="feedtitle">
          {live ? (
            <>
              <Radio size={18} /> RUSH Live · สาธิต
            </>
          ) : (
            "Shop the Look"
          )}{" "}
          <span>
            {idx + 1} / {clips.length}
          </span>
        </div>
        <div className="social">
          <Like id={main.id} />
          <button className="icon" onClick={share} aria-label="แชร์คลิป">
            <Share2 />
          </button>
          <button
            className="icon"
            aria-label={paused ? "เล่น" : "พัก"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <Link
            className="icon"
            href="/cart"
            aria-label={"เปิดตะกร้า " + count + " ชิ้น"}
          >
            <ShoppingBag />
            {count > 0 && <i>{count}</i>}
          </Link>
        </div>
        <div className="caption">
          <h1>{c.title}</h1>
          <div>
            {c.ids.map((id) => (
              <button key={id} onClick={() => pick(get(id))}>
                <img width="48" src={get(id).image} alt={get(id).thai} />
                {money(get(id).price)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="step">
        <button
          className="icon"
          aria-label="คลิปก่อนหน้า"
          onClick={() => move(-1)}
        >
          <ChevronUp />
        </button>
        <button className="icon" aria-label="คลิปถัดไป" onClick={() => move(1)}>
          <ChevronDown />
        </button>
      </div>
      <div className="rack">
        <h2>ช้อปลุคนี้</h2>
        {c.ids.map((id) => {
          const p = get(id);
          return (
            <div className="row" key={id}>
              <img src={p.image} width="64" alt="" />
              <Link href={p.href}>
                {p.name}
                <br />
                {money(p.price)}
              </Link>
              <button
                aria-label={"เลือก " + p.name}
                className="icon"
                onClick={() => pick(p)}
              >
                <Plus />
              </button>
            </div>
          );
        })}
        <p>เลื่อนขึ้นหรือลงเพื่อดูลุคอื่น</p>
      </div>
      {chosen && <Quick p={chosen} close={() => pick(null)} />}
    </div>
  );
}
