---
title: AIで作った画像の「AI製」の印は、画像を縮小すると消えることが多い
type: gijutsu
kutyo: くろたん
date: 2026-12-29
jun: 9
fukasa: 4
yoten: AIで作った画像のファイルには、AI製だと示す情報が入っていることがある。画像を縮小すると、ソフトによってはその情報が消える。確かめ方と、書き直し方をまとめた。
jiku: 画像・動画生成のワークフロー
neta: ["n0066"]
session: session_01JW4bkpfRKeKhecNVFQM4CL
kaitei: 0
moto: [{"t": "Google Merchant Center：AIで作った画像の決まり", "url": "https://support.google.com/merchants/answer/14743464?hl=en"}, {"t": "Google検索セントラル：画像のメタデータ", "url": "https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata?hl=ja"}, {"t": "試した記録", "url": "https://github.com/Mojaris4422/shumatsu-sokuho/blob/main/data/tameshi/2026-12-29-ai-jirushi.md"}]
---

画像のファイルには、目に見える絵のほかに、撮影した日時や作者の名前のような情報を入れておく場所がある。AIで作った画像の場合は、そこに「AIで作った」という情報を入れることができる。DigitalSourceTypeという項目がそれで、AIで作った画像であれば、値はtrainedAlgorithmicMediaになる。この記事では、この項目のことをAI製の印と呼ぶ。

ふだんは気にしなくてよいものだが、ネットショップを開いている人には関係がある。Googleの検索結果に商品を載せるためのサービス、Merchant Centerは、AIで作った商品画像にはこの印が入っていなければならず、入っている印を消してもいけないと定めている。

ところが、この印は、画像をサイトに載せる前の作業で知らないうちに消えることがある。画像はそのままでは大きすぎるので、縮小したり、WebPのような軽い形式に変えたりすることが多い。印が消えるのは、そのときに使うソフトが、絵だけを新しいファイルに書き出し、印の入っている部分を写さないためである。

どのソフトで消えるのかを確かめるために、印を付けた画像を用意して、幅を半分に縮小してWebPに変えてみた。Pythonで画像を扱うPillow、Node.jsのsharp、動画の変換によく使われるffmpegでは、特別な設定をしないかぎり、どれも印が消えた。ImageMagickでは残ったが、ファイルを軽くするためによく付ける `-strip` という指定を加えると消えた。このほか、PHPに付属するGDや、Next.jsが画像を自動で軽くする機能でも消えることを、別に行った試験で確かめてある。試したのは自分で印を付けた画像で、ChatGPTやGeminiが作った画像そのものではない。

自分の画像に印が残っているかどうかは、ExifToolという無料のソフトで調べられる。縮小した後の、実際にサイトに載せるファイルに対して、次のように打つ。

```
exiftool -G1 -DigitalSourceType gazou.webp
```

印が残っていれば、trainedAlgorithmicMediaで終わる行が表示される。何も表示されなければ、この項目は入っていない。

消えていた場合は、同じExifToolで書き込むことができる。

```
exiftool -XMP-iptcExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia" gazou.webp
```

縮小して印が消えたWebPの画像にこれを実行すると、印が入り、もう一度調べたときにも表示された。元のファイルは、名前の後ろに `_original` が付いて同じ場所に残る。書き込んだ後でまた画像を縮小すると、そこで再び消えてしまうので、この作業はサイトに載せる直前に行う。

画像の処理を自分のプログラムで行っていて、sharpを使っているのなら、縮小の命令に `.keepMetadata()` を加えておけば、元の画像に入っている印がそのまま引き継がれる。この場合は、後から書き込む必要はない。ただし、後で述べるC2PAという署名の中にだけ印が入っている画像では引き継がれないので、元の画像を先に上の命令で調べ、何も表示されなければ、縮小した後に書き込む。

一つ注意しなければならないのは、画像によっては、AI製の印とは別に、C2PAという電子署名も入っていることである。C2PAは、ファイルが作られた後に書きかえられていないかを確かめるためのもので、署名の残っている画像にExifToolで何かを書き込むと、書きかえられた画像だと判定されてしまう。そのため、AIが作った元の画像には書き込まず、縮小した後のファイルに書き込む方がよい。縮小した後のファイルでは、たいてい署名も消えているからである。ただし、ImageMagickでJPEGの画像をJPEGのまま縮小すると、元の署名が古いまま残り、それだけで書きかえられた画像だと判定された。ImageMagickを使う場合は、WebPに変えれば署名は残らず、AI製の印だけが残る。
