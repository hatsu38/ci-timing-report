# ci-timing-report-action

PR の同一コミットに対して走った複数の GitHub Actions ワークフローの所要時間を集計し、1 枚の Markdown レポートにまとめる Action。[`marocchino/sticky-pull-request-comment`](https://github.com/marocchino/sticky-pull-request-comment) と組み合わせると、PR ごとに「常に最新化される CI Timing コメント」を 1 つだけ維持できます。

> English README: [README.md](./README.md)

## やってくれること

PR を守る workflow が複数本（unit test / lint / e2e など）あると、それぞれが別々のタイミングで終わります。この Action は `workflow_run` 経由で都度呼ばれ、対象コミットで走った全 workflow の最新 run を取得し:

1. **pending を判定する** — 追跡対象のうち 1 本でも未完了なら `pending=true` と空の Markdown を返す。コメント step を `if:` で skip すれば、未完了状態のレポートが投稿されません。
2. **タイミングを集計する** — 全 workflow が `status: completed` になった時点で job / step を取得し、Markdown（概要テーブル + workflow ごとの `<details>` + step 内訳）を生成します。

この Action は **純粋なレンダラ** です。コメント投稿は同梱しません。出力 Markdown を sticky comment / Slack 通知 / アーティファクトなど好きな先に流せる柔軟性を残しています。

## 出力例

[元 PR コメントのスクリーンショット](https://github.com/sheinc/she_webapp/pull/16326#issuecomment-4414341988) を参照してください。

## 使い方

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
          language: ja
          output-path: ${{ runner.temp }}/ci-timing.md

      - if: steps.report.outputs.pending != 'true'
        uses: marocchino/sticky-pull-request-comment@v3
        with:
          header: ci-timing-report
          number: ${{ github.event.workflow_run.pull_requests[0].number }}
          path: ${{ runner.temp }}/ci-timing.md
```

## inputs

| 名前 | 必須 | デフォルト | 説明 |
|------|:--:|---|---|
| `github-token` | yes | `${{ github.token }}` | Actions API 用トークン。`actions: read` 権限が必要。 |
| `repository` | no | `${{ github.repository }}` | `owner/repo` 形式。 |
| `head-sha` | yes | — | 集計対象のコミット SHA。`${{ github.event.workflow_run.head_sha }}` を渡す。 |
| `workflows` | yes | — | 改行区切りで追跡対象 workflow 名（`name:` フィールド値）を列挙。 |
| `language` | no | `en` | `en` または `ja`。 |
| `output-path` | no | — | 指定すると Markdown をこのパスにも書き出します。 |

## outputs

| 名前 | 説明 |
|------|---|
| `markdown` | 生成された Markdown。`pending=true` のときは空文字列。 |
| `pending` | 追跡対象に未完了が 1 本でもあれば `"true"`。 |
| `total-duration-seconds` | 追跡 run の最早 start から最遅 end までの wall-clock 秒数。 |

## pending 判定の挙動

この Action は `workflow_run: completed` で何度も呼ばれる前提です。

1. `head-sha` の全 run を取得し、name で group。
2. 追跡対象ごとに `created_at` 最新の run を選ぶ。
3. **1 本でも** `status != "completed"` なら `pending=true` で早期 return。
4. **全部** completed になって初めて Markdown を出します。

つまり「workflow_run が 5 回発火しても、コメント書き換えは最後の 1 回だけ」になります。

> 該当 head-sha で **一度も走っていない** workflow は「未実行」として概要に載せ、レポート生成自体はブロックしません（既存 Bash 実装の踏襲）。

## 落とし穴

- **`head-sha` は必ず event payload から取る。** `github.sha` はデフォルトブランチを指してしまいます。
- **fork PR では `pull_requests[0]` が空。** GitHub は同一リポジトリ PR にしか hydrate しません。コメント step を `if: github.event.workflow_run.pull_requests[0]` でガードしてください。
- **権限。** `actions: read` と `pull-requests: write` が必要です。fork PR のデフォルト `GITHUB_TOKEN` は read-only です。
- **同名 workflow のリネーム。** name で追跡しているため、PR 途中で workflow をリネームすると古い名前が "未実行" 表示になります。
- **同一 workflow の re-run。** 最新 (`created_at` 最大) の run のみを集計対象にします。

## ローカル開発

```bash
npm install
npm run lint
npm test
npm run build      # dist/index.js を再生成（コミット対象）
```

`dist/` をコミットしているのは、GitHub が Action リポジトリ上で `npm install` を実行しないからです。CI で `git diff --exit-code dist/` を回し、ソースとバンドルの不一致を検知します。

## ライセンス

MIT
