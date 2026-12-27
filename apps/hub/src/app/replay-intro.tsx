"use client";

/** Quiet link under the page: the opening film once more, and whose maps it flies over. */
export function ReplayIntro() {
  return (
    <p className="pb-24 text-center motion-reduce:hidden">
      <button
        type="button"
        className="min-h-11 px-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        onClick={() => {
          // public/intro-boot.js plays it
          window.dispatchEvent(new Event("house-intro"));
        }}
      >
        ดูฉากเปิดอีกครั้ง
      </button>
      <span className="block text-xs text-muted-foreground">ภาพโลกจาก NASA Earth Observatory</span>
    </p>
  );
}
