import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, UserPlus, X } from "lucide-react";
import { Avatar, useProfile } from "@/components/base/user-name";
import { api, qs } from "@/lib/backend/api";
import type { SearchHit } from "@/lib/backend/types";

/// หลังบ้าน (create_post) รับได้ไม่เกิน 20 คน
export const MAX_TAGGED = 20;

/// แท็กคนในโพสต์แบบ IG — ค้นชื่อจาก /search?kind=people แล้วกดเลือก
/// คนที่บล็อกกันค้นไม่เจออยู่แล้ว และ create_post ตรวจซ้ำอีกชั้น
export function TagPeoplePicker({
  meId,
  value,
  onChange,
}: {
  meId: string;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");

  // หน่วงก่อนยิง ไม่งั้นพิมพ์ชื่อหนึ่งชื่อ = ยิงหลังบ้านทุกตัวอักษร
  useEffect(() => {
    const timer = setTimeout(() => setTerm(q.trim()), 300);

    return () => clearTimeout(timer);
  }, [q]);

  const search = useQuery({
    queryKey: ["tag-people", term],
    enabled: term.length >= 2,
    queryFn: () => api.list<SearchHit>(`/search${qs({ q: term, kind: "people", limit: 8 })}`),
  });
  // แท็กตัวเองไม่ได้ (create_post ปฏิเสธ)
  const hits = (search.data?.items ?? []).map((hit) => hit.id).filter((id) => id !== meId);
  const full = value.length >= MAX_TAGGED;

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((x) => x !== id) : full ? value : [...value, id]);
  }

  return (
    <div className="px-4 py-3">
      <label className="flex items-center gap-2 text-nx-label">
        <UserPlus aria-hidden className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.9} />
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={full ? `แท็กครบ ${MAX_TAGGED} คนแล้ว` : "แท็กคน"}
          aria-label="ค้นชื่อคนที่จะแท็ก"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </label>

      {value.length > 0 && (
        <ul aria-label="คนที่แท็กไว้" className="mt-2 flex flex-wrap gap-1.5">
          {value.map((id) => (
            <li key={id}>
              <TaggedChip coreUserId={id} onRemove={() => toggle(id)} />
            </li>
          ))}
        </ul>
      )}

      {term.length >= 2 && (
        <ul aria-label="ผลค้นหา" className="mt-2 max-h-48 overflow-y-auto">
          {search.isPending && (
            <li className="py-2 text-nx-caption text-muted-foreground">กำลังค้น…</li>
          )}
          {search.isError && (
            <li className="py-2 text-nx-caption text-destructive">ค้นหาไม่สำเร็จ</li>
          )}
          {search.isSuccess && hits.length === 0 && (
            <li className="py-2 text-nx-caption text-muted-foreground">ไม่พบชื่อนี้</li>
          )}
          {hits.map((id) => (
            <li key={id}>
              <HitRow
                coreUserId={id}
                picked={value.includes(id)}
                disabled={full && !value.includes(id)}
                onPick={() => toggle(id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HitRow({
  coreUserId,
  picked,
  disabled,
  onPick,
}: {
  coreUserId: string;
  picked: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  const profile = useProfile(coreUserId);

  return (
    <button
      type="button"
      onClick={onPick}
      disabled={disabled}
      aria-pressed={picked}
      className="flex w-full items-center gap-3 rounded-md px-1 py-1.5 text-left text-nx-label hover:bg-muted disabled:opacity-50"
    >
      <Avatar coreUserId={coreUserId} size={28} showOnline={false} />
      <span className="min-w-0 flex-1 truncate">{profile.displayName}</span>
      {picked && <Check aria-hidden className="size-4 text-primary" />}
    </button>
  );
}

function TaggedChip({ coreUserId, onRemove }: { coreUserId: string; onRemove: () => void }) {
  const profile = useProfile(coreUserId);

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted py-0.5 pl-2.5 pr-1 text-nx-caption">
      {profile.displayName}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`เอา ${profile.displayName} ออกจากแท็ก`}
        className="grid size-5 place-items-center rounded-full hover:bg-background"
      >
        <X aria-hidden className="size-3" />
      </button>
    </span>
  );
}
