import Image from "next/image";
import { Moustache } from "./moustache";

/** The page's sign-off, between the contact band and the footer: the mark, one line, the moustache. */
export function SignOff() {
  return (
    <section
      aria-label="crocwork.studio"
      className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-20 text-center sm:px-6"
    >
      <Image
        src="/crocwork-logo-sm.webp"
        alt=""
        width={56}
        height={64}
        style={{ width: "auto" }}
        className="h-16 w-auto"
      />
      <p className="font-heading text-2xl font-semibold sm:text-3xl">ทำคนเดียว ตั้งใจทุกชิ้น</p>
      <Moustache className="h-5 w-auto text-muted-foreground" />
      <p className="text-sm text-muted-foreground">crocwork.studio ตั้งแต่ปี 2569</p>
    </section>
  );
}
