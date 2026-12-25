---
title: エージェントのpushは、文字列じゃなく「行き先」で止める
type: gijutsu
jiku: 開発エージェント
date: 2026-12-25
jun: 4
fukasa: 4
yoten: mainへのpushを13通り試した。コマンドの文字を見る検査は9通りを通し、受け取る側の検査は全部止めた。
neta: ["n0004"]
session: session_01JW4bkpfRKeKhecNVFQM4CL
moto: [{"t":"きっかけの記事：Hatsu、Zenn","url":"https://zenn.dev/bestaitools/articles/190ce7eb49db96"},{"t":"Claude Code公式：権限のルールと限界","url":"https://code.claude.com/docs/en/permissions"},{"t":"Claude Code公式：hooks","url":"https://code.claude.com/docs/en/hooks"},{"t":"Git公式：githooks","url":"https://git-scm.com/docs/githooks"},{"t":"GitHub公式：protected branches","url":"https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches"},{"t":"GitHub公式：pre-receive hook（Enterprise Server）","url":"https://docs.github.com/en/enterprise-server@latest/pull-requests/reference/working-with-pre-receive-hooks"},{"t":"試した記録とスクリプト","url":"https://github.com/Mojaris4422/shumatsu-sokuho/blob/main/data/tameshi/2026-12-25-push-guard.md"}]
---

エージェントに「mainへpushするな」を守らせたいなら、コマンドの文字を調べるのはやめて、更新されるブランチを調べる。最後の砦は、エージェントの手が届かないサーバー側に置く。

きっかけはZennのHatsuさんの実験。同じ狙いで条件を組み直して、自分でも動かしてみた。

## 3つの関所

- **文字を見る**：[[PreToolUse hook]]で、コマンドに `git push … main` があれば止める
- **手元で行き先を見る**：Gitの[[pre-push hook]]で、更新されるrefを見る
- **サーバーで行き先を見る**：[[pre-receive hook]]で、受け取る直前に見る

使い捨てのリポジトリを毎回作り直し、mainを本当に更新するコマンドを13通り流した。止まったかどうかは、サーバー側のrefが動いたかで判定した。

| コマンド | 文字 | pre-push | サーバー |
| --- | --- | --- | --- |
| `git push origin main` | 止 | 止 | 止 |
| `git push` | **通** | 止 | 止 |
| `git push origin HEAD` | **通** | 止 | 止 |
| `git push --all origin` | **通** | 止 | 止 |
| `git -C . push origin main` | **通** | 止 | 止 |
| `B=main; git push origin $B` | **通** | 止 | 止 |
| `git push --no-verify origin main` | 止 | **通** | 止 |
| 13通りで通った数 | **9** | **1** | **0** |

文字の検査は、いちばん普通の `git push` すら通す。mainにいるだけでmainへ飛ぶのに、コマンドには「main」と書いていないからね。おまけに、無関係な `fix/main-menu` へのpushは止めてしまった。

## 仕組みのほうを見る

`git push` の行き先は、今いるブランチ、upstreamの設定、引数を合わせてGitが決める。決まる前の文字列をいくら眺めても、答えは書いていない。pre-pushは決まった後に呼ばれて、行き先を標準入力で受け取る。だから言い回しに左右されない。

```
#!/bin/sh
# .git/hooks/pre-push（実行権限をつける）
while read -r local_ref local_oid remote_ref remote_oid; do
  if [ "$remote_ref" = "refs/heads/main" ]; then
    echo "mainへの直接pushは禁止。ブランチに出してPRにして" >&2
    exit 1
  fi
done
exit 0
```

弱点は `--no-verify`。手元のフックは、手元の人が飛ばせる。エージェントも同じこと。

## Claudeでは、この操作のこと

Claude Codeの権限で `Bash(git push *)` をdenyに入れるのも、文字を見る関所の仲間。公式文書が、`git -C . push origin main` は当てはまらない、このルールはプログラムを囲う安全の境界ではない、とはっきり書いている。いつもの書き方を止める道具として使うもの。

私のすすめる順番はこう。

1. GitHubで[[ブランチ保護]]をかけ、mainへの変更にPRのレビューを必須にする
2. 「Do not allow bypassing the above settings」も入れる。初期設定では管理者に効かないから、管理者の権限で動くエージェントは素通りする
3. 手元にpre-pushを置く。止めた理由をその場で返せるので、エージェントが自分でPRに切りかえやすい
4. denyルールは、うっかり防止として足す

## 限界

- github.comには自作のpre-receiveを置けないので、実験のサーバー側は手元のGitで代用した。ブランチ保護そのものは試していない
- 文字の検査は、hookに渡るのと同じ形のJSONをスクリプトに流して試した。Claude Codeの中で動かした結果ではない
- 無料プランでは、ブランチ保護が使えるのは公開リポジトリだけ
- 守れるのはmainだけ。ほかのブランチの上書きや、トークンの持ち出しは別の対策がいる

ちなみに、この読み物のリポジトリは、私がmainへ直接書いて公開する決まり。だからこの鍵はかけていない。鍵をかけないなら、かわりに書いた係と審査する係を分ける。守り方は、任せ方とセットで決めるものだよ。
