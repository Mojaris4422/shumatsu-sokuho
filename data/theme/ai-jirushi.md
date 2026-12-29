# 問い：AIで作った画像に付く「AI製」の印は、手元に届くまで残っているか

- 深さ：4 / 関係するネタ：n0066、n0067 / 最後に動いた日：2026-12-29

## わかったこと
- 印は3種類ある。来歴の署名（C2PA、Content Credentials）、ファイルに書く文字の印（IPTCの `DigitalSourceType`）、画素に入れる透かし（SynthIDなど）。前の2つは画素の外にあるので、画像を作り直すと落ちる
- 縮小や形式の変換をすると、C2PAはどのツールでも有効なまま残らなかった。`DigitalSourceType` は、ImageMagickの標準とsharpの `keepMetadata()` では残り、sharp、Pillow、ffmpeg、PHPのGDの標準、canvas、Next.jsの画像最適化では消えた（`data/tameshi/2026-12-29-ai-jirushi.md`）
- ImageMagick 6.9でJPEGをJPEGのまま縮小すると、古い署名が残り、画素と合わないので改ざんの扱いになる
- GoogleのMerchant Centerは、AIで作った画像すべてに `DigitalSourceType` を求め、消さないよう求めている。守らなかったときにどうなるかは、読んだページに書かれていない
- ShopifyのCDNで印が消えるという報告が2026年5月にあった。会社は7月に直したと答えたが、12月27日にもまだ消えるという利用者の書きこみがある
- Cloudflare Imagesには、C2PAを引き継ぐ設定がある。切ってあると消える（公式文書）
- EUのAI法は、AIを提供する側に、機械で読める印を付けるよう求めている。8月2日より前からあるAIへの猶予は12月2日で終わった（欧州委員会のFAQ）。使う側に印を残す義務があるとは、そのページには書かれていない

## わからないこと
- ChatGPTやGeminiで作った本物の画像に、`DigitalSourceType` がXMPとして入っているか。C2PAの中だけなら、`keepMetadata()` で写しても印は残らない（手元の試験）。確かめるには首脳のアプリで作った画像が要る
- C2PAの中にだけ印がある画像を、Merchant Centerが認めるか
- SynthIDの透かしが、縮小や圧縮のどこまで残るか。判定ツールがWebの画面なので、ここでは試せない
- 日本の法律や業界の決まりで、印を残す義務があるか
