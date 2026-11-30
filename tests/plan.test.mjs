import assert from "node:assert/strict";
import test from "node:test";
import { pending } from "../scripts/plan-private-checks.mjs";

const repos = [{ repo: "W/a", run: ["x"] }, { repo: "W/b", run: ["y"] }];

test("only unchecked commits are planned, once each", () => {
  const todo = pending(repos, { "W/a": ["1", "2", "2"], "W/b": ["3"] }, { "W/a@1": true });
  assert.deepEqual(todo.map((t) => `${t.repo}@${t.sha}`), ["W/a@2", "W/b@3"]);
  assert.deepEqual(todo[1].run, ["y"]);
});

test("caps the batch", () => {
  assert.equal(pending(repos, { "W/a": ["1", "2", "3"] }, {}, 2).length, 2);
});
