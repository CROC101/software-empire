import { expect, test } from "vitest";
import { signInError } from "./supabase";

const read = (query: string) => signInError(new URL(`http://localhost/${query}`));

test("a cancelled or failed sign-in gets words for the screen, never the address's own text", () => {
  expect(read("")).toBe("");
  expect(read("?error=access_denied")).toBe("ยกเลิกการเข้าสู่ระบบแล้ว");
  expect(read("#error=server_error&error_description=<b>x</b>")).toBe(
    "เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง",
  );
});
