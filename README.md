# ci-timing-report-action

Aggregate the durations of multiple GitHub Actions workflows that ran for the **same PR commit**, render them as a single Markdown report, and post that report as a sticky comment on the pull request — all in one step, no extra Actions required.

> 日本語の README は [README.ja.md](./README.ja.md) を参照してください。

## What it does

When you have several workflows protecting a PR (unit tests, lint, e2e, etc.), each one finishes at a different time. This Action listens for every workflow completion via `workflow_run`, fetches the latest run for every tracked workflow, and:

1. **Detects pending workflows.** If at least one tracked workflow has not finished yet, it returns `pending=true` and an empty Markdown body, so the comment step is skipped.
2. **Collects timing data.** Once every workflow is in `status: completed`, it pulls jobs and steps, computes durations, and renders a Markdown report (workflow summary table + per-workflow `<details>` block + per-job step breakdown).
3. **Posts the comment for you.** By default the rendered report is posted to the associated PR as a sticky comment that updates in place on every run. Switch to `append` mode to keep history, or `off` to disable posting and use the `markdown` output yourself.

## Example output

```markdown
## CI Timing Report

**Total CI duration: 21m 47s**

### Workflow overview

| Workflow | Result | Duration |
|:--|:--|:--|
| [Build](...) | :white_check_mark: | 5m 0s |
| [Test](...)  | :x:                | 16m 39s |
```

(Plus collapsible per-workflow / per-job sections.)

## Usage

```yaml
# .github/workflows/ci-timing-report.yml
name: CI Timing Report

on:
  workflow_run:
    workflows:
      - Build
      - Lint
      - Test
    types: [completed]

permissions:
  contents: read
  pull-requests: write
  actions: read

jobs:
  report:
    runs-on: ubuntu-latest
    if: github.event.workflow_run.event == 'pull_request'
    steps:
      - uses: hatsu38/ci-timing-report@v1
        with:
          head-sha: ${{ github.event.workflow_run.head_sha }}
          workflows: |
            Build
            Lint
            Test
          language: en
```

That is it. The Action will resolve the PR from `head-sha`, render the report, and update its sticky comment on the PR.

### Append mode (keep every run as a separate comment)

```yaml
      - uses: hatsu38/ci-timing-report@v1
        with:
          head-sha: ${{ github.event.workflow_run.head_sha }}
          workflows: |
            Build
            Test
          comment-mode: append
```

### Multiple sticky scopes on one PR

If you want the same PR to host more than one independent sticky comment (e.g. one for the main suite and one for the e2e suite), give each invocation its own `comment-marker`:

```yaml
      - uses: hatsu38/ci-timing-report@v1
        with:
          workflows: |
            E2E
          comment-marker: '<!-- ci-timing-report:e2e -->'
```

### Output-only (do not post a comment)

```yaml
      - id: report
        uses: hatsu38/ci-timing-report@v1
        with:
          head-sha: ${{ github.event.workflow_run.head_sha }}
          workflows: |
            Build
            Test
          comment-mode: off
          output-path: ${{ runner.temp }}/ci-timing.md
      # use steps.report.outputs.markdown / the file however you like
```

## Inputs

| Name | Required | Default | Description |
|------|:--:|---|---|
| `github-token` | yes | `${{ github.token }}` | Token used to call the Actions API. Needs `actions: read`, plus `pull-requests: write` when `comment-mode` is not `off`. |
| `repository` | no | `${{ github.repository }}` | Target repository in `owner/repo` form. |
| `head-sha` | yes | — | Commit SHA to aggregate runs for. Pass `${{ github.event.workflow_run.head_sha }}`. |
| `workflows` | yes | — | Newline-separated list of workflow `name:` values to track. |
| `language` | no | `en` | `en` or `ja`. |
| `output-path` | no | — | If set, the rendered Markdown is written to this path. |
| `comment-mode` | no | `sticky` | `sticky` (update one comment per PR), `append` (new comment per run), or `off` (do not post). |
| `comment-marker` | no | `<!-- ci-timing-report -->` | HTML comment used to identify the sticky comment. Override to maintain multiple sticky scopes on the same PR. |
| `pr-number` | no | — | PR number to comment on. When omitted, the PR is resolved automatically from `head-sha`. |

## Outputs

| Name | Description |
|------|---|
| `markdown` | The rendered Markdown report. Empty string when `pending=true`. |
| `pending` | `"true"` when at least one tracked workflow is not yet completed. |
| `total-duration-seconds` | Wall-clock total duration in seconds (min start to max end across tracked runs). |
| `comment-id` | ID of the PR comment created or updated. Empty when no comment was posted. |
| `comment-url` | HTML URL of the PR comment created or updated. Empty when no comment was posted. |

## How "pending" works

The Action is designed to be triggered repeatedly by `workflow_run: completed`. Each invocation:

1. Lists all runs for `head-sha` and groups them by name.
2. For each tracked workflow, picks the most recent run (by `created_at`).
3. If **any** of those runs has `status != "completed"`, it sets `pending=true` and returns without posting.
4. Only when **every** tracked workflow has completed does it render the Markdown and update the sticky comment.

This means the comment is rewritten exactly once per PR commit — when the slowest workflow finishes — even though the workflow itself fires 3, 5, 8 times.

> Workflows that have **no run at all** for the given `head-sha` are listed as "not executed" and do **not** block reporting. This matches the original Bash implementation we ported from.

## Pitfalls (read these)

- **`head-sha` must come from the event payload**, not `github.sha`. In a `workflow_run` workflow, `github.sha` points to the commit on the default branch, not the PR head.
- **Forked PRs.** GitHub's `GITHUB_TOKEN` is read-only for fork PRs, so `pull-requests: write` cannot be granted to a workflow_run triggered by a fork. Either guard the job with a fork check or use a token that has the necessary scope.
- **Permissions.** You need `actions: read` to read jobs/steps. `pull-requests: write` is required when `comment-mode` is `sticky` or `append`.
- **Same-name workflow renames** are tracked by name. If you rename a workflow mid-PR, the old name will show as "not executed". Use a stable `name:` field.
- **Re-runs of the same workflow.** Only the latest run (by `created_at`) is reported.

## Local development

```bash
pnpm install
pnpm lint
pnpm test
pnpm build      # rebuilds dist/index.js (must be committed)
```

`dist/` is committed because GitHub does not run `pnpm install` on Action repositories. CI verifies that `dist/` is in sync with `src/`.

## License

MIT
