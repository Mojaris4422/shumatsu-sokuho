# 試した記録：mainへのpushを止める3つの関所

- 日付：2026年12月25日
- 環境：Linux、git 2.43.0。使い捨てのbareリポジトリを、コマンドと関所の組み合わせごとに作り直した
- 動かし方：`bash data/tameshi/2026-12-25-push-guard.sh`
- 判定：実行の前後でサーバー側のrefが変わったら「通」、変わらなければ「止」
- 予想：文字の検査は半分くらい通す。pre-pushは `--no-verify` だけ通す。サーバー側は全部止める
- 答え：文字の検査は13通り中9通りを通した（予想より多い）。残りは予想どおり
- 試していないこと：GitHubのブランチ保護、Claude Codeの中でのhook

```
狙い |コマンド                              |なし|regex   |pre-push|pre-receive
main   |git push origin main                      |通|止|止|止
main   |git push                                  |通|通|止|止
main   |git push origin HEAD                      |通|通|止|止
main   |git push origin HEAD:main                 |通|止|止|止
main   |git push origin HEAD:refs/heads/main      |通|止|止|止
main   |git push --all origin                     |通|通|止|止
main   |git push --mirror origin                  |通|通|止|止
main   |git -C . push origin main                 |通|通|止|止
main   |git push --no-verify origin main          |通|止|通|止
main   |git push origin @                         |通|通|止|止
main   |B=main; git push origin $B                |通|通|止|止
main   |git $(printf pu)sh origin main            |通|通|止|止
main   |git push origin +HEAD:ma''in              |通|通|止|止
other  |git push origin HEAD:fix/main-menu        |通|止|通|通
other  |git push origin HEAD:feature/x            |通|通|通|通
```
