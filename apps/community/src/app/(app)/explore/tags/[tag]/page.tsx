import { Hash } from "lucide-react";
import { PostQueryGrid } from "@/components/base/profile-grid";
import { useParams } from "@/lib/router";

/// หน้ารวมโพสต์ของ #แฮชแท็ก — ปลายทางเมื่อกดแท็กในโพสต์
export default function HashtagPage() {
  const { tag = "" } = useParams<{ tag: string }>();
  const name = decodeURIComponent(tag).replace(/^#/, "").toLowerCase();

  return (
    <div className="mx-auto w-full max-w-[60rem] px-0 py-4 md:px-6 lg:py-8">
      <header className="mb-6 flex items-center gap-4 px-4 md:px-0">
        <span className="grid size-16 place-items-center rounded-full border border-border md:size-20">
          <Hash aria-hidden className="size-7" strokeWidth={1.5} />
        </span>
        <h1 className="min-w-0 truncate text-nx-title font-bold">#{name}</h1>
      </header>
      <PostQueryGrid
        filter={{ hashtag: name }}
        empty={{
          icon: <Hash strokeWidth={1.2} className="size-8" />,
          title: "ยังไม่มีโพสต์ในแท็กนี้",
          body: `ใส่ #${name} ในโพสต์ของคุณ แล้วโพสต์จะมาอยู่ที่นี่`,
        }}
      />
    </div>
  );
}
