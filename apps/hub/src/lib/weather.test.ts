import assert from "node:assert/strict";
import { test } from "node:test";
import { weatherFrom } from "./weather.ts";

const at = (weather_code: number, precipitation = 0, wind_speed_10m = 5) => ({
  current: { weather_code, precipitation, wind_speed_10m },
});

void test("weatherFrom reads rain, fog and wind from the WMO code", () => {
  assert.deepEqual(weatherFrom(at(0)), { rain: false, fog: false, wind: 5 });
  assert.equal(weatherFrom(at(61))?.rain, true);
  assert.equal(weatherFrom(at(95))?.rain, true);
  assert.deepEqual(weatherFrom(at(45)), { rain: false, fog: true, wind: 5 });
  assert.equal(weatherFrom(at(3, 0.4))?.rain, true); // overcast but wet
  assert.equal(weatherFrom(at(1, 0, 12.6))?.wind, 13);
});

void test("weatherFrom refuses anything else", () => {
  assert.equal(weatherFrom(null), null);
  assert.equal(weatherFrom({}), null);
  assert.equal(weatherFrom({ current: { weather_code: "61" } }), null);
});
