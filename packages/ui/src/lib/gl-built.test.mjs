import assert from "node:assert/strict";
import { built } from "./gl-built.ts";

// run by `node --test`: a file passes when nothing throws
const gl = (answers, { extension = true, lostAfter = Infinity } = {}) => {
  const asked = [];
  return {
    asked,
    getExtension: () => (extension ? { COMPLETION_STATUS_KHR: "ready?" } : null),
    isContextLost: () => asked.length >= lostAfter,
    getProgramParameter: (_, what) => {
      asked.push(what);
      return answers.shift() ?? false;
    },
  };
};

const slow = gl([false, false, true]);
await built(slow, {});
assert.deepEqual(slow.asked, ["ready?", "ready?", "ready?"], "waits until the program is ready");

const plain = gl([], { extension: false });
await built(plain, {});
assert.deepEqual(plain.asked, [], "a browser that can't tell goes on at once");

const lost = gl([], { lostAfter: 2 });
await built(lost, {});
assert.equal(lost.asked.length, 2, "a lost context ends the wait");
