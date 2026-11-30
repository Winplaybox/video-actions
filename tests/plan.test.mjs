import assert from "node:assert/strict";
import test from "node:test";
import { pending, stale } from "../scripts/plan-private-checks.mjs";

const repos = [{ repo: "W/a", run: ["x"] }, { repo: "W/b", run: ["y"] }];

test("only unchecked commits are planned, once each", () => {
  const todo = pending(repos, { "W/a": ["1", "2", "2"], "W/b": ["3"] }, { "W/a@1": true });
  assert.deepEqual(todo.map((t) => `${t.repo}@${t.sha}`), ["W/a@2", "W/b@3"]);
  assert.deepEqual(todo[1].run, ["y"]);
});

test("caps the batch", () => {
  assert.equal(pending(repos, { "W/a": ["1", "2", "3"] }, {}, 2).length, 2);
});

test("report maps each check job to a commit status", async () => {
  const { verdict } = await import("../scripts/report-statuses.mjs");
  const item = { repo: "W/a", sha: "1" };
  assert.deepEqual(verdict(item, [{ name: "W/a@1", conclusion: "success" }]), ["success", "all checks passed"]);
  assert.deepEqual(verdict(item, [{ name: "W/a@1", conclusion: "failure", steps: [{ name: "Run checks", conclusion: "failure" }] }]), ["failure", "failed: Run checks"]);
  assert.deepEqual(verdict(item, [{ name: "W/a@2", conclusion: "success" }]), ["error", "check job did not run"]);
});

test("only old pending statuses are stale", () => {
  const now = Date.parse("2026-12-01T10:00:00Z");
  assert.equal(stale({ state: "pending", updated_at: "2026-12-01T07:00:00Z" }, now), true);
  assert.equal(stale({ state: "pending", updated_at: "2026-12-01T09:30:00Z" }, now), false);
  assert.equal(stale({ state: "failure", updated_at: "2026-11-01T00:00:00Z" }, now), false);
});
