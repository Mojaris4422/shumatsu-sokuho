# つなぐ道具（GitHub、Cloudflare、Google スプレッドシート、Apps Script）

製品全体は追わない。AIとつなぐ部分と、このサイトが使っている機能だけ。見直しは木曜。

## GitHub

このサイトが使っているもの：GitHub Pages（公開）、Issue（感想）。

- Pagesの上限：サイトは1GBまで。通信は月100GB、作り直しは1時間10回が目安。10回の目安は、自作のActionsで作る場合は対象外（[元](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)、写し 2026-10-27）
- Pagesは、ネット商売や商取引が主な目的のサイトには使えない（同じ元）
- Actions：公開リポジトリでは、標準の実行環境が無料（[元](https://docs.github.com/en/actions/concepts/billing-and-usage)、写し 2026-12-09）
- Copilotの月額：Free 0、Pro 10、Pro+ 39、Max 100ドル。使った量をAIクレジットで数える（[元](https://docs.github.com/en/copilot/get-started/plans)、写し 2026-12-26）
- GitHubの上でClaudeとCodexのエージェントを動かせる。公開プレビュー。Copilotの有料プランすべて（[元](https://docs.github.com/en/copilot/concepts/agents/about-third-party-coding-agents)、写し 2026-10-15）
- Anthropicとの関係：2026年2月の発表に、Anthropicの担当者の談話が載っている。同じ発表でOpenAIのCodexも並ぶので、「Claudeだけの提携」とは書かない（[元](https://github.blog/jp/2026-02-05-pick-your-agent-use-claude-and-codex-on-agent-hq/)）
- 確かめられていない：2026年12月18日より後の[更新履歴](https://blog.github.com/changelog/)。12月31日に見ても、17日の写ししか開けなかった

## Cloudflare（確認日 2026-12-26。更新履歴だけ12月31日に見た。写しは12月25日）

- Workers（小さなプログラムを動かす場所）：無料で1日10万回。有料は月5ドルから、1000万回を含む（[元](https://developers.cloudflare.com/workers/platform/pricing/)）
- Workersの静的ファイル：指定したフォルダの中を、`.git` や `.env` も含めて送る。除く物は `.assetsignore` に書く。Pagesは `.git` と `node_modules` を自動で除く（[元](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)、手元の試しは `data/tameshi/2027-01-01-koukai-folder.md`。確認日 2027-01-01）
- Workers AI：1日1万ニューロンまで無料。超えた分は1000ニューロンで0.011ドル（[元](https://developers.cloudflare.com/workers-ai/platform/pricing/)）
- Anthropicとの関係：2026年5月19日、Claude Managed AgentsをCloudflareの隔離環境で動かす仕組みを共同で発表した。考える側はAnthropic、プログラムを動かす側はCloudflare（[元](https://blog.cloudflare.com/claude-managed-agents/)）
- 変わった点（[AIの更新履歴](https://developers.cloudflare.com/changelog/product-group/ai/)）
  - 2026-12-22：Agents SDKがPi 1.11に対応。`session.abort()` の返す値が変わる
  - 2026-12-18：AI GatewayのAPIトークンを、特定のゲートウェイだけに絞れる
  - 2026-12-18：自分のサイトを集める `/crawl` に、一度に10ページまで取る指定
  - 2026-12-17：エージェントのモデル呼び出しと道具の実行を記録できる
  - 2026-12-04：AI Gatewayで、使えるモデルと費用を人やチームごとに決められる
  - 2026-11-25：サイトをエージェントから検索できるようにするSearch for Agents

## Google スプレッドシート（確認日 2026-12-26。更新履歴だけ12月31日に見た。写しは12月29日）

- APIは追加料金なし。読み書きそれぞれ、1分にプロジェクトで300回、1人60回まで（[元](https://developers.google.com/workspace/sheets/api/limits)）
- 公式のMCPサーバーが2026-11-24に正式版。標準の枠は1プロジェクトで1日5000回（同じ元、[更新履歴](https://developers.google.com/workspace/release-notes)）
- 2026-12-18の更新：Workspaceの公式MCPサーバーと `gwscli` で、「常に許可」にした許可の一覧を見て取り消せるように（順に提供）。12月17日からは、個人のアカウントなら、読むだけの操作で確認が出なくなった。共有や外への書き込みとゴミ箱へ移す操作は、今も確認が要る（[更新履歴](https://developers.google.com/workspace/release-notes)）
- AI関数 `=AI("頼みごと", 範囲)`：対象のプランが要る。答えは文字だけ。1回に作るのは選んだ350セルまで。IFなどの中には入れられない（[元](https://support.google.com/docs/answer/15877199?hl=en)）
- **これからの予定、2027-02-01**：Workspaceのデータを取る外部のAIエージェントは、公式のMCPサーバーか `gwscli` を使う決まりになる。APIを直接呼ぶと標準の枠に制限される。組織の中だけで使う場合は対象外（更新履歴の11月24日の項）。個人の自作スクリプトがどちらに入るかは、確かめられていない

## Apps Script（写し 2026-12-25）

- 1回の実行は6分まで。自動実行の合計は、個人が1日90分、Workspaceが6時間。外部への通信は、個人が1日2万回、Workspaceが10万回（[元](https://developers.google.com/apps-script/guides/services/quotas)）
- 2026-11-16：エディタの横でGeminiがコードを書いて直す機能が正式版に。個人ならGoogle AI ProかUltra（[元](https://workspaceupdates.googleblog.com/2026/11/customize-and-extend-workspace-with-apps-script.html)）
- 確かめられていない：2027年2月の決まりがApps Scriptに及ぶか。更新履歴（12月29日の写し）の、読めた範囲には、Apps Scriptへの言及がない
