# video-actions

Public runner for the Winplaybox video ecosystem. GitHub Actions don't run in the private repos
(`video-core`, `style-*`), so their builds run here: public repos get free Actions minutes, the code
is checked out at run time with a read-only token, and nothing private is committed or uploaded here.

## Secret

`WINPLAYBOX_PRIVATE_TOKEN`: a fine-grained token, resource owner Winplaybox, repos `video-core` + `style-*`,
permissions **Contents: Read**, **Pull requests: Read** (to list open PRs) and **Commit statuses: Read and write**.

## What's here

| Path | What |
|---|---|
| `.github/workflows/private-ci.yml` | Every 10 min (or by hand): checks each open PR head and default branch of the repos in `private-repos.json` that has no result yet, and posts `video-actions/check` back to that commit. |
| `private-package/` | Composite action for style/channel repos: check out a private repo at a pinned tag, build, pack, return the `.tgz`. |
| `private-repos.json` | Private repos to check, the apt packages they need, and their check commands. `core`: a video-core tag/SHA checked out next to the repo as `../video-core` (style repos). |

```yaml
- uses: winplaybox-YT/video-actions/private-package@main
  id: core
  with: { repo: winplaybox-YT/video-core, ref: v0.1.0, token: "${{ secrets.WINPLAYBOX_PRIVATE_TOKEN }}" }
- run: npm install --no-save "${{ steps.core.outputs.tarball }}"
```

## Rules

- Workflows that read secrets run only on `schedule` / `workflow_dispatch`, never `pull_request` (self-test enforces it).
- Logs are public, so check jobs print only ✓/✗ per command; reproduce a failure locally. The job that runs private code
  gets no token and no write permissions; statuses are posted by a separate job. Don't upload artifacts from private code.
