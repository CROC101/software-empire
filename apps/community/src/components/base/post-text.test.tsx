import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PostPlace, PostText, TaggedPeople, tagHref } from "./post-text";

/// ข้อความโพสต์แบบ IG — #แท็กกดได้ (กฎเดียวกับ community.hashtags() ใน SQL)
/// สถานที่ และ "กับ ก, ข และอีก N คน"

vi.mock("@/components/base/user-name", () => ({
  UserName: ({ coreUserId }: { coreUserId: string }) => (
    <a href={`/profile/${coreUserId}`}>{coreUserId}</a>
  ),
}));

describe("PostText", () => {
  it("ทำ #แท็ก อังกฤษและไทยเป็นลิงก์ ข้อความรอบ ๆ อยู่ครบ", () => {
    const { container } = render(<PostText text="ไปทะเล #Sea กับ #ทะเลสวย นะ" />);

    expect(container).toHaveTextContent("ไปทะเล #Sea กับ #ทะเลสวย นะ");
    expect(screen.getByRole("link", { name: "#Sea" })).toHaveAttribute("href", "/explore/tags/sea");
    expect(screen.getByRole("link", { name: "#ทะเลสวย" })).toHaveAttribute(
      "href",
      `/explore/tags/${encodeURIComponent("ทะเลสวย")}`,
    );
  });

  it("# เดี่ยว ๆ ไม่ใช่แท็ก", () => {
    render(<PostText text="ราคา # ไม่ใช่แท็ก" />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("tagHref ใช้ตัวพิมพ์เล็กเสมอ", () => {
    expect(tagHref("MaeJo")).toBe("/explore/tags/maejo");
  });
});

describe("PostPlace / TaggedPeople", () => {
  it("ไม่มีสถานที่หรือแท็ก = ไม่วาดอะไร", () => {
    const { container } = render(
      <>
        <PostPlace location={null} />
        <TaggedPeople ids={[]} />
      </>,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("โชว์สองชื่อแรก ที่เหลือเป็น และอีก N คน", () => {
    render(<TaggedPeople ids={["u1", "u2", "u3", "u4"]} />);

    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByText("และอีก 2 คน")).toBeInTheDocument();
  });
});
