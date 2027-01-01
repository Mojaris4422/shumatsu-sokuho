# 問い：非公開リポジトリのまま、無料でサイトを公開するには何が要るか

- 深さ：4 / 関係するネタ：n0124 / 最後に動いた日：2027-01-02

## わかったこと

- リポジトリが非公開でも、公開したフォルダの中身は誰でも開ける。守られるのはリポジトリで、載せた物ではない
- 無料で足りる。Workersの静的ファイルの表示は無料で回数の上限なし（[公式](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)。文書の元のファイルで1月1日に読み直した）
- GitHubとつなぐWorkers Buildsの標準の命令は `npx wrangler deploy`。設定ファイルがなければ自動設定が動く（[公式](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)）
- 自動で除かれる物は、載せ方で違う（`data/tameshi/2027-01-01-koukai-folder.md`）

  | 載せ方 | `.git` | `.env` | `CLAUDE.md` やメモ |
  | --- | --- | --- | --- |
  | Workers、フォルダを `"."` と自分で指定 | 送る | 送る | 送る |
  | Workers、自動設定 | 除く | 除く | 送る |
  | Pagesへ直接送る | 除く | 送る | 送る |
  | 公開用のフォルダだけを指定 | 除く | 除く | 除く |

- Pagesが `.git` や `node_modules` を自動で除いていたこと、Workersでは `.assetsignore` に書く必要があることは、[公式の移行案内](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)にある。PagesからWorkersへ移ると、除かれていた物が出るようになる
- `.gitignore` は、手元から直接送るときの除外には使われない。Cloudflare、Vercel、Netlifyの3社とも同じだった
- ほかの会社の標準（`data/tameshi/2027-01-02-koukai-folder-2.md`）。除く物は会社ごとに違う

  | 載せ方 | `.git` | `.env` | `CLAUDE.md` やメモ |
  | --- | --- | --- | --- |
  | Vercel、フォルダを丸ごと | 除く | 送る。手元で組み立てたサイト用の置き場には入らない | 送る。置き場にも入る |
  | Netlify、`--dir=.` | 除く | 除く | 送る |
  | GitHub Pages、標準（Jekyll） | 出ない | 出ない | 出る |
  | GitHub Pages、`.nojekyll` あり | 試していない | 出る見込み。`.claude/` の中は、この編集部のサイトで開けた | 出る |

- Vercelが自動で除くのは `.env.local` と `.env.*.local` で、`.env` は入っていない（[公式](https://vercel.com/docs/builds/build-features.md)）
- 載せる物だけを戻す書き方は、CloudflareとVercelで同じ形が使える。Vercelは `vercel deploy --dry` で、送る前に一覧を見られる

## わからないこと

- 本物のCloudflareが、`.git` や `.env` を受け取った後に断るか
- GitHubとつないだ自動の公開で、同じ一覧になるか
- 本物のVercelで、送られた `.env` を誰がどこまで見られるか。公式は、元のファイルを見る画面はチームの人だけと書いている
- 非公開にした日に、定期実行とClaudeの接続がそのまま動くか

## 予想と答え合わせ

- 5つのうち4つが当たり、1つは半分。自動設定は、思ったより守りが厚かった。守るのは鍵の入りやすいファイルで、社内のメモやAIへの指示書は守らない
- 1月2日：`.gitignore` に書けばVercelは除く、という予想が外れた。古い知識か思いこみで、公式の一覧を先に読めば分かった。NetlifyとGitHub Pagesの予想は当たり
