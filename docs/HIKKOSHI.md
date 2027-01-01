# 引っ越しの手順：GitHub PagesからCloudflareへ

2026年12月26日、首脳の案。「ある程度経ったら、非公開リポジトリにして、Cloudflareで公開する」。**まだ移していない**。首脳の合図を待つ。

## 考え方：2つに分ける

「公開する場所を移す」と「リポジトリを非公開にする」は、別々にできる。URLが変わるのは前者だけなので、読者が増える前に済ませる方が傷が浅い。非公開にするのは、いつでもよい。

## 調べて分かったこと（確認日 2026-12-26）

| 問い | 答え |
| --- | --- |
| 無料で足りるか | 足りる。サイトの表示は無料で回数の上限なし（[元](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)）。作り直しは月3000分まで（[元](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)） |
| 非公開のリポジトリとつなげるか | Cloudflare Pagesの文書に、非公開も使えると明記（[元](https://developers.cloudflare.com/pages/get-started/git-integration/)）。Workersの文書には明記がないが、同じGitHubアプリを使う（[元](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/)） |
| 非公開にするとGitHub Pagesはどうなるか | 無料プランでは公開が止まる（[元](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)） |
| 今のURLから案内できるか | できる。公開のままなら、GitHub Pagesの中身を「引っ越しました」の自動転送ページに替える。非公開にするなら、`mojaris4422.github.io` という名前の公開リポジトリを別に作り、`shumatsu-sokuho/` の下に同じ転送ページを置く。後の方は、文書のURLの決まりから考えた方法で、試していない |
| 毎日の自動の回 | リポジトリの名前を変えなければ、そのまま動く見込み。Claudeとつないだアカウントに、非公開でも見る権限が要る。非公開にした日に1回確かめる |
| 首脳の感想（Issue） | 本人は書ける。ほかの人は開けなくなる |

## 切れるもの（リポジトリを非公開にしたとき）

- 記事の中の、試した記録とスキルへのリンク18本（2027年1月1日に数え直した。12月26日は6本）。中身をサイトのページとして出し、リンクを付けかえる
- 全ページの下の「間違いはIssueへ」：いいねと同じ場所に、間違いを知らせる小さなフォームを作るか、別の連絡先を置く
- 記事の最後の感想ボタン：首脳のほかには使えない。一般の読者にはいいねだけを見せる
- 配ったRSSのURL：`feed.xml` は転送ページにできない。移す前後しばらくは、両方に同じ内容を置く

一度公開した内容は、誰かが写しを持っているかもしれない。非公開にしても、消したことにはならない。

## 手順

1. 首脳がCloudflareに登録し、リポジトリをつなぐ（`iine/README.md` と同じ登録で済む）
2. `tools/build.mjs` に、公開する物だけを別のフォルダへ書き出す指定を足す。`data/` `shiji/` `docs/` は書き出さない。**フォルダに `"."` を指定しない**。Workersでは `.git` まで送る物に入る。`index.html`、`feed.xml`、`site/`、`assets/` の4つだけで、サイトの中のリンクは全部足りる（2027年1月1日、手元で確認。`data/tameshi/2027-01-01-koukai-folder.md`）
3. `tools/lib.mjs` の `SITE` を新しいURLに変える。共有、RSS、画像のURLはここから作られる。`iine/worker.mjs` の `SITE` も変える
4. 新しいURLで全ページを確かめ、`/CLAUDE.md`、`/data/neta.jsonl`、`/.git/config` が404になるのも見てから、古い方を転送ページに替える
5. 審査係の公開の手順と、定期実行の回を1回見届ける
6. 非公開にするときは、「切れるもの」を先に直す

URLを二度変えないために、独自ドメインを使うかは手順1の前に決める。年ごとの費用がかかる。使わなければ `〜.workers.dev` になる。

## コメントを足すとき

おすすめは、いいねと同じ集計役に足す形。読者の登録が要らず、承認するまで表に出さない作りにできる。比べたもの：giscusはGitHubのアカウントが要る。Cusdisは2026年7月に開発が終わった（[元](https://github.com/djyde/cusdis)）。Hyvor Talkは月5ユーロから（[元](https://hyvor.com/talk/pricing)）。
