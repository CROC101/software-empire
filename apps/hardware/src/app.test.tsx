import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { App } from "./app";

// jsdom has no modal dialogs and no media queries
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};

test("a complete build switches on, one without a part says what is missing, undo brings it back", async () => {
  render(<App />);
  // jsdom has no WebGL: the parts list has to work without the picture
  expect(await screen.findByText(/เปิดภาพ 3 มิติไม่ได้/)).toBeInTheDocument();
  // only now: the 3D stage must still find no media queries and no WebGL
  // matches: true is "reduce motion", so the boot screen does not wait
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  await userEvent.click(screen.getByRole("button", { name: "เปิดเครื่อง" }));
  expect(screen.getByText(/เปิดเครื่องแล้ว/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "เอาการ์ดจอออก" }));
  await userEvent.click(screen.getByRole("button", { name: "เปิดเครื่อง" }));
  // this processor has its own graphics
  expect(screen.getByText(/เปิดเครื่องแล้ว/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "เอาซีพียูออก" }));
  await userEvent.click(screen.getByRole("button", { name: "เปิดเครื่อง" }));
  expect(screen.getByText(/ขาดซีพียู/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "ย้อนกลับ" }));
  expect(screen.getByRole("button", { name: "เอาซีพียูออก" })).toBeInTheDocument();
});
