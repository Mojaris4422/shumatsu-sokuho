# 立ち上げの引き継ぎ（2026年12月25日）

**立ち上げは2026年12月27日に終わった。** 「やること」の1〜5は済んでいるので、毎回読まなくてよい。残っていた「OpenAIとGoogleの開発者を選ぶ」は `shiji/atsumeru.md` に移した。集め先の芯の一覧として残す。

仕様は決まっている。ここから先は、土台づくりから通し稽古までを任せる。

## やること

1. **土台**
   - 係ごとの指示書 `shiji/*.md` を、`docs/KEIKAKU.md` から起こす（コスト監査役も含む）
   - データの入れ物と形式を決め、`docs/KEIKAKU.md` に書き足す
   - サイトを作る。スマホで読むのが中心。記事一覧、記事、用語帳、人物帳、戦略担当の報告
   - 感想ボタンをつける
   - `verify` スキルを `.claude/skills/verify/` に作る（リンク、スマホ幅、必須項目の抜けを調べる）
2. **見本3本を新しい文体で書き直す**（下の材料から。事実は元のリンクで必ず確かめ直す）
3. **通し稽古**：集める → 掘る → 書く → 審査 → 公開 → 戦略担当の監査 → コストの記録、を1回通す
4. **報告**：できたこと、できなかったこと、首脳にやってほしいこと、を1画面で
5. **定期実行を入れる**：通し稽古が通ってから。日本時間の夜のうちに書き、朝には載っている形にする

## 先に確かめること

- 定期実行の回が `main` に直接書けるか。何も言わないと `claude/` で始まるブランチに書くので、指示書に `main` と書く
- 自分のトークン数を数えられるか。`~/.claude/projects/` の記録が読めれば使える（同じメッセージIDは1回だけ数える）。別の環境では見つからなかった。だめなら代わりの数字で始める
- GitHub Pagesは、首脳がリポジトリの Settings → Pages で `main` を選んで有効にする必要がある。サイトの準備ができたら、選ぶフォルダを添えて頼む

## 集め先（芯）

- Boris Cherny（Claude Codeを作った人。X: @bcherny）
- Cat Wu、Thariq Shihipar（Claude Codeのチーム）
- Simon Willison（独立系の開発者。https://simonwillison.net/ 更新一覧は /atom/everything/ で読めた）
- Zennの「Claude Code」トピック（https://zenn.dev/topics/claudecode 更新一覧は /feed で読めた）
- Anthropic、OpenAI、Google DeepMindの公式発表と更新履歴
- OpenAIとGoogleの開発者（これから選ぶ）

SNSの事情：Xは一部しか読めず、長い投稿は途中で止まる。Threadsの広いキーワード検索にはMetaの審査が要る。本人のブログ、対談、投稿を引用した記事で補う。

## 見本3本の材料

### ニュース：肩書きのないBrinがGeminiを動かす

- FTの報道（2026年12月17日、匿名の関係者）：Sergey Brinは執行の役職を持たないが、計算資源の配分に強い影響力がある。Googleは公には認めていない
- 議決権：Brin 25.3%、Page 27.4%
- Noam Shazeerは6月17日にOpenAIへの移籍を発表。8月5日、Demis HassabisがDeepMindの日々の運営から離れ、Koray Kavukcuogluが後を継いだ
- Artificial Analysis Intelligence Index（12月16日）：Claude Fable 5.2が65、GPT-6.3 Astraが64、Gemini 4 Neonが62
- 元：https://news.sulat.com/2026/12/21/brin-google-ai/ 、https://www.entagl.com/blog/ai-models-december-2026-gpt-6-3-claude-fable-gemini-neon

### 今日のマスク師匠：Grok 4.8の中身を差し替え

- 12月18日の予告：1.7TパラメータをGrok 4.8、1.8Tのlooped modelをGrok 4.9として出す
- 12月24日の投稿：1.8Tのlooped modelをGrok 4.8に繰り上げ。クリスマスの直後に少なくともベータ版。3.6Tのlooped modelは訓練を始め、あと約20日。大きすぎて提供には向かず、teacherとRLの評価役にする
- 性能を示す外部の数字は出ていない
- 2026年中に「AI生成のすごいゲーム」を出すという約束は、12月23日時点で未達。1月1日に答え合わせをする
- xAIは2026年2月にSpaceXが買収。社名の表記は記事によって違うので確かめる
- 元：https://aicoder.com/news/news-20261218-elon-musk-xai-grok-4-8-grok-4-9-3-6t-looped-roadmap 、https://digg.com/ai/bygn4od5 、https://huggingnews.com/ai/xai-to-release-beta-of-18t-parameter-grok-48-shortly-after-christmas-f11daf0b 、https://www.pcgamer.com/software/ai/elon-musk-said-hed-produce-a-great-ai-generated-game-by-the-end-of-this-year-wheres-it-at/

### 技術解説：verifyスキルとゴール指定

主張の案：任せる範囲を広げる前に、Claudeが自分で検証できる手段を渡せ。

- Boris Cherny（12月23日の投稿）：仕事の95%はClaude CodeのProjects。手順でなくゴールを渡す。`verify` スキルを `.claude/skills/` に置く。サブディレクトリごとに分けられる
- 具体的な操作と、このリポジトリで作った `verify` を実際に使った結果を書く（深さ4）
- 限界：低リスクの変更だけが人の承認なしで入る、というAnthropic社内の線引きにも触れる
- 元：https://x.com/bcherny/status/2135821781680509089 、https://the-decoder.com/how-claude-codes-creator-boris-cherny-changed-the-way-he-works-with-his-own-tool/ 、https://explainx.ai/blog/boris-cherny-how-i-use-claude-code-12-tips-december-2026

## 寝かせているネタ

- マスク師匠のAI生成ゲーム：2027年1月1日に答え合わせ
- ボツ：「xAIの共同創業者11人が全員退社」。12月のニュースとして出回ったが、最後の一人は3月末までに抜けていた
