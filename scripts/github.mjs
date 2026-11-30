// Minimal GitHub REST helpers shared by the planner and the reporter.
export const CONTEXT = "video-actions/check";

export async function gh(token, path, init = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

export function runUrl(env = process.env) {
  return `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
}

export function setStatus(token, repo, sha, state, description) {
  return gh(token, `/repos/${repo}/statuses/${sha}`, {
    method: "POST",
    body: JSON.stringify({ state, description, target_url: runUrl(), context: CONTEXT }),
  });
}
