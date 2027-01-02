# Claude（モデル、API、アプリ）

## 今の仕様：モデル（確認日 2026-12-28）

料金は100万トークンあたりの入力／出力（米ドル）。

| モデル | ID | 料金 | 文脈 | 最大出力 | 知識の期限 |
| --- | --- | --- | --- | --- | --- |
| Fable 5.2 | `claude-fable-5-2` | 8／40 | 100万 | 12.8万 | 2026年6月 |
| Opus 5.6 | `claude-opus-5-6` | 4／20 | 100万 | 12.8万 | 2026年10月 |
| Sonnet 5.6 | `claude-sonnet-5-6` | 2／10 | 100万 | 12.8万 | 2026年10月 |
| Haiku 5.5 | `claude-haiku-5-5` | 0.10／0.50 から | 100万 | 12.8万 | 2026年6月 |

- Opus 5.6とSonnet 5.6は、考える動作を切れない。切る指定を送るとエラーになる。力の入れ具合は5段階で、初期値はmedium。Fable 5.2の初期値はhigh
- 元：[モデル一覧](https://platform.claude.com/docs/en/about-claude/models/overview)、[Opus 5.6](https://platform.claude.com/docs/en/models/opus-5-6/overview)、[発表](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)

## 今の仕様：料金プラン（確認日 2026-12-28）

| プラン | 月額（米ドル） | 使える量 |
| --- | --- | --- |
| Free | 0 | SonnetとHaikuだけ |
| Pro | 20（年払いなら月17） | Freeより多い。Opus、Claude Code、Duetを含む |
| Max | 100 | Proの5倍 |
| Ultra | 200 | 週の量がProの10倍。確認済みのアカウントは5時間ごとの上限なし |
| Team（標準の席） | 25（年払いなら20） | Proより多い |
| Team（上位の席） | 125（年払いなら100） | 標準の席の5倍 |

- APIに使える枠が付く：Maxは月100ドル、Ultraは月200ドル、Teamは全体で月500ドルまで（いつからかは調べていない）
- FableはProだと追加の利用枠で使う。MaxとUltraでは週の上限の半分まで
- 上限の具体的な数は公表されていない
- 元：[料金](https://claude.com/pricing)

## 今の仕様：プロンプトキャッシュ（確認日 2027-01-01）

- 保存は標準5分、選べば1時間。読むたびに延びる。書き込みは入力の1.25倍と2倍、読み出しは5.5と5.6のOpusとSonnetが0.05倍、Fable 5.1と5.2は0.025倍、ほかは0.1倍（[元](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)）
- Claude Codeは、有料プランの範囲内なら主な会話が1時間。追加の枠やAPIの鍵では5分（[元](https://code.claude.com/docs/en/prompt-caching)）
- Claude Codeは、保存1時間で文脈が標準20万トークン以上の会話を、約1時間放っておくと、キャッシュが消える前に自動で要約する（`idleCompaction`、標準でオン）。対象はターミナル、VS Codeのチャット、デスクトップアプリのCodeタブ（手元かSSH）で、パソコンがスリープしていないとき。クラウドの会話は対象の一覧にない（確認日 2027-01-02、[元](https://code.claude.com/docs/en/settings-reference#idlecompaction)）

## これからの予定

- 2027-01-03：対象の有料プランで使える量が最大2倍になる期間が終わる（太平洋時間の午後4時）
- 2027-01-04：Coworkの作業のコマンドが、古い暗号しか使えないサーバーにつながらなくなることがある（[元](https://claude.com/docs/cowork/guide/network-access)。h0021）
- 2027-01-22：Opus 4.5が終了
- 終了の表：[モデルの廃止予定](https://platform.claude.com/docs/en/about-claude/model-deprecations)

## 変わった点

- 2026-12-31（デスクトップアプリ v20.12914.0）：組織が自分の接続先で動かす形で、Microsoft 365の書きこみの多くが、Codeのautoモードでは聞かずに動く。送信と予定の変更は聞く（[元](https://claude.com/docs/cowork/changelog)。h0026）
- 2026-12-31ごろ（ヘルプ）：チャットなどの題名を、不正対策の会社Siftへ誤って送っていたと公表。Webとデスクトップの全プランで、2024年6月から2026年12月まで（[元](https://support.claude.com/en/articles/19350237-chat-titles-and-location-data-erroneously-shared-with-our-fraud-prevention-provider)。h0024）
- 2026-12-31（デスクトップアプリ v20.12914.0）：重なる列のある回帰分析が、エラーなしに大きく外れる不具合の多くを直した。残りもあり、前の結果も別の方法で確かめるよう書いている（[元](https://claude.com/docs/cowork/changelog)）
- 2026-12-21（アプリのシステムプロンプト）：Opus 5.6は、字数の上限を決められると約70%を狙う。フォームや応募の文章は上限のすぐ下。計算は必ず先に考える（[元](https://platform.claude.com/docs/en/release-notes/system-prompts/claude-opus-5-6)。h0018、h0019）
- 2026-12-29（ヘルプ）：デスクトップアプリに入れていた不正対策の試験を止めて外したと説明。12月15〜27日、個人向けプランの10%未満（[元](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude)。h0017）
- 2026-12-22：長い返事を続きから再開できるResumable Messagesがベータに（[元](https://platform.claude.com/docs/en/build-with-claude/resumption)）
- 2026-12-21：5.6の2つへの依頼に、書く速さを伝える説明がAPI側で足される（[元](https://claude.com/changelog/better-time-estimates)）
- 2026-12-22：プロジェクトどうしでメッセージを送れるように（[元](https://claude.com/changelog/projects-can-message-each-other)）
- 2026-12-21：Opus 5.6とSonnet 5.6。無料の利用者の標準はSonnet 5.6。5.5向けのコードがそのままでは動かない場合がある（[APIの更新履歴](https://platform.claude.com/docs/en/release-notes/overview)）
- 2026-12-21：5.6の2つは、考えの要約を途中で流さなくなった（[元](https://claude.com/changelog/thinking-summaries-no-longer-stream)）。構造化出力も変更（[元](https://claude.com/changelog/structured-outputs-v2)）
- 2026-12-18：ログイン情報の保存がベータに。米国のPro、Max、Ultraだけ（[元](https://claude.com/changelog/saved-logins-for-browser-tasks)）
- 2026-12-16：「Sign in with Claude」がベータに
- 2026-12-09：Messages APIに非同期のツール
- 2026-11-30：Sonnet 4.5が終了

## スケジュール（確認日 2027-01-01）

- クラウドのタスクは、ちょうどの時刻だと数分遅れることがある。毎回、新しいセッションで始まる（[公式](https://code.claude.com/docs/en/routines)）
- Claude Codeのデスクトップ版でこのパソコンだけで動くタスクは、眠っている間の分を飛ばし、起きたら直近7日のうち最新の1回分だけ動かす（[公式](https://code.claude.com/docs/en/desktop-scheduled-tasks)）

## PDFの読み方（確認日 2026-12-29）

- アプリ：100ページまでは文字と見た目の両方。101〜1000ページは文字だけ。1000ページを超えると入れられない。Wordなど、ほかの文書は文字だけ（[ヘルプ](https://support.claude.com/en/articles/8241126-upload-files-to-claude)）
- API：1ページごとに文字と画像の両方を渡し、両方に料金がかかる。1回600ページまで（文脈が100万トークン未満なら100ページ）（[文書](https://platform.claude.com/docs/en/build-with-claude/pdf-support)）

## 画像の読み方（確認日 2026-12-29）

- API：28×28ピクセルのます目に分けて読む。4.7以降のモデルは、長い辺2,576ピクセル、ます目4,784個まで。超えた画像は縮めてから読む。それより前のモデルは1,568ピクセル、1,568個まで（[文書](https://platform.claude.com/docs/en/build-with-claude/vision)）
- アプリは1回の発言に画像20枚まで（同じ文書のFAQ）

## メモリとプロジェクト（確認日 2026-12-26）

- プロジェクトのメモリは、メモリを使う設定なら、プロジェクトの外のチャットからも参照できる。別のプロジェクトのメモリは使わない。分けたいときは、プロジェクトの「アカウントのメモリを使う」を切る
- 過去の会話の検索は、プロジェクトの外の会話どうし、または1つのプロジェクトの中だけ
- 元：[ヘルプ](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context)

## 公式で確かめられていないこと

- デスクトップアプリに入っていた、パソコンの状態を調べる部品（Umber Finch）が、20.3155.2で外されたこと。報道だけで、公式の更新履歴には書かれていない（`data/henka.jsonl` の h0017）
- 新しい版のプロジェクトには「アカウントのメモリを使う」の切りかえが見当たらない、という報告が2件（`data/henka.jsonl` の h0002）

- アプリの更新履歴は、[RSS](https://claude.com/changelog/rss.xml)で直近50件の題が読める。17日より前の中身はまだ読んでいない

## 見る場所

- 毎日：[アプリの更新履歴](https://claude.com/changelog)（以前のリリースノートのページはここへ移った）、[APIの更新履歴](https://platform.claude.com/docs/en/release-notes/overview)
- 月曜：モデル一覧、料金、廃止予定
