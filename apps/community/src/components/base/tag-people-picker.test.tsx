import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TagPeoplePicker } from "./tag-people-picker";

/// แท็กคนในโพสต์ — ค้นจาก /search?kind=people · ตัดตัวเองออก · กดซ้ำ = เอาออก

const apiList = vi.hoisted(() => vi.fn());

vi.mock("@/lib/backend/api", async (original) => ({
  ...(await original<typeof import("@/lib/backend/api")>()),
  api: { list: apiList },
}));
vi.mock("@/components/base/user-name", () => ({
  Avatar: () => <span aria-hidden />,
  useProfile: (coreUserId: string) => ({ coreUserId, displayName: `ชื่อ ${coreUserId}` }),
}));

function Harness() {
  const [value, setValue] = useState<string[]>([]);

  return <TagPeoplePicker meId="me" value={value} onChange={setValue} />;
}

beforeEach(() => {
  apiList.mockReset();
  apiList.mockResolvedValue({
    items: [{ id: "me" }, { id: "u1" }],
    meta: { page: 1, limit: 8, total: 2, totalPages: 1 },
  });
});

describe("TagPeoplePicker", () => {
  it("ค้นแล้วเลือกได้ ตัวเองไม่อยู่ในผล กดชิปเพื่อเอาออก", async () => {
    const user = userEvent.setup();

    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Harness />
      </QueryClientProvider>,
    );

    await user.type(screen.getByRole("textbox", { name: "ค้นชื่อคนที่จะแท็ก" }), "ชื่อ");
    await user.click(await screen.findByRole("button", { name: /ชื่อ u1/ }));

    expect(apiList).toHaveBeenCalledWith(expect.stringMatching(/^\/search\?.*kind=people/));
    expect(screen.queryByRole("button", { name: /ชื่อ me/ })).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "คนที่แท็กไว้" })).toHaveTextContent("ชื่อ u1");

    await user.click(screen.getByRole("button", { name: "เอา ชื่อ u1 ออกจากแท็ก" }));
    expect(screen.queryByRole("list", { name: "คนที่แท็กไว้" })).not.toBeInTheDocument();
  });
});
