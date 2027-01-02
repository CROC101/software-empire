import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Bosona · Creative suite template",
  description: "An interactive, offline creative studio interface demo.",
  robots: { index: false, follow: false },
  icons: { icon: (process.env.TEMPLATE_BASE || "") + "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
