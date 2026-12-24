import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Blob as NodeBlob } from "node:buffer";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "./app";
import { LOOK } from "./lib/ink";
import { toHash } from "./lib/link";

const look = { ...LOOK, paper: "grid", ink: "black" } as const;
const box = () => screen.getByRole("textbox", { name: "ข้อความ" });
const saved = () =>
  (JSON.parse(localStorage.getItem("goodnotes") ?? "{}") as { text?: string }).text;

// jsdom has a Blob without stream()
vi.stubGlobal("Blob", NodeBlob);

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
});

const open = () => {
  const view = render(<App />);
  // a link with a note goes to the writing page by itself
  fireEvent.click(screen.getByRole("button", { name: "เขียน" }));
  return view;
};

test("typing is written on the paper and saved", async () => {
  const user = userEvent.setup();
  const { container } = open();
  await user.clear(box());
  await user.type(box(), "ที่นี่");
  expect(box()).toHaveValue("ที่นี่");
  expect(saved()).toBe("ที่นี่");
  expect(container.querySelectorAll(".gn-desk svg path").length).toBeGreaterThan(0);
});

test("a shared link leaves the own note alone until it is kept", async () => {
  const user = userEvent.setup();
  localStorage.setItem("goodnotes", JSON.stringify({ text: "งานเดิม", look, strokes: [] }));
  history.replaceState(null, "", `/#${await toHash({ text: "จากเพื่อน", look })}`);
  open();

  expect(await screen.findByDisplayValue("จากเพื่อน")).toBeInTheDocument();
  expect(saved()).toBe("งานเดิม");

  await user.click(screen.getByRole("button", { name: "กลับไปงานเดิม" }));
  expect(await screen.findByDisplayValue("งานเดิม")).toBeInTheDocument();
  expect(saved()).toBe("งานเดิม");
});

test("a broken link says so and shows the own note", async () => {
  localStorage.setItem("goodnotes", JSON.stringify({ text: "งานเดิม", look, strokes: [] }));
  history.replaceState(null, "", "/#n=broken");
  open();
  expect(await screen.findByText(/ลิงก์นี้เปิดไม่ได้/)).toBeInTheDocument();
  expect(box()).toHaveValue("งานเดิม");
});

test("opening a file can be undone", async () => {
  const user = userEvent.setup();
  localStorage.setItem("goodnotes", JSON.stringify({ text: "งานเดิม", look, strokes: [] }));
  const { container } = open();
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("no file input");
  await user.upload(input, new File(["จากไฟล์"], "a.txt", { type: "text/plain" }));
  expect(await screen.findByDisplayValue("จากไฟล์")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "ย้อนกลับ" }));
  expect(box()).toHaveValue("งานเดิม");
});

test("the browser back to a plain address shows the own note", async () => {
  localStorage.setItem("goodnotes", JSON.stringify({ text: "งานเดิม", look, strokes: [] }));
  open();
  const hash = await toHash({ text: "จากเพื่อน", look });
  act(() => {
    location.hash = hash;
  });
  expect(await screen.findByDisplayValue("จากเพื่อน")).toBeInTheDocument();
  act(() => {
    location.hash = "";
  });
  expect(await screen.findByDisplayValue("งานเดิม")).toBeInTheDocument();
});

test("a set of hand settings is chosen as one, and one changed setting leaves the set", async () => {
  const user = userEvent.setup();
  open();
  const usual = screen.getByRole("radio", { name: "ปกติ" });
  const hurried = screen.getByRole("radio", { name: "รีบจด" });
  expect(usual).toBeChecked();
  await user.click(hurried);
  expect(hurried).toBeChecked();
  fireEvent.change(screen.getByLabelText(/ความเอียง/), { target: { value: "-10" } });
  expect(hurried).not.toBeChecked();
  expect(localStorage.getItem("goodnotes")).toContain('"slant":-10');
});

test("a greeting is written on the chosen card and still there after a reload", async () => {
  // jsdom has no matchMedia: less motion, so no letter has to be animated
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const user = userEvent.setup();
  const { unmount } = open();
  await user.click(screen.getByRole("button", { name: "การ์ด" }));
  await user.type(await screen.findByRole("textbox", { name: "คำบนการ์ด" }), "รักนะ");
  await user.click(screen.getByRole("radio", { name: "วันเกิด" }));
  expect(screen.getByRole("img", { name: "การ์ดวันเกิด เขียนว่า รักนะ" })).toBeInTheDocument();
  unmount();
  open();
  await user.click(screen.getByRole("button", { name: "การ์ด" }));
  expect(await screen.findByRole("textbox", { name: "คำบนการ์ด" })).toHaveValue("รักนะ");
});

test("selected words are marked, and the mark comes off again", async () => {
  const user = userEvent.setup();
  open();
  await user.clear(box());
  await user.type(box(), "จำสูตรนี้");
  await user.pointer([
    { target: box(), offset: 2, keys: "[MouseLeft>]" },
    { offset: 9 },
    { keys: "[/MouseLeft]" },
  ]);
  await user.click(screen.getByRole("button", { name: "เน้นคำที่เลือก" }));
  expect(box()).toHaveValue("จำ==สูตรนี้==");
  expect(screen.getByRole("group", { name: "สีปากกาเน้นคำ" })).toBeInTheDocument();
});
