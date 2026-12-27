import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/** Logo and name, as in the header of the front page. */
export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5 font-heading text-lg font-semibold">
      <Image src="/crocwork-logo-sm.webp" alt="" width={28} height={32} className="h-8 w-auto" />
      crocwork.studio
    </span>
  );
}

/** The bar of the front page, for the pages behind it: the way home and what the page adds. */
export function PageBar({ here, children }: { here?: string; children: ReactNode }) {
  return (
    <nav className="border-b">
      <div className="flex h-16 items-center justify-between gap-4 px-5 text-sm landscape:px-[max(4%,calc(50%-50rem))]">
        <p className="flex items-center gap-3">
          <Link href="/">
            <Wordmark />
          </Link>
          {here && <span className="pt-1 text-muted-foreground">{here}</span>}
        </p>
        {children}
      </div>
    </nav>
  );
}
