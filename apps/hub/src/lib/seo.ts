import { contactEmail, contacts } from "@empire/core/subsystems";

/** The public address search engines and link previews see (the deploy sets it per site). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
    ? process.env.NEXT_PUBLIC_SITE_URL
    : "https://crocwork-hub.crocwork.workers.dev"
).replace(/\/$/, "");

export const OWNER = {
  name: "Sarawut Phusee",
  thaiName: "ศราวุฒิ ภูสี",
  nickname: "แจ๊ค",
  school: "มหาวิทยาลัยแม่โจ้",
  schoolEn: "Maejo University",
  faculty: "คณะวิทยาศาสตร์",
  major: "วิทยาการคอมพิวเตอร์",
  /** Year of study now; the next academic year is year 4. */
  year: 3,
  city: "เชียงใหม่",
} as const;

const SKILLS = [
  "Web development",
  "Next.js",
  "React",
  "TypeScript",
  "Supabase",
  "PostgreSQL",
  "Cloudflare Workers",
  "UX/UI design",
  "Figma",
  "Graphic design",
  "Java",
  "Roblox",
];

/** Person + the service they sell + the site, for Google's knowledge panel and rich results. */
export function siteJsonLd() {
  const person = {
    "@type": "Person",
    "@id": `${SITE_URL}/#me`,
    name: OWNER.name,
    alternateName: OWNER.thaiName,
    url: `${SITE_URL}/crocbyte`,
    email: `mailto:${contactEmail}`,
    jobTitle: "Freelance web developer and designer",
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: OWNER.schoolEn,
      alternateName: OWNER.school,
    },
    homeLocation: { "@type": "Place", name: "Chiang Mai, Thailand" },
    knowsAbout: SKILLS,
    sameAs: contacts.filter((c) => c.href.startsWith("https://")).map((c) => c.href),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#studio`,
        name: "crocwork studio",
        url: SITE_URL,
        founder: { "@id": person["@id"] },
        areaServed: "TH",
        availableLanguage: ["th", "en"],
        serviceType: [
          "รับทำเว็บไซต์",
          "รับทำเว็บแอป",
          "ออกแบบ UX/UI",
          "ออกแบบกราฟิก โปสเตอร์ แบนเนอร์",
          "เขียนโปรแกรมตามโจทย์",
          "งานเกม Roblox",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#site`,
        url: SITE_URL,
        name: "crocwork studio",
        inLanguage: "th",
        publisher: { "@id": person["@id"] },
      },
    ],
  };
}

/** JSON for a <script type="application/ld+json">; `<` escaped so no string can close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
