# Gemini（Google）

## 今の仕様：モデル（確認日 2026-12-28。3.8 Flashだけ 2027-01-02）

料金は100万トークンあたりの入力／出力（米ドル）。

| モデル | ID | 料金 | 無料枠 |
| --- | --- | --- | --- |
| Gemini 4 Carbon | `gemini-4-carbon` | 4／20 | なし |
| Gemini 4 Neon | `gemini-4-neon` | 3／15 | なし |
| Gemini Helium | `gemini-helium` | 1.50／7.50 | あり |
| Gemini 4 Hydrogen | `gemini-4-hydrogen` | 1.50／7.50 | あり |
| Gemini 3.8 Flash | `gemini-3.8-flash` | 1.50／7.50（1月1日から） | あり |

- HeliumはHydrogenの後継。名前から世代の「4」が外れた
- Neonの文脈は100万トークン（[発表](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/)）
- 元：[料金](https://aistudio.google.com/docs/pricing)。以前の ai.google.dev の料金ページはここへ移る

## 今の仕様：APIでのPDFの読み方（見た日 2026-12-29。ページに日付はない）

- Heliumは、標準でページの画像だけを受け取る。文字も渡すには `content_layers` に `["page_image", "page_text"]` を指定し、文字の分も料金がかかる
- Carbon、Neon、Hydrogenは、標準で画像と文字の両方を受け取り、両方に料金がかかる。Gemini 3と2.5は、文字の分は無料
- 画像は1ページ約560トークン（medium）。lowは約280、highは約1,120
- 元：[文書の読み方](https://aistudio.google.com/docs/document-processing)

## 今の仕様：思考レベル（見た日 2026-12-31）

- APIの標準：Helium、Neon、Hydrogenはhigh。CarbonとArgonはmedium。3.8 Flashはmedium。Heliumはminimalからxhighまで5段、Hydrogenはlowからxhigh、CarbonとArgonの上限はhigh（[Helium](https://aistudio.google.com/docs/whats-new-gemini-helium)、[Hydrogen](https://aistudio.google.com/docs/whats-new-gemini-4-hydrogen)）。考えた分のトークンは出力の料金
- アプリ：低、中、高の3段。モデルを自分で選び、段を選ばないと「低」。モデルを自分で選べるのは有料プラン。「自動」はモデルと段を質問ごとに選ぶ（[ヘルプ](https://support.google.com/gemini/answer/18648722?hl=en)、12月29日の写し）

## 今の仕様：アプリのプラン（写しの日付 2026-12-27）

| プラン | Geminiの上限 |
| --- | --- |
| Google AI Plus | プランなしの2倍 |
| Google AI Pro | プランなしの4倍 |
| Google AI Ultra 5x | Proの5倍 |
| Google AI Ultra 20x | Proの20倍 |

- 上限は5時間ごとに戻り、週ごとの上限もある。円の月額は写しに出ていなかった
- 元：[Google AIのプラン（日本）](https://one.google.com/about/google-ai-plans/?gl=JP&hl=ja)

## 今の仕様：スケジュール（写しの日付 2026-12-23と26）

- 通常のスケジュールは10個まで。届ける時刻の前の1時間のうちに中身を作る（[公式ヘルプ](https://support.google.com/gemini/answer/16316416?hl=en)）
- Gemini Sparkのスケジュールは、ProとUltraが50個、ほかは10個。時刻はおおよそで、混むと遅れる。使用量の上限に達していると動かない（[公式ヘルプ](https://support.google.com/gemini/answer/17094710?hl=en)）

## 今の仕様：プロンプトキャッシュ（見た日 2027-01-01。ページに日付はない）

- Gemini 4は自動の保存だけ。1月11日までは最長24時間で、残る約束はなく、書き込みの上乗せもない。4,096トークンから。1回に足す分が2,050トークンより少ないと、前の回の最後の2,050トークンは定価で読み直す（[元](https://aistudio.google.com/docs/caching)）
- 12日からの書き込みの上乗せは、依頼に `cache_control` の `off` を付けると断れる。Batch APIでは使えない（同上）

## これからの予定（元は料金ページ）

- 2027-01-12：Gemini 4の各モデルで、キャッシュへの書き込みが入力料金の1.25倍、読み出しが0.05倍に。保存は標準で5分から。書き込みは前もって断れる

- 2027-01-15：APIのManaged Agentsの `Agent.base_environment` がなくなる。12月22日に予告。利用者ごとに分ける使い方はテンプレートへ移す（[外部サイト](https://releasebot.io/updates/google/gemini-api)で見ただけ）

## 変わった点

- 2027-01-01：3.8 Flashと3.6 Flashが、0.75／3.75から1.50／7.50へ。料金ページは1月2日の朝も、前の値段と並べて書いたまま（[料金](https://aistudio.google.com/docs/pricing)）
- 2026-12-15：Macアプリの画面操作が、アメリカ、インド、日本、韓国の無料の利用者にも（[アプリの更新履歴](https://gemini.google/release-notes/)）
- 2026-12-10：Gemini in Chromeのスキルに、参考のファイル、会話での作成、自動で使う設定。SKILL.mdの形で読みこみと書き出しができる（[発表](https://blog.google/products-and-platforms/products/chrome/gemini-chrome-skills-update/)。日本が対象かは未確認）
- 2026-12-09：Gemini NotebookがGemini 4に（[発表](https://blog.google/innovation-and-ai/products/gemini-notebook/better-quality-speed-gemini-notebook/)）
- 2026-12-14：1つの会話で動き続けるGeminiのエージェント。アメリカ、カナダ、オーストラリアなどで無料。日本は書かれていない（同上）
- 2026-11-18：Gemini 4 Neon

## 公式で確かめられていないこと

- 12月27日：CarbonとNeonが、広く使われる暗号を破る依頼を断るようになった（[9to5Google](https://9to5google.com/2026/12/27/gemini-neon-carbon-safeguards/)。Googleの発表の原文はまだ開いていない）

APIの更新履歴の公式ページは、10月末から11月初めの古い写ししか開けなかった。次は、更新をまとめる[外部サイト](https://releasebot.io/updates/google/gemini-api)で見ただけ。

- 12月18日：Heliumが正式版に（[9to5Google](https://9to5google.com/2026/12/18/gemini-helium/)も同じ日付）
- 12月15日：Gemini 4 Argonが廃止予定に。Argonへの依頼がCarbonに回ることは[公式の文書](https://aistudio.google.com/docs/whats-new-gemini-4-hydrogen)にもある
- 12月1日：Gemini 2.5 ProとFlashが廃止予定に。CarbonとArgonの料金が2倍になったと書く記事もある

## 見る場所

- 毎日：外部サイトの一覧で気付き、公式の料金ページか文書で裏を取る。アプリの更新履歴
- 月曜：料金、プラン
