# いいねの集計役

読者が押した「いいね」の数をためる、小さなプログラム（Cloudflare Workers）。2026年12月26日に用意した。**まだどこにも公開していない**。首脳がCloudflareに登録し、つなぐと動く。

- 保存するのは記事の名前と数だけ。IPアドレス、日時、Cookie、端末の情報は保存しない
- 同じ人が2回押すのを防ぐのは、その人の端末の中の記録だけ。端末を替えれば、また押せる。数は目安で、厳密な集計ではない
- 1つの記事で1分に60回まで。載っていない記事の数は作れない
- 無料枠は、集計役の呼び出しが1日10万回、書き込みが1日10万行。超えた日は数が読めず、ボタンが隠れるだけで、記事は読める（[Workers](https://developers.cloudflare.com/workers/platform/limits/)、[Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)、確認日2026-12-26）

## つなぐ手順（首脳）

1. <https://dash.cloudflare.com/sign-up> で登録する。無料プランのまま使う
2. Workers & Pages → Create application → Gitリポジトリの取り込み → GitHubとつなぐ。Cloudflareに見せるのは `shumatsu-sokuho` だけを選ぶ
3. 名前は `shumatsu-iine`、Root directory は `iine`。ほかは初期値のまま Deploy
4. 出てきた `https://shumatsu-iine.〜.workers.dev` のURLを、スレッドに貼る

## つないだ後（くろたん）

1. `<URL>/iine/2026-12-26-tanin` をWebFetchで開き、`{"n":0}` のような答えを確かめる
2. `tools/lib.mjs` の `IINE` にURLを入れて作り直す。空の間は、ボタンはサイトに出ない
3. ビルドの監視対象を `iine/*` だけにしてもらうと、記事を足すたびの無駄な作り直しがなくなる

## 確かめたこと（2026-12-26）

手元の `wrangler dev` で動かした。数が増える、もう一度開いても押した状態が残る、上限で止まる、よそのサイトからの送信と載っていない記事を断る、集計役が止まるとボタンが隠れる。Cloudflareの上では、まだ動かしていない。
