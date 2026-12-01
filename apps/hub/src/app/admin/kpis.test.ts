import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, kpis } from "./kpis.ts";

void test("compare says up or down against the 30 days before", () => {
  assert.equal(compare(150, 100), "เพิ่ม 50% จาก 30 วันก่อนหน้า");
  assert.equal(compare(25, 100), "ลด 75% จาก 30 วันก่อนหน้า");
  assert.equal(compare(100, 100), "เท่ากับ 30 วันก่อนหน้า");
});

void test("compare never divides by an empty earlier period", () => {
  assert.equal(compare(5, 0), "30 วันก่อนหน้ายังไม่มี");
  assert.equal(compare(0, 0), "เท่ากับ 30 วันก่อนหน้า");
});

void test("kpis reads bigint strings and fills what is missing with 0", () => {
  const k = kpis.parse({ sales: { satang: "50000", orders: 1, before: 0 }, disputes: "2" });
  assert.equal(k.sales.satang, 50000);
  assert.deepEqual(k.signups, { count: 0, before: 0 });
  assert.equal(k.disputes, 2);
  assert.deepEqual(k.days, []);
});
