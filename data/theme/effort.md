# 問い：AIの考える深さ（effort、思考レベル）は、いつ上げると元が取れるか。「Low」はどのAIでも同じ意味か

- 深さ：3 / 関係するネタ：n0112、n0113、n0043、n0103、n0091 / 最後に動いた日：2026-12-31

軸は「対話型生成AI全般」と「主要AIの仕様とサービス」。公式の文書と、外の測定を突き合わせた。手元では動かしていない。

## わかったこと

### 1. 同じ「Low」でも、落ちる幅がモデルでまるで違う

Artificial AnalysisのIntelligence Index（v5.1.1）。各モデルのページのFAQから、2026年12月31日に読んだ。写しの日付は、Heliumが30日、6.3 Astraと6.2 Solが31日、ほかは書かれていない。太字はAPIで何も指定しないときの段。

| モデル | minimal | low | medium | high | xhigh | max | lowから標準まで |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [Claude Opus 5.6](https://artificialanalysis.ai/models/claude-opus-5-6) | なし | 59 | **59** | 61 | 62 | 65 | 0点 |
| [Claude Sonnet 5.6](https://artificialanalysis.ai/models/claude-sonnet-5-6) | なし | 46 | **49** | 54 | 57 | 59 | 3点 |
| [GPT-6.2 Sol](https://artificialanalysis.ai/models/gpt-6-2-sol) | なし | 36 | **48** | 51 | 52 | 54 | 12点 |
| [GPT-6.3 Astra](https://artificialanalysis.ai/models/gpt-6-3-astra) | なし | 39 | **54** | 58 | 59 | 61 | 15点 |
| [Gemini 4 Neon](https://artificialanalysis.ai/models/gemini-4-neon) | なし | 39 | 51 | **57** | 59 | なし | 18点 |
| [Gemini Helium](https://artificialanalysis.ai/models/gemini-helium) | 21 | 25 | 40 | **50** | 55 | なし | 25点 |

- 段の名前は会社ごとに決めたもので、目盛りはそろっていない。1課題の時間も、lowでOpus 5.6は4.3分、Heliumは1.2分。「Lowでも落ちない」のは、Lowでも長く働いているからでもある
- 標準の元：[Claude](https://platform.claude.com/docs/en/build-with-claude/effort)、[Gemini Helium](https://aistudio.google.com/docs/whats-new-gemini-helium)。GPTの2つとNeonの標準は、Artificial Analysisの仕様の表にある。Neonは[Googleの文書](https://aistudio.google.com/docs/whats-new-gemini-4-hydrogen)にも同じ記述がある

### 2. アプリは、APIの標準とは別の段から始まる

- **Gemini**：有料プランでモデルを自分で選び、思考レベルを選ばないと「低」になる（[公式ヘルプ](https://support.google.com/gemini/answer/18648722?hl=en)、12月29日の写し。11月19日と12月2日の写しも同じ）。APIのHeliumは、標準がhigh。「自動」のままなら、質問ごとにGeminiがモデルと段を選ぶ
- **ChatGPT**：ChatとWorkが一緒の画面ではInstantから始まる。Workのタブが別の画面だと、Plusの新しいチャットはGPT-6.3 AstraのLightで始まることがある（[公式ヘルプ](https://help.openai.com/en/articles/20001354-gpt-63-astra-in-chatgpt)、「14時間前に更新」とあるだけで日付なし）。Lightは、Codex CLIではLowと呼ぶ（[公式ヘルプ](https://help.openai.com/en/articles/11909943-chatgpt-work-and-codex)）
- **Claude**：モデルごとの標準に「Default」の印が付く。段はメニューの「Effort」で変える（[公式ヘルプ](https://support.claude.com/en/articles/8664678-change-the-model-effort-and-thinking-settings)、12月21日の版）
- 3社とも、段を上げると使用量の上限に早く届く

### 3. 上げて得をする仕事、しない仕事

- **自分で答え合わせができる仕事は、低くてもよい**：Opus 5に、テストを動かせる形でバグを直させると、lowからmaxまで全部18回中18回成功し、費用はmaxが約1.9倍。テストを隠した1問では、lowは13回中0回、maxは8回（[Latitude](https://latitude.so/blog/reasoning-effort-only-matters-without-tests)、7月30日。隠した方は1問だけ）
- **法律の調べ物とコードの移行は、上げる価値が大きい**：7社のモデルを8つの試験で比べ、いちばん低い段から高い段へ上げた伸びの中央値は、法律の調べ物が19.2点、コードの移行が15.6点、財務の調べ物は5.0点（[Vals AI](https://www.vals.ai/research/reasoning-effort)、11月3日。多くは1回ずつで、問題は約半分）
- **Webで探すだけの仕事は、ほとんど伸びない**：Web調査の試験で、低い段と高い段の差は2点以内。GPT-5とGemini 3 Flashは高い方が少し低かった（[FutureSearch](https://futuresearch.ai/effort-paradox)、3月。古い世代で、自社の試験。誤差の幅も書かれていない）
- **上げたほうが安くなることもある**：手探りで進むゲームの試験ARC-AGI-3で、GPT-6 Astraはmediumが38.6%で48,090ドル、maxが62.7%で26,098ドル。深く考えると少ない手数で解け、呼び出しの回数が減る（[ARC Prize](https://arcprize.org/blog/astra)、9月3日）。ただし、考えた内容を持ち越せる別の動かし方では、どの段も96%を超え、費用の差は小さい
- Anthropicの説明では、Claudeが知識不足で間違えたらモデルを上げ、ファイルを飛ばした、確かめなかった、途中でやめた、という間違いなら段を上げる（[公式ブログ](https://claude.com/blog/claude-model-and-effort-level-in-claude-code)）

### 4. 上げれば間違いが減るとは限らない

- 知識を問うAA-Omniscienceで、「分からない」と言うべき所で間違いを答えた割合は、HeliumではXhighが18%、Lowが30%、Minimalが59%（[Artificial Analysis](https://artificialanalysis.ai/articles/gemini-helium)）。GPT-6.3 Astraは逆で、Mediumが50%、Maxが64%（段ごとの数字は[紹介記事](https://pasqualepillitteri.it/en/news/42598/gpt-6-3-astra-hits-64-hallucination-rate-above)。元のページではMaxの64%だけ確かめた）
- この割合の分母は、正解できなかった問題だけ。全部の問題で割り直すと、Astraの間違いはlowが20.9%、mediumが20.0%、highが19.6%、xhighが20.3%、maxが22.1%で、ほぼ同じ（計算：(1−正答率)×割合）。正解は59%から65.4%へ増えている。「深く考えるほど嘘が増える」と書くと、言いすぎになる
- Opus 5.6は、lowやmediumで数字だけを答えさせると、ときどき途中を飛ばして計算を間違える（[公式の手引き](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6)）。総合点が同じ59点でも、仕事によっては差が出る

## わからないこと

- GeminiのアプリのLowが、APIのlowと同じ動きか。公式には書かれていない。だから「アプリのHeliumは25点」とは書けない
- 総合点は、コード、科学、書類の仕事を長くやらせる試験の平均。ふだんの短い質問で同じ差が出るかは分からない
- 日本語の質問で、段ごとの差がどう出るか
- なぜOpus 5.6だけlowとmediumが同じ点なのか。端数は読めていない

## 予想と答え合わせ

- 調べる前の予想：「3社とも、下げれば同じように落ち、上げれば同じように高くなる」。外れ。落ち方は0点から25点まで開き、費用は上げたほうが下がる試験もあった
