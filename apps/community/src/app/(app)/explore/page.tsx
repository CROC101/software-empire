import { Images } from "lucide-react";
import { PostQueryGrid } from "@/components/base/profile-grid";

/// หน้าสำรวจแบบ IG — ตารางโพสต์ที่มีรูปหรือวิดีโอ ใหม่สุดก่อน (บล็อกกันแล้วไม่เห็นตาม RLS)
export default function ExplorePage() {
  return (
    <div className="mx-auto w-full max-w-[60rem] px-0 py-4 md:px-6 lg:py-8">
      <h1 className="mb-4 px-4 text-nx-body font-bold md:px-0">สำรวจ</h1>
      <PostQueryGrid
        filter={{ media: "1" }}
        empty={{
          icon: <Images strokeWidth={1.2} className="size-8" />,
          title: "ยังไม่มีโพสต์ที่มีรูป",
          body: "เมื่อมีคนลงรูปหรือวิดีโอ จะเห็นที่นี่",
        }}
      />
    </div>
  );
}
