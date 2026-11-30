// Posts each check job's result back to its private commit. Runs in a job that never executes private code.
import { fileURLToPath } from "node:url";
import { gh, setStatus } from "./github.mjs";

/** state + description for one planned commit, from this run's jobs (named "<repo>@<sha>"). */
export function verdict(item, jobs) {
  const job = jobs.find((j) => j.name === `${item.repo}@${item.sha}`);
  if (!job) return ["error", "check job did not run"];
  if (job.conclusion === "success") return ["success", "all checks passed"];
  const step = job.steps?.find((s) => s.conclusion === "failure");
  return ["failure", step ? `failed: ${step.name}`.slice(0, 140) : `check job ${job.conclusion ?? "did not finish"}`];
}

async function main() {
  const { include } = JSON.parse(process.env.MATRIX);
  const { GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: run, GITHUB_TOKEN } = process.env;
  // filter=latest: each job's latest attempt, so a "re-run failed jobs" attempt still sees the jobs that passed before.
  const { jobs } = await gh(GITHUB_TOKEN, `/repos/${repo}/actions/runs/${run}/jobs?filter=latest&per_page=100`);
  for (const item of include) {
    const [state, description] = verdict(item, jobs);
    await setStatus(process.env.WINPLAYBOX_PRIVATE_TOKEN, item.repo, item.sha, state, description);
    console.log(`${item.repo}@${item.sha.slice(0, 7)}: ${state} (${description})`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
