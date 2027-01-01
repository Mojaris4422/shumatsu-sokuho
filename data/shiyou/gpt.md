# GPT（OpenAI）

## 今の仕様：モデル（写しの日付 2026-12-26、見た日 2026-12-28）

料金は100万トークンあたりの入力／出力（米ドル）。

| モデル | ID | 料金 | 知識の期限 |
| --- | --- | --- | --- |
| GPT-6.3 Astra | `gpt-6.3-astra` | 8／40 | 2026-05-18 |
| GPT-6.2 Sol | `gpt-6.2-sol` | 2／10 | 2026-06-01 |
| GPT-6.1 Terra | `gpt-6.1-terra` | 1／5 | 2026-06-01 |
| GPT-6 Luna | `gpt-6-luna` | 0.10／0.50 | 2026-05-18 |

- 版の数字は系列ごとに違う。「GPT-6.3」と書くだけでは、どのモデルか分からない
- GPT-6.3 Astraの文脈は105万トークン、最大出力は12.8万
- 元：[モデル一覧](https://developers.openai.com/api/docs/models)

- APIにPDFを渡すと、文字とページの画像の両方が届く。画像の細かさは `detail` で選び、省くとGPT-5.6以降は `high`（[元](https://developers.openai.com/api/docs/guides/file-inputs.md)、12月16日の写し）
- 画像だけを渡すとき、`gpt-6-astra` で `detail` を省くと元の大きさのまま渡る。縮めるのは一辺が65,535ピクセルを超えたとき。`high` は2,500ますまで（[元](https://developers.openai.com/api/docs/guides/images-vision?format=url)、12月22日の写し。6.1〜6.3の行は確かめていない）

## 今の仕様：ChatGPT（写しの日付 2026-12-15）

- 個人向けはFree、Go、Plus、Pro。仕事向けはBusiness、Enterpriseなど。[公式の料金ページ](https://chatgpt.com/pricing)の写しには金額が出ていなかった
- dots（頼まれる前にも動くエージェント。Claude Duetに近い）：Plus、Pro、Businessに含まれ、Enterpriseでは標準で有効。12月2日の発表で欧州経済領域、イギリス、スイスにも広げるとした（[元](https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/)）

- 使用量の上限：12月から、Plus、Pro、Businessは、ChatGPTとCodexで1つの枠を分け合う。深く考えるモデル、音声、画像の生成は数え、Instantの文字のチャット（Web検索、ファイルへの質問、Pythonを含む）は数えない（[ヘルプ](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits)。見た日 2026-12-30、写しの日付は不明）

- 考える深さ：Plusで選べるのはInstant、Medium、High。ChatとWorkが一緒の画面はInstantから始まる。Workのタブが別の画面だと、Plusの新しいチャットはGPT-6.3 AstraのLightで始まることがある。LightはCodex CLIのLow（[ヘルプ1](https://help.openai.com/en/articles/20001354-gpt-63-astra-in-chatgpt)、[ヘルプ2](https://help.openai.com/en/articles/11909943-chatgpt-work-and-codex)。見た日 2026-12-31、写しの日付は不明）
- APIの標準はmedium（[推論の手引き](https://developers.openai.com/api/docs/guides/reasoning.md)、12月28日の写し）。6.3 Astraはlow、medium、high、xhigh、maxから選ぶ

## 今の仕様：スケジュール（見た日 2027-01-01。ページに日付はない）

- 同時に持てる数はFreeとGoが3、Plusが5、BusinessとEduが10、ProとEnterpriseが15。Freeは1日1回まで、有料は1時間に1回まで
- 時刻を指定しても、最大5分前から5分後に始まることがあり、さらに遅れることもある（[公式ヘルプ](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt?mod=article_inline)）

## 今の仕様：プロンプトキャッシュ（写しの日付 2027-01-01）

- GPT-5.6以降のAPIは、保存が標準で少なくとも30分、選べば12時間。書き込みは入力の1.25倍と2.5倍。読み出しは6.3 Astra、6.2 Sol、6.1 Terraなどが0.05倍、ほかの多くは0.1倍。1,024トークンから（[元](https://developers.openai.com/api/docs/guides/prompt-caching.md)）
- Codexのクレジットの計算には、書き込みの料金がない（[元](https://learn.chatgpt.com/docs/pricing)。ページに日付はない）

## これからの予定

- 2027-01-14：Enterpriseのdotsが有料に（13日までは追加料金なし）

## 変わった点

- 2026-12-22：dotが会議の音声を文字にし、やることをまとめる。対象のBusinessとEnterprise、macOS（[製品の更新履歴](https://openai.com/products/release-notes)）
- 2026-12-21：承認された組織向けにGPT-6.2 Cyber
- 2026-12-18：ChatGPTの音声がLive 1.2に。PlusとProのスマホアプリで映像と画面の共有
- 2026-12-15：利用者が自分で行う追加学習（ファインチューニング）のAPIが終了（[APIの更新履歴](https://developers.openai.com/api/docs/changelog)）
- 2026-12-11：GPT-6.3 AstraがAPIに

## 公式で確かめられていないこと

ヘルプセンター（help.openai.com）は、12月30日に個別の記事が開けた。更新履歴のページはまだ試していない。次は、更新をまとめる外部サイトで見ただけ。

- 12月23日：ChatGPTのChatからGPT-5.6 Solがなくなった（APIは別）
- 2027年1月15日：Intel版MacのChatGPTアプリの対応が終わる
- ChatGPTの各プランの金額
- 12月31日：デスクトップアプリが、分析をオフにしても、コミットしていないコードの変更を送っていたとMoothが公表。OpenAIは機能を止めたという（n0126。まとめ記事で見ただけ）

## 見る場所

- 毎日：APIの更新履歴、製品の更新履歴
- 月曜：モデル一覧、料金ページ
