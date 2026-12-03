"use client";

import { useEffect, useState } from "react";
import { skyFacts } from "@empire/core/sky";
import { useLiveWeather } from "@empire/ui/components/live-sky";

const TIME = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});

/** The studio terminal's sky over Chiang Mai: worked out on the device, the weather from /api/sky. */
export function SkyTerm() {
  const weather = useLiveWeather();
  // after mount only: the server does not know the time the page will be read
  const [facts, setFacts] = useState<ReturnType<typeof skyFacts> | null>(null);
  useEffect(() => {
    const update = () => setFacts(skyFacts(Date.now()));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);
  if (!facts) return null;
  return (
    <>
      <p className="mt-4">$ crocwork sky --chiang-mai</p>
      <p>
        → จันทร์{facts.waxing ? "ข้างขึ้น" : "ข้างแรม"} สว่าง {facts.light}%
      </p>
      <p>
        → ตะวัน{facts.sun.rise ? "ขึ้น" : "ตก"} {TIME.format(facts.sun.at)} น.
      </p>
      <p>→ ถ้าเป็นทะเล ตอนนี้น้ำกำลัง{facts.tideRising ? "ขึ้น" : "ลง"}</p>
      {weather && (
        <p>
          → {weather.rain ? "ฝนตก" : weather.fog ? "มีหมอก" : "ฟ้าไม่มีฝน"} ลม {weather.wind}{" "}
          กม./ชม.
        </p>
      )}
    </>
  );
}
