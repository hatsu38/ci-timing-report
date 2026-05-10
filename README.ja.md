# ci-timing-report-action

PR の同一コミットに対して走った複数の GitHub Actions ワークフローの所要時間を集計し、1 枚の Markdown レポートにまとめて、その PR にスティッキーコメントとして投稿する Action。これ 1 本で完結します。

> English README: [README.md](./README.md)

## やってくれること

PR を守る workflow が複数本（unit test / lint / e2e など）あると、それぞれが別々のタイミングで終わります。この Action は `workflow_run` 経由で都度呼ばれ、対象コミットで走った全 workflow の最新 run を取得し:

1. **pending を判定する** — 追跡対象のうち 1 本でも未完了なら `pending=true` で早期 return し、コメントは投稿しない。
2. **タイミングを集計する** — 全 workflow が `status: completed` になった時点で job / step を取得し、Markdown（概要テーブル + workflow ごとの `<details>` + step 内訳）を生成する。
3. **コメントを自分で投稿する** — デフォルトで PR にスティッキーコメントを 1 つ作成し、以降の run では同じコメントを更新します。`append` モードで毎回新規コメント、`off` で投稿無効にも切り替え可能です。

## 出力例

```markdown
## CI Timing Report

**Total CI duration: 21m 47s**

### Workflow overview

| Workflow | Result | Duration |
|:--|:--|:--|
| [Build](...) | :white_check_mark: | 5m 0s |
| [Test](...)  | :x:                | 16m 39s |
```

加えて、workflow / job ごとの折りたたみセクションがつきます。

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
    if: github.event.workflow_run.event == 'pull_request'
    steps:
      - uses: hatsu38/ci-timing-report@v1
        with:
          head-sha: ${{ github.event.workflow_run.head_sha }}
          workflows: |
            Build
            Lint
            Test
          language: ja
```

これだけで `head-sha` から PR を解決し、レポートを生成し、スティッキーコメントを更新します。

### append モード（毎回コメントを新規作成）

```yaml
      - uses: hatsu38/ci-timing-report@v1
        with:
          head-sha: ${{ github.event.workflow_run.head_sha }}
          workflows: |
            Build
            Test
          comment-mode: append
```

### 同じ PR で複数のスティッキーコメントを使い分ける

`comment-marker` を変えると、同一 PR 内で独立した sticky スコープを持てます（例: メイン suite 用と e2e suite 用）。

```yaml
      - uses: hatsu38/ci-timing-report@v1
        with:
          workflows: |
            E2E
          comment-marker: '<!-- ci-timing-report:e2e -->'
```

### 投稿しない（output だけ使う）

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
      # steps.report.outputs.markdown / 出力ファイルを好きに使う
```

## inputs

| 名前 | 必須 | デフォルト | 説明 |
|------|:--:|---|---|
| `github-token` | yes | `${{ github.token }}` | Actions API 用トークン。`actions: read` が必須、`comment-mode` が `off` 以外なら `pull-requests: write` も必要。 |
| `repository` | no | `${{ github.repository }}` | `owner/repo` 形式。 |
| `head-sha` | yes | — | 集計対象のコミット SHA。`${{ github.event.workflow_run.head_sha }}` を渡す。 |
| `workflows` | yes | — | 改行区切りで追跡対象 workflow 名（`name:` フィールド値）を列挙。 |
| `language` | no | `en` | `en` または `ja`。 |
| `output-path` | no | — | 指定すると Markdown をこのパスにも書き出す。 |
| `comment-mode` | no | `sticky` | `sticky`（PR ごとに 1 コメントを更新）、`append`（毎回新規）、`off`（投稿しない）。 |
| `comment-marker` | no | `<!-- ci-timing-report -->` | sticky コメントを識別する HTML コメント。同一 PR で複数 sticky を使い分けたいときに変更する。 |
| `pr-number` | no | — | コメント先 PR 番号。省略時は `head-sha` から自動解決する。 |

## outputs

| 名前 | 説明 |
|------|---|
| `markdown` | 生成された Markdown。`pending=true` のときは空文字列。 |
| `pending` | 追跡対象に未完了が 1 本でもあれば `"true"`。 |
| `total-duration-seconds` | 追跡 run の最早 start から最遅 end までの wall-clock 秒数。 |
| `comment-id` | 作成または更新したコメントの ID。投稿しなかった場合は空文字列。 |
| `comment-url` | 作成または更新したコメントの HTML URL。投稿しなかった場合は空文字列。 |

## pending 判定の挙動

この Action は `workflow_run: completed` で何度も呼ばれる前提です。

1. `head-sha` の全 run を取得し、name で group する。
2. 追跡対象ごとに `created_at` 最新の run を選ぶ。
3. **1 本でも** `status != "completed"` なら `pending=true` で早期 return し、コメントは投稿しない。
4. **全部** completed になって初めて Markdown を生成し、sticky コメントを更新する。

つまり「workflow_run が 5 回発火しても、コメント書き換えは最後の 1 回だけ」になります。

> 該当 head-sha で **一度も走っていない** workflow は「未実行」として概要に載せ、レポート生成自体はブロックしません（既存 Bash 実装の踏襲）。

## 落とし穴

- **`head-sha` は必ず event payload から取る。** `github.sha` はデフォルトブランチを指してしまいます。
- **fork PR の権限。** GitHub の `GITHUB_TOKEN` は fork PR では read-only なので、`workflow_run` から fork PR にコメントすることはできません。fork チェックでガードするか、別途トークンを使ってください。
- **権限。** `actions: read` は必須。`comment-mode` が `sticky` または `append` のときは `pull-requests: write` も必要です。
- **同名 workflow のリネーム。** name で追跡しているため、PR 途中で workflow をリネームすると古い名前が「未実行」表示になります。
- **同一 workflow の re-run。** 最新 (`created_at` 最大) の run のみを集計対象にします。

## ローカル開発

```bash
pnpm install
pnpm lint
pnpm test
pnpm build      # dist/index.js を再生成（コミット対象）
```

`dist/` をコミットしているのは、GitHub が Action リポジトリ上で `pnpm install` を実行しないためです。CI で `dist/` の差分を検知してビルド忘れを防ぎます。

## ライセンス

MIT
