/**
 * The festivals of the world, by the calendar each one really follows: fixed dates, "the fourth
 * Thursday", the Chinese, Islamic and Hebrew calendars (the browser knows them), Easter, and the
 * full moons of the Thai and Hindu years. No list to update every January.
 *
 * Order is rank: when two fall on one day the visitor's own country comes first, then the one
 * higher up. Long ones sit low, so a one-day festival inside them still gets its day.
 */

import { loyKrathong, moonPhase } from "./sky";

const DAY = 86_400_000;
const LUNAR_MONTH = 29.530588;

interface Day {
  y: number;
  /** 1 to 12 */
  m: number;
  d: number;
  /** days since 1 January 1970 */
  n: number;
  /** the festival belongs to the visitor's country */
  home: boolean;
}
type Rule = (day: Day) => boolean;

const dayNumber = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / DAY;
const weekday = (n: number) => (((n + 4) % 7) + 7) % 7; // 0 = Sunday

/** `days` long from a fixed date, `before` days early. */
const on =
  (m: number, d: number, days = 1, before = 0): Rule =>
  ({ y, n }) =>
    [y - 1, y].some((year) => {
      const k = n - dayNumber(year, m, d);
      return k >= -before && k < days;
    });

/** The `nth` weekday (0 = Sunday) of a month. */
const nth =
  (m: number, day: number, count: number, days = 1): Rule =>
  ({ y, n }) => {
    const first = dayNumber(y, m, 1);
    const start = first + ((day - weekday(first) + 7) % 7) + (count - 1) * 7;
    return n >= start && n < start + days;
  };

const homeOnly =
  (rule: Rule): Rule =>
  (day) =>
    day.home && rule(day);

const CALENDARS = {
  chinese: "Asia/Shanghai",
  "islamic-umalqura": "Asia/Riyadh",
  hebrew: "Asia/Jerusalem",
} as const;
type Calendar = keyof typeof CALENDARS;
const formats = new Map<Calendar, Intl.DateTimeFormat>();
const seen = new Map<string, string>();
/**
 * "month/day" of a civil day in another calendar. A leap month reads "6bis/1", never a festival;
 * Hebrew months come by name, "Kislev/25".
 */
function inCalendar(calendar: Calendar, n: number): string {
  const key = `${calendar}${String(n)}`;
  const known = seen.get(key);
  if (known !== undefined) return known;
  let format = formats.get(calendar);
  if (!format) {
    format = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
      month: "numeric",
      day: "numeric",
      timeZone: CALENDARS[calendar],
    });
    formats.set(calendar, format);
  }
  const parts = format.formatToParts(n * DAY + DAY / 4); // 06:00 UTC: the same date in Asia
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const value = `${get("month")}/${get("day")}`;
  seen.set(key, value);
  return value;
}
const calendarDay =
  (calendar: Calendar, date: string, days = 1, before = 0): Rule =>
  ({ n }) => {
    for (let k = -before; k < days; k++) if (inCalendar(calendar, n - k) === date) return true;
    return false;
  };

/** The first day from `from` on which the moon passes `phase`, by the clock of UTC+`hours`. */
function moonDay(from: number, phase: number, hours: number): number {
  const age = (n: number) => (moonPhase(n * DAY - hours * 3_600_000) - phase + 1) % 1;
  let n = from;
  while (age(n + 1) > age(n)) n++;
  return n;
}

/** Full moons of the Thai year, counted in months back from Loy Krathong; the day either side too. */
const thaiFullMoon =
  (back: number, days = 1): Rule =>
  ({ y, n }) => {
    const [m, d] = loyKrathong(y);
    const k = n - Math.round(dayNumber(y, m + 1, d) - back * LUNAR_MONTH);
    return k >= -1 && k <= days;
  };

/** Easter Sunday (the Gregorian computus), as a day number. */
function easter(y: number): number {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const t = h + l - 7 * m + 114;
  return dayNumber(y, Math.floor(t / 31), (t % 31) + 1);
}

const MUSLIM = "ID MY BN SA AE QA KW BH OM YE JO EG MA DZ TN LY SD TR PK BD IR IQ SY AF UZ SN MV";
const CHINESE = "CN TW HK MO SG MY TH VN";
const HINDU = "IN NP LK MU FJ SG MY";
const WESTERN =
  "US CA GB IE AU NZ FR DE IT ES PT NL BE CH AT SE NO DK FI PL CZ MX BR AR CL CO PE PH";

/** [id, Thai name, English name, rule, home countries] */
const TABLE = [
  ["christmas", "คริสต์มาส", "Christmas", on(12, 15, 13), WESTERN],
  ["newyear", "ปีใหม่", "New Year", on(12, 28, 9), ""],
  ["songkran", "สงกรานต์", "Songkran", on(4, 10, 9), "TH LA MM KH"],
  [
    "loykrathong",
    "ลอยกระทง",
    "Loy Krathong",
    ({ y, n }) => {
      const [m, d] = loyKrathong(y);
      const k = dayNumber(y, m + 1, d) - n;
      return k >= -1 && k <= 7;
    },
    "TH",
  ],
  [
    "chinesenewyear",
    "ตรุษจีน",
    "Lunar New Year",
    calendarDay("chinese", "1/1", 8, 2),
    CHINESE + " KR",
  ],
  ["valentine", "วาเลนไทน์", "Valentine's Day", on(2, 14, 1, 2), ""],
  ["makha", "มาฆบูชา", "Makha Bucha", thaiFullMoon(9), "TH LA KH"],
  ["visakha", "วิสาขบูชา", "Vesak", thaiFullMoon(6), "TH LA KH MM LK SG MY"],
  ["asanha", "อาสาฬหบูชาและเข้าพรรษา", "Asanha Bucha", thaiFullMoon(4, 2), "TH LA KH"],
  // the same full moon as Ok Phansa in some years, a day earlier
  [
    "midautumn",
    "ไหว้พระจันทร์",
    "Mid-Autumn Festival",
    calendarDay("chinese", "8/15", 1, 2),
    CHINESE + " KR",
  ],
  ["okphansa", "ออกพรรษา", "Ok Phansa", thaiFullMoon(1, 2), "TH LA KH"],
  // other countries keep these three on other dates
  ["childrensday", "วันเด็ก", "Children's Day", homeOnly(nth(1, 6, 2)), "TH"],
  ["mothersday", "วันแม่", "Mother's Day", homeOnly(on(8, 12, 1, 1)), "TH"],
  ["fathersday", "วันพ่อ", "Father's Day", homeOnly(on(12, 5, 1, 1)), "TH"],
  ["lantern", "เทศกาลโคมไฟ", "Lantern Festival", calendarDay("chinese", "1/15"), CHINESE],
  ["qingming", "เช็งเม้ง", "Qingming", on(4, 4, 2), CHINESE],
  [
    "dragonboat",
    "ไหว้บ๊ะจ่าง",
    "Dragon Boat Festival",
    calendarDay("chinese", "5/5", 1, 1),
    CHINESE,
  ],
  ["ghostmonth", "สารทจีน", "Ghost Festival", calendarDay("chinese", "7/15"), CHINESE],
  ["vegetarian", "กินเจ", "Vegetarian Festival", calendarDay("chinese", "9/1", 9), "TH"],
  ["tanabata", "ทานาบาตะ", "Tanabata", on(7, 7, 1, 1), "JP"],
  [
    "holi",
    "โฮลี",
    "Holi",
    ({ y, n }) => Math.abs(n - moonDay(dayNumber(y, 2, 28), 0.5, 5.5)) <= 1,
    HINDU,
  ],
  [
    "diwali",
    "ดิวาลี",
    "Diwali",
    ({ y, n }) => {
      const k = n - moonDay(dayNumber(y, 10, 15), 0, 5.5);
      return k >= -2 && k <= 1;
    },
    HINDU,
  ],
  [
    "easter",
    "อีสเตอร์",
    "Easter",
    ({ y, n }) => n - easter(y) >= -2 && n - easter(y) <= 1,
    WESTERN,
  ],
  ["thanksgiving", "วันขอบคุณพระเจ้า", "Thanksgiving", nth(11, 4, 4, 2), "US"],
  ["dayofdead", "วันแห่งความตาย", "Day of the Dead", on(11, 1, 2), "MX"],
  ["eidfitr", "อีดิลฟิฏร์", "Eid al-Fitr", calendarDay("islamic-umalqura", "10/1", 3), MUSLIM],
  ["eidadha", "อีดิลอัฎฮา", "Eid al-Adha", calendarDay("islamic-umalqura", "12/10", 3), MUSLIM],
  ["nowruz", "นาวรูซ", "Nowruz", on(3, 20, 2), "IR AF AZ TJ UZ KZ"],
  ["stpatrick", "เซนต์แพทริก", "St Patrick's Day", on(3, 17), "IE"],
  ["womensday", "วันสตรีสากล", "Women's Day", on(3, 8), ""],
  ["earthday", "วันคุ้มครองโลก", "Earth Day", on(4, 22), ""],
  ["hanukkah", "ฮานุกกะห์", "Hanukkah", calendarDay("hebrew", "Kislev/25", 8), "IL"],
  ["pride", "ไพรด์", "Pride", on(6, 1, 7), ""],
  // two weeks and more: whatever falls inside them goes first
  ["halloween", "ฮาโลวีน", "Halloween", on(10, 15, 17), "US CA GB IE"],
  [
    "ramadan",
    "เราะมะฎอน",
    "Ramadan",
    (day) => {
      const [month, date] = inCalendar("islamic-umalqura", day.n).split("/");
      return month === "9" && (day.home || Number(date) <= 3);
    },
    MUSLIM,
  ],
] as const satisfies readonly (readonly [string, string, string, Rule, string])[];

export type Festival = (typeof TABLE)[number][0];
export const FESTIVALS: readonly Festival[] = TABLE.map(([id]) => id);
export const FESTIVAL_NAMES = Object.fromEntries(
  TABLE.map(([id, th, en]) => [id, { th, en }]),
) as Readonly<Record<Festival, { th: string; en: string }>>;

/** The festival of a civil day (month 0-based, as Date gives it) for a visitor's country. */
export function festivalFor(
  month: number,
  day: number,
  year: number,
  country = "TH",
): Festival | null {
  const n = dayNumber(year, month + 1, day);
  let first: Festival | null = null;
  for (const [id, , , rule, homes] of TABLE) {
    const home = country !== "" && homes.includes(country);
    if (first !== null && !home) continue;
    if (!rule({ y: year, m: month + 1, d: day, n, home })) continue;
    if (home) return id;
    first = id;
  }
  return first;
}

/** The next festival to come after the one of today, and in how many days. */
export function nextFestival(today: Date, country = "TH"): { id: Festival; days: number } | null {
  const of = (days: number) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    return festivalFor(d.getMonth(), d.getDate(), d.getFullYear(), country);
  };
  const now = of(0);
  for (let days = 1; days < 200; days++) {
    const id = of(days);
    if (id !== null && id !== now) return { id, days };
  }
  return null;
}
