import "./style.css";
import "./shop.css";
import "./responsive.css";
import { Store } from "../components/store";
import { base } from "../lib/catalog.mjs";
export const metadata = {
  title: { default: "RUSH | สตรีตแวร์และไอเดียแต่งตัว", template: "%s · RUSH" },
  description:
    "เลือกชิ้นที่ชอบจากลุคเสื้อผ้าสตรีตแวร์ ดูทรงเสื้อ เทียบไซซ์ และจัดชุดของคุณ",
  robots: { index: false, follow: false },
  icons: { icon: base + "/rush.svg" },
  openGraph: {
    title: "RUSH | Street Mode",
    description: "เสื้อผ้าและลุคสตรีตแวร์",
    images: [base + "/media/campaign.webp"],
  },
  metadataBase: new URL("https://crocwork-design.crocwork.workers.dev"),
};
export default function Layout({ children }) {
  return (
    <html lang="th">
      <body>
        <Store>{children}</Store>
      </body>
    </html>
  );
}
