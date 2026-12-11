import { test } from "node:test";
import assert from "node:assert/strict";
import { CanaryRegistry } from "../dist/canary-engine.js";

function mint() {
  const registry = new CanaryRegistry();
  const issued = registry.check({});
  const check = (rootAnchor) =>
    registry.check({ sessionId: issued.sessionId, key: issued.key, rootAnchor });
  return { issued, check };
}

test("first root_anchor MISMATCH detail says the check reached back to turn 1", () => {
  const { check } = mint();
  const r = check("not-the-root");
  assert.equal(r.rootAnchorStatus, "MISMATCH");
  assert.match(r.rootAnchorDetail, /turn 1/);
  assert.match(r.rootAnchorDetail, /first-ever/);
});

test("later root_anchor MISMATCH detail says it only covers the window since the last correct check", () => {
  const { issued, check } = mint();
  assert.equal(check(issued.rootAnchor).rootAnchorStatus, "MATCH");
  const r = check("not-the-root");
  assert.equal(r.rootAnchorStatus, "MISMATCH");
  assert.match(r.rootAnchorDetail, /not necessarily all the way to turn 1/);
});

test("a failed root_anchor check does not downgrade a later MATCH", () => {
  // A wrong guess never puts the real value into the transcript, so the next correct answer
  // is still a genuine turn-1 test.
  const { issued, check } = mint();
  assert.equal(check("wrong-guess").rootAnchorStatus, "MISMATCH");
  const r = check(issued.rootAnchor);
  assert.equal(r.rootAnchorStatus, "MATCH");
  assert.match(r.rootAnchorDetail, /reaches back to turn 1/);
  assert.doesNotMatch(r.rootAnchorDetail, /only proves retention since the previous check/);
});

test("a second correct root_anchor check is reported as weaker than the first", () => {
  const { issued, check } = mint();
  assert.match(check(issued.rootAnchor).rootAnchorDetail, /reaches back to turn 1/);
  const r = check(issued.rootAnchor);
  assert.equal(r.rootAnchorStatus, "MATCH");
  assert.match(r.rootAnchorDetail, /only proves retention since the previous/);
});
