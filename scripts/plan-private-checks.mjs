// Lists commits in the private repos (open PR heads + default branch) that have no video-actions/check status yet.
import fs from "node:fs";
import { CONTEXT, gh, setStatus } from "./github.mjs";

export { CONTEXT };

// A "pending" status older than this means its run died before reporting, so the commit is planned again.
const PENDING_TTL_MS = 2 * 60 * 60 * 1000;
export const stale = (status, now = Date.now()) =>
  status.state === "pending" && now - Date.parse(status.updated_at) > PENDING_TTL_MS;

export function pending(repos, heads, statuses, limit = 10) {
  const out = [];
  for (const r of repos) {
    for (const sha of new Set(heads[r.repo] ?? [])) {
      if (!statuses[`${r.repo}@${sha}`]) out.push({ ...r, name: r.repo.split("/")[1], sha });
    }
  }
  return out.slice(0, limit);
}

async function main() {
  const token = process.env.WINPLAYBOX_PRIVATE_TOKEN;
  const repos = JSON.parse(fs.readFileSync(new URL("../private-repos.json", import.meta.url), "utf8"));
  const only = process.env.ONLY_REPO;
  const selected = repos.filter((r) => !only || r.repo.toLowerCase() === only.trim().toLowerCase());
  const heads = {};
  const statuses = {};
  for (const r of selected) {
    if (process.env.ONLY_SHA) {
      // A bare sha is checked only in the repos that contain it; posting a status elsewhere would fail the whole plan.
      const sha = process.env.ONLY_SHA.trim();
      const found = await gh(token, `/repos/${r.repo}/commits/${sha}`).then(
        (c) => c.sha,
        (e) => { if (/: (404|422) /.test(e.message)) return null; throw e; }
      );
      heads[r.repo] = found ? [found] : [];
      continue;
    }
    const meta = await gh(token, `/repos/${r.repo}`);
    const main = await gh(token, `/repos/${r.repo}/commits/${meta.default_branch}`);
    const prs = await gh(token, `/repos/${r.repo}/pulls?state=open&per_page=50`);
    heads[r.repo] = [main.sha, ...prs.map((p) => p.head.sha)];
    for (const sha of heads[r.repo]) {
      const s = await gh(token, `/repos/${r.repo}/commits/${sha}/status`);
      if (s.statuses.some((x) => x.context === CONTEXT && !stale(x))) statuses[`${r.repo}@${sha}`] = true;
    }
  }
  if (process.env.ONLY_SHA && !Object.values(heads).some((h) => h.length)) {
    throw new Error(`commit ${process.env.ONLY_SHA} not found in ${selected.map((r) => r.repo).join(", ") || "any listed repo"}`);
  }
  const todo = pending(selected, heads, statuses);
  console.log(`${todo.length} commit(s) to check: ${todo.map((t) => `${t.repo}@${t.sha.slice(0, 7)}`).join(", ") || "none"}`);
  if (process.env.POST_PENDING) for (const t of todo) await setStatus(token, t.repo, t.sha, "pending", "running in video-actions");
  fs.appendFileSync(process.env.GITHUB_OUTPUT ?? "/dev/stdout", `matrix=${JSON.stringify({ include: todo })}\ncount=${todo.length}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
