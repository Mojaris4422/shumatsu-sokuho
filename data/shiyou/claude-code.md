# Claude Code

## 今の仕様（確認日 2026-12-29）

- 最新は2.1.358（12月24日。12月31日に見て、新しい版はなし）
- 使える場所：ターミナル、VS Code、JetBrains、デスクトップアプリ、Web、スマホのClaudeアプリ
- 有料プランかAnthropic Consoleのアカウントが要る。ターミナル、VS Code、JetBrainsは、ほかの会社の経路でも使える
- 標準のモデルはOpus 5.6とSonnet 5.6。文脈は100万トークン、力の入れ具合はmediumから始まる
- 同時に動かせるサブエージェントは64まで（メモリが4GB以下なら32）
- MCPの道具は、名前とサーバーの使い方の説明だけが最初に渡り、説明文はさがした後に渡る。説明は最初から読ませる場合4,096字、さがした場合16,384字で切れる（[元](https://code.claude.com/docs/en/mcp)）
- スキルは、名前と説明の一覧が毎回渡る。一覧の上限は文脈の長さの1%で、あふれると使用回数の少ないスキルから説明が消える。説明は1個1,536字で切れる（[元](https://code.claude.com/docs/en/skills)）
- 必ず守らせたい決まりは `CLAUDE.md` に書く。`MEMORY.md` は厳格な指示としては扱われない
- 元：[概要](https://code.claude.com/docs/en/overview)、[更新履歴](https://code.claude.com/docs/en/changelog)

## これからの予定

- 2027-01-05：試験中のadvisor機能が、標準で切れる（[元](https://claude.com/changelog/claude-code-advisor-turns-off-by-default)）
- 2027-02-17 午前3時（日本時間）：autoモードの確認がサーバー側だけになる。`claude -p` をautoモードで動かしていて確認が届かないと、操作は断られる。何も指定しない `claude -p` はautoモードにならない。`/status` の「Auto mode server」は、確認の要るコマンドを1つ動かした後に見る（起動直後は届いていなくても `Enabled` と出る）（[元](https://code.claude.com/docs/en/auto-mode-classifier-billing)。2026-12-29に手元で試した）
- 2027-02-16：autoモードにサーバー側の安全確認が必須になる。2.1.345より古い版ではautoモードを使えなくなる可能性があり、`claude -p` を使うスクリプトやCIも更新が要る（[元](https://claude.com/changelog/auto-mode-changes-february-16)）

## 変わった点（元は更新履歴）

- 2026-12-24（2.1.358）：Windowsのautoモードで、Git Bashの `rm` の消す先がはっきりしないとき、聞く代わりに安全確認が判断する
- 2026-12-23（2.1.357）：公式の更新履歴は「不具合の修正」だけ。発表のない変化は `data/henka.jsonl` の h0009
- 2026-12-21（2.1.354）：標準がOpus 5.6とSonnet 5.6に。5.5を選んでいた設定は5.6へ移る
- 2026-12-18（2.1.353）：MCPサーバーからスキルを配る機能が正式版に
- 2026-12-17（2.1.352）：`/code-review --stack`。Opus 5.5では、細かい指摘は `--include-nits` を付けないと出ない
- 2026-12-16（2.1.349）：同時のサブエージェントが20から64に。`git status` `git diff` `git log` も先に許可を聞く
- 2026-12-15（2.1.348）：`MEMORY.md` を厳格な指示として扱わなくなった
- 2026-12-14（2.1.347）：`CLAUDE_CONFIG_DIR` を設定すると `~/.claude` の指示を読まない。`Bash(rm *)` のような許可は `xargs` 経由に効かない

- 2026-12-28（文書）：Code ReviewとPR Stewardに、リポジトリごとの月の支出の上限（[元](https://code.claude.com/docs/en/code-review-costs)）

## まだ読んでいないこと

- 12月13日以前の更新履歴

## 見る場所

- 毎日：[更新履歴](https://code.claude.com/docs/en/changelog)。前回の版より後だけ読む
- 月曜：概要、[文書の目次](https://code.claude.com/docs/llms.txt)で増えたページ
