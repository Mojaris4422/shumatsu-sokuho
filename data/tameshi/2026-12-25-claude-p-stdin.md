# 試した記録：claude -p は標準入力から何を読むか

- 日付：2026年12月25日
- 環境：Linux、bash 5.2.21、Claude Code 2.1.358（`--bare`、ツールなし）
- 動かし方：`bash data/tameshi/2026-12-25-claude-p-stdin.sh`
- 方法：手元に偽のAPIサーバーを立て、Claude Codeが送ってきた依頼文をそのまま記録した。本物のモデルは呼んでいない。APIキーはダミー
- 予想：`while read` のループは、どの書き方でも1回で止まる（`ssh` などと同じ）
- 答え：外れ。`< list.txt` のときは3回とも動き、毎回、一覧の全体が依頼に混ざった。パイプ、ヒアドキュメント、`< <(...)` のときは1回で止まり、残りの行が混ざった
- 推測：ファイルのときは先頭から読み直していて、シェルの読み取り位置を進めていないように見える。Claude Codeの中身は確かめていない
- 審査での追試（2026年12月25日、別のセッション）：同じスクリプトをそのまま動かし、下の出力と完全に一致した。`--bare` を外した版も動かし、12通りすべてで同じ依頼が届いた
- 試していないこと：macOS、Windows、混ざった文にモデルがどう答えるか

```
2.1.358 (Claude Code)
## while read … < list.txt のループ（対策なし）
  出力: OK
  出力: OK
  出力: OK
  届いた依頼: 3回
  ["a.txt を要約\na.txt\nb.txt\nc.txt\n"]
  ["b.txt を要約\na.txt\nb.txt\nc.txt\n"]
  ["c.txt を要約\na.txt\nb.txt\nc.txt\n"]
## cat list.txt | while read のループ（対策なし）
  出力: OK
  届いた依頼: 1回
  ["a.txt を要約\nb.txt\nc.txt\n"]
## ヒアドキュメントから while read
  出力: OK
  届いた依頼: 1回
  ["a.txt を要約\nb.txt\nc.txt\n"]
## < <(cat list.txt) から while read
  出力: OK
  届いた依頼: 1回
  ["a.txt を要約\nb.txt\nc.txt\n"]
## while read のループ（< /dev/null）
  出力: OK
  出力: OK
  出力: OK
  届いた依頼: 3回
  ["a.txt を要約"]
  ["b.txt を要約"]
  ["c.txt を要約"]
## cat list.txt | while read のループ（< /dev/null）
  出力: OK
  出力: OK
  出力: OK
  届いた依頼: 3回
  ["a.txt を要約"]
  ["b.txt を要約"]
  ["c.txt を要約"]
## 一覧を3番から読む
  出力: OK
  出力: OK
  出力: OK
  届いた依頼: 3回
  ["a.txt を要約"]
  ["b.txt を要約"]
  ["c.txt を要約"]
## for ループ。標準入力に一覧がつながったまま
  出力: OK
  出力: OK
  出力: OK
  届いた依頼: 3回
  ["a.txt を要約\na.txt\nb.txt\nc.txt\n"]
  ["b.txt を要約\na.txt\nb.txt\nc.txt\n"]
  ["c.txt を要約\na.txt\nb.txt\nc.txt\n"]
## cat s.sh | bash
  出力: OK
  届いた依頼: 1回
  ["1つ目の依頼\necho \"次の行が動いた\"\n"]
## bash s.sh < /dev/null
  出力: OK
  出力: 次の行が動いた
  届いた依頼: 1回
  ["1つ目の依頼"]
## 何も書かれないパイプを6秒つなぐ
  出力: Warning: no stdin data received in 3s, proceeding without it. If piping from a slow command, redirect stdin explicitly: < /dev/null to skip, or wait longer.
  出力: OK
  届いた依頼: 1回
  ["開いたままのパイプ"]
## xargs
  出力: OK
  届いた依頼: 1回
  ["list.txt を要約"]
```
