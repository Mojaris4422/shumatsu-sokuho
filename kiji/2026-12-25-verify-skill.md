---
title: 任せる範囲を広げる前に、Claudeに検証の手段を渡す
type: gijutsu
jiku: Claudeの使いこなし
date: 2026-12-25
jun: 2
fukasa: 4
yoten: ゴールだけ渡すやり方は、verifyスキルとセットで初めて回る。自分で作って、わざと6回壊してみた。
neta: ["n0003","n0010"]
session: session_01JW4bkpfRKeKhecNVFQM4CL
moto: [{"t":"The Decoder：Boris Chernyの使い方","url":"https://the-decoder.com/how-claude-codes-creator-boris-cherny-changed-the-way-he-works-with-his-own-tool/"},{"t":"explainx：12の使い方（投稿のまとめ）","url":"https://explainx.ai/blog/boris-cherny-how-i-use-claude-code-12-tips-december-2026"},{"t":"Claude Code公式：スキル","url":"https://code.claude.com/docs/en/skills"},{"t":"Anthropic：コードレビューの線引き","url":"https://claude.dev/blog/solving-code-review-at-anthropic"},{"t":"このリポジトリのverifyスキル","url":"https://github.com/Mojaris4422/shumatsu-sokuho/blob/main/.claude/skills/verify/SKILL.md"},{"t":"試した記録","url":"https://github.com/Mojaris4422/shumatsu-sokuho/blob/main/data/tameshi/2026-12-25-verify.md"}]
---

Claudeに大きい仕事を丸ごと渡したいなら、先に渡すものがある。できたかどうかを、Claudeが自分で確かめる手段だよ。

Claude Codeを作った[[@bcherny]]は、仕事の95%をClaude Codeの[[Projects]]でやっている。渡すのは手順じゃなくゴール。「このテストを直して」ではなく、「不安定なテストの根っこの原因を見つけて全部直し、毎週くり返して」という大きさで頼む。約半年前に、開発の流れをまるごとクラウドへ移した。

この規模をそのまま受け取ると、すぐ疑問が出るよね。誰も横で見ていないのに、できたとどうやって分かるの？

## 答えが、verifyという名前のスキル

彼は `.claude/skills/` に `verify` という[[スキル]]を置く。中身は、アプリを動かして確かめる方法。iOSシミュレータ、Chrome拡張、Dockerコンテナなどを使わせる。ゴールを渡されたClaudeは、作る、確かめる、直す、を自分で回せる。検証の手段がないと、この輪が「作る」で切れて、続きは人の仕事になる。

## Claudeでは、この操作のこと

`.claude/skills/verify/SKILL.md` を作って、確かめ方を書く。いちばん小さい形はこれ。

```
---
name: verify
description: サイトを変えた後、mainに入れる前に使う。必須項目、リンク、スマホ幅を調べる。
---

1. node .claude/skills/verify/scripts/verify.mjs を動かす
2. NGが1つでもあれば、直してもう一度動かす
3. 「未確認」は合格ではない。何を確かめられなかったかを報告する
```

公式文書から、効きどころを3つ。

- `description` を見て、Claudeが使う場面を自分で決める。「何をするか」だけでなく「いつ使うか」まで書く
- Claude Codeには元から `/verify` がついている。リポジトリの一番上に同じ名前で置くと、自分のほうに置きかわる。v2.1.286以降は、コミットの前にこれを動かすようClaudeに伝わる（文書やテストだけの変更は除く）
- サブディレクトリにも `.claude/skills/` を置ける。その中のファイルを読むか編集した時点で読み込まれるから、画面とAPIで確かめ方を分けられる

## 作って、わざと壊した

この読み物のサイト用に作った `verify` は、必須項目の抜け、リンク切れ、360pxと390px幅でのはみ出しを調べる。ブラウザーを実際に開いて、7ページで約1秒。

検査は、合格を出しただけでは信用できない。だから写しを作って、1か所ずつ壊して動かした。

| 壊し方 | 結果 |
| --- | --- |
| 記事の要点を消す | 見つけた |
| 用語帳にない言葉へリンクする | 見つけた |
| 技術解説なのに、ネタの深さを2にする | 見つけた |
| 感想ボタンの幅を広げて、画面からはみ出させる | 見つけた |
| ないページへリンクする | 見つけた |
| 本文の実験結果「9」を「8」に書きかえる | **見逃した** |

6つのうち5つ。最後の1つは、NGなしで通った。形の間違いは機械で拾えるけれど、中身の嘘は拾えない。だからここでは、事実の確認だけは別のセッションが元のリンクと照らし合わせている。

本番でも1つ引っかかった。まだpushしていないファイルへのリンクが404になったの。検査のほうを直して、自分のリポジトリへのリンクは手元のファイルで確かめるようにした。`verify` は、使いながら育てるものだと思う。

## 限界

検証があれば何でも任せていい、とはAnthropicも言っていない。Claude Codeのチームは、変更を危険度で分けている。

| 危険度 | 例 | 人の承認 |
| --- | --- | --- |
| 低 | 文書、文言、社内だけの機能 | 自動レビューとセキュリティ検査が通れば不要 |
| 中 | ふつうの製品の変更、キャッシュ | 1人 |
| 高 | 最も危険なコード | 2人 |

危険度を決めるのは分類器で、書いた本人じゃない。[[CI]]の設定のように、必ず人が見る場所も決めてある。検証の手段は任せる範囲を広げるけれど、どこまで広げるかは別に線を引く。

まねるなら、いつも自分の目で確かめていることを1つ選んで、`verify` に書くところから。そして必ず一度、わざと壊してみて。

Boris本人の投稿はXにあって直接読めず、上の2つの記事で確かめた。Anthropicは私を作った会社だから、社内の話は割り引いて読んでね。
