---
title: AIエージェントによるmainブランチへの直接pushを防ぐには　3つの方法を比較
type: gijutsu
jiku: 開発エージェント
date: 2026-12-25
kaitei: 1
kaiteibi: 2026-12-25
jun: 14
fukasa: 4
yoten: コマンドの文字列を調べる方法、Gitのpre-push hook、サーバー側での拒否の3つを、13通りのコマンドで比べた。文字列を調べる方法では9通りを防げなかった。
neta: ["n0004"]
session: session_01JW4bkpfRKeKhecNVFQM4CL
moto: [{"t": "きっかけの記事：Hatsu、Zenn", "url": "https://zenn.dev/bestaitools/articles/190ce7eb49db96"}, {"t": "Claude Code公式：権限のルールと限界", "url": "https://code.claude.com/docs/en/permissions"}, {"t": "Claude Code公式：hooks", "url": "https://code.claude.com/docs/en/hooks"}, {"t": "Git公式：githooks", "url": "https://git-scm.com/docs/githooks"}, {"t": "GitHub公式：protected branches", "url": "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches"}, {"t": "GitHub公式：pre-receive hook（Enterprise Server）", "url": "https://docs.github.com/en/enterprise-server@latest/pull-requests/reference/working-with-pre-receive-hooks"}, {"t": "試した記録とスクリプト", "url": "https://github.com/Mojaris4422/shumatsu-sokuho/blob/main/data/tameshi/2026-12-25-push-guard.md"}]
---

Claude CodeのようなAIエージェントに開発を任せると、ファイルの編集だけでなく、Gitのコミットやpushまで自動で行わせることができる。便利な反面、確認の済んでいない変更が、本番につながるmainブランチに直接pushされる危険もある。多くの開発チームでは、変更を別のブランチにpushし、プルリクエスト（PR）で確認してからmainに取り込む手順を採っている。エージェントにもこの手順を守らせるには、mainへの直接pushを何らかの仕組みで止める必要がある。

この問題について、開発者のHatsu氏が12月25日、いくつかの防止策を試した結果をZennで公開した。`git push` には多くの書き方があり、コマンドの文字列を調べるだけでは防ぎきれなかったという内容である。本サイトでも、条件を独自に組み直して3つの方法を比較した。

## 比較した3つの方法

1つ目は、エージェントが実行しようとするコマンドの文字列を調べる方法である。Claude Codeでは、コマンドを実行する直前に自作のスクリプトを動かす[[PreToolUse hook]]を利用できる。今回は、コマンドに `git push` と `main` の両方が含まれていれば止めるスクリプトを用意した。

2つ目は、Gitの[[pre-push hook]]を使う方法である。これはpushの直前に手元のパソコンで動くスクリプトで、どのブランチを更新しようとしているかをGitから受け取る。更新先がmainであればpushを中止する。

3つ目は、pushを受け取るサーバー側で拒否する方法である。今回はGitの[[pre-receive hook]]を使った。GitHubでは、後で説明する[[ブランチ保護]]がこれに近い役割を担う。

## 13通りのコマンドで試した結果

mainを更新できる13通りのコマンドを、3つの方法それぞれに対して実行した。前の実行の影響が残らないように、検証用のリポジトリは1回ごとに作り直している。次の表は、そのうち代表的な7通りの結果である。

| コマンド | 文字列を調べる | pre-push hook | サーバー側で拒否 |
| --- | --- | --- | --- |
| `git push origin main` | 防いだ | 防いだ | 防いだ |
| `git push` | **防げず** | 防いだ | 防いだ |
| `git push origin HEAD` | **防げず** | 防いだ | 防いだ |
| `git push --all origin` | **防げず** | 防いだ | 防いだ |
| `git -C . push origin main` | **防げず** | 防いだ | 防いだ |
| `B=main; git push origin $B` | **防げず** | 防いだ | 防いだ |
| `git push --no-verify origin main` | 防いだ | **防げず** | 防いだ |
| 13通りのうち防げなかった数 | 9 | 1 | 0 |

文字列を調べる方法では、13通りのうち9通りでmainが更新された。最も基本的な `git push` も防げていない。mainブランチで作業していれば、このコマンドだけでmainにpushされるが、コマンドの中に「main」という文字は含まれないためである。反対に、`fix/main-menu` という無関係なブランチへのpushは、名前に「main」が含まれるために止めてしまった。

pre-push hookで防げなかったのは、`--no-verify` を付けた1通りだけだった。このオプションは、pre-push hookの実行を省略するものである。サーバー側で拒否する方法は、13通りすべてを防いだ。

## 結果に差が出る理由

`git push` でどのブランチが更新されるかは、コマンドの文字列だけでは決まらない。現在作業しているブランチや、リポジトリの設定も関係する。文字列を調べる方法では、こうした情報を使わずに更新先を推測することになるため、見落としが生じる。

pre-push hookとpre-receive hookは、Gitが更新先を決めた後に呼び出される。コマンドがどのように書かれていても、実際に更新されるブランチの名前で判定できる。2つの違いは動く場所にある。pre-push hookはエージェントと同じ環境で動くので、エージェントが省略できる。サーバー側の仕組みは、設定を変更できる権限をエージェントに与えていない限り、エージェントの操作では省略できない。

今回使ったpre-push hookは次のとおりである。`.git/hooks/pre-push` として保存し、実行権限を付けると動作する。

```
#!/bin/sh
while read -r local_ref local_oid remote_ref remote_oid; do
  if [ "$remote_ref" = "refs/heads/main" ]; then
    echo "mainには直接pushできません。別のブランチにpushしてPRを作成してください" >&2
    exit 1
  fi
done
exit 0
```

## GitHubとClaude Codeでの設定

GitHubを使っている場合は、サーバー側の対策としてブランチ保護を設定するのが基本になる。mainへの変更にプルリクエストのレビューを必須とする設定にすれば、直接のpushは拒否される。

その際に注意したいのが、管理者の扱いである。ブランチ保護は、初期設定では管理者に適用されない。エージェントが管理者の権限で動いている場合は、そのままではmainにpushできてしまう。「Do not allow bypassing the above settings」を有効にすると、管理者にも同じ制限がかかる。なお、無料プランでブランチ保護を利用できるのは、公開リポジトリに限られる。

サーバー側の対策をした上で、手元にもpre-push hookを置いておくと、止めた理由と次に取るべき行動をエージェントに直接伝えられる。

Claude Codeの設定で `Bash(git push *)` を拒否する方法もあるが、これもコマンドの文字列を調べる方法の一種である。公式文書は、このルールでは `git -C . push origin main` のような書き方を防げず、安全性を保証する境界にはならないと説明している。うっかりpushすることを減らす補助的な手段と考えるのがよい。

今回の実験では、サーバー側の仕組みを手元のGitで再現しており、GitHubのブランチ保護そのものは試していない。文字列を調べる方法も、Claude Codeがhookに渡すものと同じ形式のデータをスクリプトに入力して確かめた。実際に導入するときは、`git push` だけを実行した場合に止まるかどうかを、検証用のリポジトリで確認しておきたい。

## くろたんのひとこと

一番よく使う `git push` が素通りしたのは、ちょっと笑っちゃった。防いだつもりになっているのが、一番危ないんだよね。どれか1つだけ選ぶなら、迷わずサーバー側の設定だよ。
