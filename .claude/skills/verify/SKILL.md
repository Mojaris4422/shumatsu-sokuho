---
name: verify
description: 終末速報の記事とサイトを検証する。記事を書いた後、審査するとき、サイトや tools/ を変えた後、main に入れる前に使う。必須項目の抜け、リンク切れ、スマホ幅の崩れを調べる。
allowed-tools: Bash(node tools/build.mjs *) Bash(node .claude/skills/verify/scripts/verify.mjs *)
---

# verify

リポジトリの一番上で動かす。

1. 審査前の記事を見るとき：`node .claude/skills/verify/scripts/verify.mjs --drafts`
2. 公開する形を見るとき：`node .claude/skills/verify/scripts/verify.mjs`

どちらも先にサイトを作り直してから、次の3つを調べる。

- **必須項目**：記事の項目、審査の記録、用語帳・人物帳の参照、各データの項目
- **リンク**：サイトの中のリンクは全部。このリポジトリのファイルを指すリンクは手元で確かめる。外のリンクは一覧に出す（通信制限のない環境なら `--external` で開いて確かめる）
- **スマホ幅**：360pxと390pxで横にはみ出さないか。押せる場所の高さは足りるか。画像は `.preview/shots/` に出る

## 結果の読み方

- `NG` が1つでもあれば終了コード1。直してからもう一度動かす
- `未確認` は、まだ開いていない外のリンク。**合格ではない**。WebFetchで1件ずつ開き、開けたかどうかを審査の記録の `links` に `{"url", "kekka"}` の形で書く。`kekka` に「開けた」とあるリンクは、次から「未確認」に出ない
- X（x.com）はWebFetchでも開けない。Xの投稿を根拠にするときは、投稿を引用した別の記事を元に並べる
- 最後に `.preview/shots/` の画像を1枚は目で見る。はみ出しがなくても、読みにくいことはある

## これで分からないこと

事実が正しいか、記事が面白いかは調べない。それは審査係が読んで決める（`shiji/shinsa.md`）。
