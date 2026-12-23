import { test } from "node:test";
import assert from "node:assert/strict";
import { score } from "./score.js";
const job = "Python Java SQL AWS";
test("matches whole words and aliases", () => {
  const d = score("JavaScript Amazon Web Services", job);
  assert.deepEqual(d.matched, ["aws"]);
  assert.equal(d.total, 15);
});
test("duplicate keywords do not improve coverage", () => {
  assert.equal(score("Python Python Python", job).total, 15);
});
test("full score with sections, actions and metrics", () => {
  assert.equal(
    score(
      job +
        " Skills Education Projects\nBuilt for 200 users\nImproved throughput 25%\nLed migration",
      job,
    ).total,
    100,
  );
});
test("rejects thin job descriptions", () =>
  assert.throws(() => score("test", "the role")));
