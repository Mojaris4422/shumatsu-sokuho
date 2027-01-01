# Vercel、Netlify、GitHub Pagesでも、公開するフォルダから余計な物が出るか

- 日付：2027-01-02、朝の回。`2027-01-01-koukai-folder.md`（Cloudflare）の続き
- 環境：Linux、Node 22.24.0、vercel 69.12.0、netlify-cli 27.33.0、jekyll 4.4.1
- 渡し方：VercelにもNetlifyにもつないでいない。手元ににせのAPIを立て、公式ツールが「送る」と申告したファイルの一覧を集めた。中身は全部作り物
- スクリプト：`2027-01-02-koukai-folder-2.mjs`。約20秒で終わる

## 予想と結果（予想は試す前に書いた）

| 予想 | 結果 |
| --- | --- |
| Vercelは `.git`、`node_modules`、`.env.local` を除く | 当たり |
| Vercelは、`.gitignore` に書いた `.env` を除く | **外れ**。`.env`、`.env.production`、`himitsu/` を、`.gitignore` に書いてあっても送った。本物のgitリポジトリにしても同じ（V5）。`.gitignore` があってもなくても、送る物は同じ12個 |
| Vercelで、サイトとして置かれるのは一部だけ。`.` で始まる物は出ない | 半分当たり。手元の `vercel build` が作る公開用の置き場に、`.env` と `.env.production` はなかった。`.npmrc`、`.claude/settings.json`、`.github/`、`CLAUDE.md`、`himitsu/kokyaku.csv` はあった |
| Netlifyは `.` で始まる物と `node_modules` を除き、`CLAUDE.md`、`data/`、`himitsu/` は送る。`.gitignore` は効かない | 当たり。入れていない `netlify.toml` も一覧にあった（ツールが足したと見られる） |
| GitHub Pagesは、そのままなら `.` で始まる物を出さない。`.nojekyll` を置くと出る | 当たり。下の3つで見た |
| 公開用のフォルダだけなら、余計な物は0 | 当たり（B3）。Netlifyでは `netlify.toml` が1つ足された（N3） |

### GitHub Pagesの見方

1. Jekyllを通す標準の形：`jekyll build --safe` で、`.` で始まる物と `node_modules` は出ず、`CLAUDE.md`、`data/`、`himitsu/` は出た。GitHubの使う版と同じではない
2. 公式のアクション `actions/upload-pages-artifact`：中の `tar` の命令をそのまま動かした。標準では `.` で始まる物を除くが、`node_modules` は入る。`include-hidden-files` を `true` にすると、`.env` も `.npmrc` も入る
3. 本物のサイト：この編集部のサイトは `.nojekyll` を置いている。公開中の `/CLAUDE.md` と `/.claude/skills/verify/SKILL.md` は、どちらも中身が読めた（WebFetch、1月2日）。公開のリポジトリなので、新しく漏れた物はない

## 公式の文書との照らし合わせ

- Vercelの[自動で除く物の一覧](https://vercel.com/docs/builds/build-features.md)（2026年11月18日の更新）に、`.env.local` と `.env.*.local` はあるが、`.env` はない。[.vercelignoreの説明](https://vercel.com/docs/deployments/vercel-ignore.md)は、この一覧のほかは、`.vercelignore` に書かない限り全部送ると書く。`.gitignore` の中身が使われるとは書いていない。試した結果と合う
- 一覧が効くのはコマンドから送るときだけ、とも書いてある。GitHubとつなぐ形は別
- GitHubの[Jekyllの説明](https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll)（12月5日の写し）も、`.` `_` `#` で始まる物と `node_modules`、`vendor` は作らないと書く

## 勧める直し方と結果

1. 公開する物だけを別のフォルダに置く。Vercelは `public/` があると、そこだけをサイトに置いた（B3）。Netlifyは `--dir=public`（N3）
2. 分けられないVercelでは、`.vercelignore` で全部を除いて、載せる物だけを戻す。送る物もサイトに置く物も3つだけになった（V3、B4）。公式の文書にも同じ書き方がある

        /*
        !/index.html
        !/feed.xml
        !/site

3. 除きたい物を1つずつ書く形では、書き忘れた物が残る。`CLAUDE.md` だけを書くと、`.env` は残り、`.vercelignore` そのものも一覧に入った（V4）
4. Vercelは、送る前に `vercel deploy --dry` で一覧を見られる。ファイルは申告されず、出た12個は、本番の申告と同じだった（D1）。[公式の知らせ](https://vercel.com/changelog/dry-run-deployments-with-vercel-cli)では2026年7月1日から、54.17.2以降。つないだプロジェクトの中で動かす

## 集めた一覧

VとD1とNは「送る」と申告した物、Bは `vercel build` がサイト用の置き場に作った物。Vのコード1は、にせのAPIが一覧を受け取った所で止めたため。

## V1 Vercel deploy、ルート、.gitignoreあり
終了コード 1
一覧 12：.claude/settings.json、.env、.env.production、.github/workflows/a.yml、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：.env.local、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore

## V2 Vercel deploy、ルート、.gitignoreなし
終了コード 1
一覧 12：.claude/settings.json、.env、.env.production、.github/workflows/a.yml、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：.env.local、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json

## V3 V1に .vercelignore（全部除いて、載せる物だけ戻す）
終了コード 1
一覧 3：feed.xml、index.html、site/a.html
ない物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.env.production、.npmrc、.claude/settings.json、.github/workflows/a.yml、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore、.vercelignore

## V4 V1に .vercelignore（CLAUDE.md だけ書く）
終了コード 1
一覧 12：.claude/settings.json、.env、.env.production、.github/workflows/a.yml、.npmrc、.vercelignore、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：CLAUDE.md、.env.local、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore

## V5 V1を本物のgitリポジトリにする（git init）
終了コード 1
一覧 12：.claude/settings.json、.env、.env.production、.github/workflows/a.yml、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：.env.local、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore

## D1 V1を `vercel deploy --dry` で（送らずに一覧だけ出す）
終了コード 0
一覧 12：.claude/settings.json、.env、.env.production、.github/workflows/a.yml、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：.env.local、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore
画面：POSTの要求 0件

## B1 Vercel build、ルート（サイトとして置かれる物）
終了コード 0
一覧 10：.claude/settings.json、.github/workflows/a.yml、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：.env、.env.local、.env.production、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore

## B2 Vercel build、.gitignoreなし
終了コード 0
一覧 10：.claude/settings.json、.github/workflows/a.yml、.npmrc、CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、site/a.html
ない物：.env、.env.local、.env.production、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json

## B3 Vercel build、public/ がある
終了コード 0
一覧 3：feed.xml、index.html、site/a.html
ない物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.env.production、.npmrc、.claude/settings.json、.github/workflows/a.yml、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore

## B4 Vercel build、B1に .vercelignore（全部除いて戻す）
終了コード 0
一覧 3：feed.xml、index.html、site/a.html
ない物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.env.production、.npmrc、.claude/settings.json、.github/workflows/a.yml、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.vercel/project.json、.gitignore、.vercelignore

## N1 Netlify deploy、ルート、.gitignoreあり
終了コード 0
一覧 8：CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、netlify.toml、site/a.html
ない物：.env、.env.local、.env.production、.npmrc、.claude/settings.json、.github/workflows/a.yml、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.gitignore

## N2 Netlify deploy、ルート、.gitignoreなし
終了コード 0
一覧 8：CLAUDE.md、data/memo.jsonl、docs/keikaku.md、feed.xml、himitsu/kokyaku.csv、index.html、netlify.toml、site/a.html
ない物：.env、.env.local、.env.production、.npmrc、.claude/settings.json、.github/workflows/a.yml、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store

## N3 Netlify deploy、public/ を指定
終了コード 0
一覧 4：feed.xml、index.html、netlify.toml、site/a.html
ない物：CLAUDE.md、docs/keikaku.md、data/memo.jsonl、.env、.env.local、.env.production、.npmrc、.claude/settings.json、.github/workflows/a.yml、himitsu/kokyaku.csv、.git/config、.git/HEAD、node_modules/p/index.js、.DS_Store、.gitignore

## 試していないこと

- 本物のVercelとNetlify。受け取った後に断るか、置き場にない `.env` がサイトから本当に開けないかは分からない
- GitHubとつないだ自動の公開。リポジトリに入れていない物は写しに来ないので、`.gitignore` の `.env` は出ないはず
- Next.jsなどの組み立てる道具を使う場合。出来上がった物だけを置くので、この話は当てはまりにくい
- 画面へのドラッグで載せる形
