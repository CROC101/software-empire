import { Button } from "@empire/ui";

export function ListState({ failed, retry }: { failed: boolean; retry: () => void }) {
  return (
    <div
      role="status"
      className="grid justify-items-start gap-3 py-6 text-sm text-[var(--muted-foreground)]"
    >
      {failed ? "โหลดรายการไม่สำเร็จ" : "กำลังโหลดรายการ"}
      {failed && (
        <Button size="sm" variant="outline" onClick={retry}>
          ลองใหม่
        </Button>
      )}
    </div>
  );
}
