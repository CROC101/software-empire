import type { Metadata, Viewport } from "next";
import { Secret } from "./secret";

const title = "For Bri";
const description = "Open this one with the sound on.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: "/secretformyfriend" },
  // the hub says it is Thai: without this Chrome offers to translate an English page
  other: { google: "notranslate" },
  // without its own card the preview would carry the title and picture of the studio
  twitter: { card: "summary_large_image" },
  openGraph: { title, description, url: "/secretformyfriend", locale: "en_US", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#12020c",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function Page() {
  return <Secret />;
}
