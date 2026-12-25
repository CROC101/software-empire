import { tr } from "@/lib/lang";
import type { useSync } from "@/lib/sync";

/** Says where the work is now. "In your account" only after the server has answered. */
export function SaveStatus({
  signedIn,
  cloud,
  failed,
  onRetry,
}: {
  signedIn: boolean;
  cloud: ReturnType<typeof useSync>;
  failed: boolean;
  onRetry: () => void;
}) {
  const local = !signedIn || cloud.held;
  const wrong = failed || (!local && cloud.state === "failed");
  return (
    <span className="gn-status" data-failed={wrong || undefined}>
      <span role="status">
        {wrong
          ? tr("บันทึกไม่สำเร็จ", "Not saved")
          : local
            ? tr("บันทึกในเครื่องแล้ว", "Saved on this device")
            : cloud.state === "busy" || cloud.pending
              ? tr("กำลังบันทึก", "Saving")
              : tr("บันทึกในบัญชีแล้ว", "Saved to your account")}
      </span>
      {wrong && (
        <button type="button" className="gn-link" onClick={onRetry}>
          {tr("ลองใหม่", "Retry")}
        </button>
      )}
    </span>
  );
}
