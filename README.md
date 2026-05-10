# ci-timing-report-action

Aggregate the durations of multiple GitHub Actions workflows that ran for the **same PR commit** and render them as a single Markdown report. Pair it with [`marocchino/sticky-pull-request-comment`](https://github.com/marocchino/sticky-pull-request-comment) to keep one always-up-to-date timing comment per PR.

> 日本語の README は [README.ja.md](./README.ja.md) を参照してください。

## What it does

When you have several workflows protecting a PR (unit tests, lint, e2e, etc.), each one finishes at a different time. This Action listens for every workflow completion via `workflow_run`, fetches the latest run for every tracked workflow, and:

1. **Detects pending workflows.** If at least one tracked workflow has not finished yet, it returns `pending=true` and an empty Markdown body, so your comment step can simply skip the post.
2. **Collects timing data.** Once every workflow is in `status: completed`, it pulls jobs and steps, computes durations, and renders a Markdown report (workflow summary table + per-workflow `<details>` block + per-job step breakdown).

The Action is a **pure renderer**: it does not post the comment for you. That keeps composition flexible — you can pipe the Markdown to a sticky comment, a Slack notification, an artifact, or wherever you need.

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

(Plus collapsible per-workflow / per-job sections — see [the original PR comment](https://github.com/sheinc/she_webapp/pull/16326#issuecomment-4414341988) for a full example.)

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
    if: >-
      github.event.workflow_run.event == 'pull_request' &&
      github.event.workflow_run.pull_requests[0]
    steps:
      - id: report
        uses: hatsu38/ci-timing-report@v1
        with:
          head-sha: ${{ github.event.workflow_run.head_sha }}
          workflows: |
            Build
            Lint
            Test
          language: en
          output-path: ${{ runner.temp }}/ci-timing.md

      - if: steps.report.outputs.pending != 'true'
        uses: marocchino/sticky-pull-request-comment@v3
        with:
          header: ci-timing-report
          number: ${{ github.event.workflow_run.pull_requests[0].number }}
          path: ${{ runner.temp }}/ci-timing.md
```

## Inputs

| Name | Required | Default | Description |
|------|:--:|---|---|
| `github-token` | yes | `${{ github.token }}` | Token used to call the Actions API. Must be able to read `actions:`. |
| `repository` | no | `${{ github.repository }}` | Target repository in `owner/repo` form. |
| `head-sha` | yes | — | Commit SHA to aggregate runs for. Pass `${{ github.event.workflow_run.head_sha }}`. |
| `workflows` | yes | — | Newline-separated list of workflow `name:` values to track. |
| `language` | no | `en` | `en` or `ja`. |
| `output-path` | no | — | If set, the rendered Markdown is written to this path. |

## Outputs

| Name | Description |
|------|---|
| `markdown` | The rendered Markdown report. Empty string when `pending=true`. |
| `pending` | `"true"` when at least one tracked workflow is not yet completed. |
| `total-duration-seconds` | Wall-clock total duration in seconds (min start to max end across tracked runs). |

## How "pending" works

The Action is designed to be triggered repeatedly by `workflow_run: completed`. Each invocation:

1. Lists all runs for `head-sha` and groups them by name.
2. For each tracked workflow, picks the most recent run (by `created_at`).
3. If **any** of those runs has `status != "completed"`, it sets `pending=true` and returns an empty body.
4. Only when **every** tracked workflow has completed does it generate the Markdown.

This means the comment is rewritten exactly once per PR commit — when the slowest workflow finishes — even though the workflow itself fires 3, 5, 8 times.

> Workflows that have **no run at all** for the given `head-sha` are listed as "not executed" and do **not** block reporting. This matches the original Bash implementation we ported from.

## Pitfalls (read these)

- **`head-sha` must come from the event payload**, not `github.sha`. In a `workflow_run` workflow, `github.sha` points to the commit on the default branch, not the PR head.
- **`pull_requests[0]` is empty for forked PRs.** GitHub does not hydrate it unless the PR is from the same repository. Guard the comment step with `if: github.event.workflow_run.pull_requests[0]`.
- **Permissions.** You need `actions: read` to read jobs/steps and `pull-requests: write` to update the comment. The defaults of `GITHUB_TOKEN` for fork PRs are read-only.
- **Same-name workflow renames** are tracked by name. If you rename a workflow mid-PR, the old name will show as "not executed". Use a stable `name:` field.
- **Re-runs of the same workflow.** Only the latest run (by `created_at`) is reported.

## Local development

```bash
npm install
npm run lint
npm test
npm run build      # rebuilds dist/index.js (must be committed)
```

`dist/` is committed because GitHub does not run `npm install` on Action repositories. CI verifies that `dist/` is in sync with `src/` via `git diff --exit-code dist/`.

## License

MIT
