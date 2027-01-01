# 非公開リポジトリのサイトをCloudflareに載せるとき、余計なファイルまで出ないか

- 日付：2027-01-01、夜の回 / 環境：Linux、Node 22.24.0、wrangler 4.177.0（12月22日の版）
- 渡し方：Cloudflareにはつないでいない。手元ににせのAPIを立て、wranglerが「送る」と申告したファイルの一覧を集めた。ファイルの中身は全部作り物
- スクリプト：`2027-01-01-koukai-folder.mjs`。使い方は先頭に書いた

## 予想と結果（予想は試す前に書いた）

| 予想 | 結果 |
| --- | --- |
| Workersで `assets.directory` を `"."` にすると、`.git` も `.env` も送る | 当たり。`node_modules`、`.npmrc`、`wrangler.jsonc`、一時フォルダ `.wrangler` も送った。出力に警告はなかった |
| Pagesへの直接の送信は、`.git` と `node_modules` を自動で除き、`.env` は送る | 当たり。`.npmrc` と `.dev.vars` も送った |
| 設定ファイルなしの `wrangler deploy` は、`index.html` のあるフォルダを丸ごと選ぶ | 半分当たり。`"."` を選ぶが、`.assetsignore` を自分で作り、`.env*`、`.dev.vars*`、`.git`、`.npmrc`、`node_modules` を除いた。`CLAUDE.md`、`data/`、`docs/`、`.claude/settings.json`、`himitsu/kokyaku.csv` は送った |
| `.gitignore` に書いても、送る物からは除かれない | 当たり。`.gitignore` にある `himitsu/` は、WorkersでもPagesでも送られた |
| 公開用のフォルダだけを指定すれば、余計な物は0 | 当たり。3ファイルだけ |

ほかに分かったこと：

- Pagesへの直接の送信では `.assetsignore` が効かない。`.env` と書いても送り、`.assetsignore` そのものも送った（P2）
- 手で書いた `.assetsignore` に `.env` だけを書いても、`.git` は送られる（W3）
- 画面に出る「Read 2914 files」は、除く前の数だった。申告したのは13個。`--dry-run` もこの数だけで、ファイルの名前は出なかった。画面の数では、何が出るか分からない
- `wrangler dev` で手元に立てたサイトでは、`/.env` `/.git/config` `/CLAUDE.md` が全部200で開けた

## 勧める直し方と結果

1. 公開する物だけを別のフォルダに置き、そこを指定する：W5とP3。どちらも3ファイルだけ
2. フォルダを分けられないWorkersでは、`.assetsignore` で全部を除き、載せる物だけを戻す：W6。3ファイルだけ

        /*
        !/index.html
        !/feed.xml
        !/site

3. この編集部のリポジトリの写しに、2の形へ `!/assets` を足して `wrangler dev` で開いた。`index.html`、`feed.xml`、`site/`、`assets/` の84ファイルは全部200、`data/`、`shiji/`、`docs/`、`kiji/`、`.claude/` などの300ファイルは全部404
4. 載せた後に見る物：自分のサイトの `/.git/config`、`/.env`、`/CLAUDE.md` を開いて404になるか。手元のサイトでは、除いた物は404、除いていない物は200と分かれた

## 集めた一覧

## W1 Workers、ルートを指定、除外なし
終了コード 1
送った物 24：.DS_Store、.claude/settings.json、.dev.vars、.env、.env.local、.git/HEAD、.git/config、.github/workflows/a.yml、.gitignore、.npmrc、.wrangler/tmp/bundle-Py1vbY.pid、.wrangler/tmp/deploy-JP0idU.pid、.wrangler/tmp/deploy-JP0idU/no-op-worker.js、.wrangler/tmp/deploy-JP0idU/no-op-worker.js.map、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、node_modules/p/index.js、package.json、site/a.html、wrangler.jsonc
除かれた物：functions/api.js
警告：なし
## W3 W1に .assetsignore（.env だけ書く）
終了コード 1
送った物 23：.DS_Store、.claude/settings.json、.dev.vars、.env.local、.git/HEAD、.git/config、.github/workflows/a.yml、.gitignore、.npmrc、.wrangler/tmp/bundle-WWxcP9.pid、.wrangler/tmp/deploy-SA5TeV.pid、.wrangler/tmp/deploy-SA5TeV/no-op-worker.js、.wrangler/tmp/deploy-SA5TeV/no-op-worker.js.map、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、node_modules/p/index.js、package.json、site/a.html、wrangler.jsonc
除かれた物：.env、functions/api.js、.assetsignore
警告：なし
## W5 Workers、公開用フォルダだけ
終了コード 1
送った物 3：feed.xml、index.html、site/a.html
除かれた物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.dev.vars、.npmrc、.claude/settings.json、.github/workflows/a.yml、.gitignore、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、package.json、.DS_Store、functions/api.js、wrangler.jsonc
警告：なし
## W6 W1に .assetsignore（全部除いて、載せる物だけ戻す）
終了コード 1
送った物 3：feed.xml、index.html、site/a.html
除かれた物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.dev.vars、.npmrc、.claude/settings.json、.github/workflows/a.yml、.gitignore、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、package.json、.DS_Store、functions/api.js、wrangler.jsonc、.assetsignore
警告：なし
## P1 Pages、ルートを直接送る
終了コード 0
送った物 15：.claude/settings.json、.dev.vars、.env、.env.local、.github/workflows/a.yml、.gitignore、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、package.json、site/a.html
除かれた物：.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、functions/api.js
警告：なし
## P2 P1に .assetsignore（.env だけ書く）
終了コード 0
送った物 16：.assetsignore、.claude/settings.json、.dev.vars、.env、.env.local、.github/workflows/a.yml、.gitignore、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、package.json、site/a.html
除かれた物：.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、functions/api.js
警告：なし
## P3 Pages、公開用フォルダだけ
終了コード 0
送った物 3：feed.xml、index.html、site/a.html
除かれた物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.dev.vars、.npmrc、.claude/settings.json、.github/workflows/a.yml、.gitignore、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、package.json、.DS_Store、functions/api.js
警告：なし
## W2 Workers、設定ファイルなし（自動設定）
終了コード 1
送った物 13：.claude/settings.json、.github/workflows/a.yml、.gitignore、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、package-lock.json、package.json、site/a.html、wrangler.jsonc
除かれた物：.env、.env.local、.dev.vars、.npmrc、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、functions/api.js
## W4 W2に .assetsignore（.env だけ書く）
終了コード 1
送った物 13：.claude/settings.json、.github/workflows/a.yml、.gitignore、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、package-lock.json、package.json、site/a.html、wrangler.jsonc
除かれた物：.env、.env.local、.dev.vars、.npmrc、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、functions/api.js、.assetsignore

## 試していないこと

- 本物のCloudflare。申告した後に、サーバーが `.git` や `.env` を断るかは分からない
- にせのAPIは、ファイルを申告した後の手続きまではまねていない。Workersの試しは、そこで終了コード1になった。その後に警告が出るかは見ていない
- GitHubとつないだ自動の公開。`.gitignore` で入れていないファイルは、写しに来ないので出ないはず。リポジトリに入れた `CLAUDE.md` や `data/` がどうなるかは、`wrangler deploy` が標準の命令だという文書からの見込みで、動かしてはいない
- 新しい命令の `cf`、Netlify、Vercel、GitHub Pages
