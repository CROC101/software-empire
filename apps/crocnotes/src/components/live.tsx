import { Button } from "@empire/ui";
import { LogOut, Users } from "lucide-react";
import { tr } from "../lib/lang";
import type { Peer } from "@/lib/room";
import { CopyButton } from "./controls";

/** Starting a live room, who is in it, and the way out. */
export function Live({
  inRoom,
  waiting,
  peers,
  onShare,
  onLeave,
}: {
  inRoom: boolean;
  waiting: boolean;
  peers: Peer[];
  onShare: () => void;
  onLeave: () => void;
}) {
  if (!inRoom)
    return (
      <Button size="sm" variant="outline" onClick={onShare}>
        <Users size={16} aria-hidden />
        {tr("ทำด้วยกันแบบสด", "Work together live")}
      </Button>
    );
  return (
    <div className="gn-notice" role="status">
      <p>
        {waiting
          ? tr(
              "กำลังรอข้อมูลจากคนในห้อง ต้องมีคนเปิดเอกสารนี้อยู่",
              "Waiting for the document. Someone who has it must be online",
            )
          : tr("ใครมีลิงก์นี้ก็แก้เอกสารได้", "Anyone with this link can edit")}
      </p>
      {peers.length > 0 && (
        <p>
          {tr("อยู่ด้วยกัน: ", "Here with you: ")}
          {peers.map((peer) => peer.name).join(", ")}
        </p>
      )}
      <div className="gn-row">
        <CopyButton text={() => location.href}>
          {tr("คัดลอกลิงก์ห้อง", "Copy room link")}
        </CopyButton>
        <Button size="sm" variant="ghost" onClick={onLeave}>
          <LogOut size={16} aria-hidden />
          {tr("ออกจากห้อง", "Leave room")}
        </Button>
      </div>
    </div>
  );
}
