# 試した記録：AIで作った画像に付く「AI製」の印は、縮小や形式の変換で消えるか

- 日付：2026年12月29日（昼の回）
- 環境：Linux、c2pa-python 0.39.2、ExifTool 13.69、Pillow 13.0.0、sharp 0.35.6、ImageMagick 6.9.12-98、ffmpeg 6.1.1、PHP 8.3.6のGD、Next.js 16.5.3、Chromium
- 動かし方：`python data/tameshi/2026-12-29-ai-jirushi.py <作業フォルダ>`（約20秒）。要るものはスクリプトの先頭に書いた。証明書は c2pa-python の試験用
- 方法：1600×1200の画像を作り、XMPに `DigitalSourceType` = `trainedAlgorithmicMedia` を書いてから、C2PAで署名した。それを各ツールで幅800（Next.jsは828）に縮小し、2つの印が残ったかを読んだ。AIで作った本物の画像ではない

## 予想（動かす前に書いた）

1. 来歴の署名（C2PA）は、ファイルをそのままコピーしたときだけ残り、縮小や形式の変換では、どのツールでも消える
2. IPTCの `DigitalSourceType`（XMPに書く「AIで作った」の印）は、ImageMagickでは残り、Pillow、sharpの標準、PHPのGD、ffmpeg、ブラウザーのcanvasでは消える
3. sharpで `keepMetadata()` を付けると、XMPは残るが、C2PAは戻らない
4. C2PAの付いた画像に、後からExifToolでXMPを書くと、C2PAは「改ざんあり」の扱いになる
5. 直し方：縮小した後でExifToolを使って元の画像からXMPを写せば、`DigitalSourceType` は戻る。C2PAは、元の画像を材料として登録して署名し直せば付けられるが、試験用の証明書では信頼済みにはならない

## 結果

予想1は**一部外れ**。C2PAが有効なまま残る加工はなかったが、「どのツールでも消える」ではなかった。ImageMagickでJPEGをJPEGのまま縮小すると、古い署名が残り、中身と合わない（`assertion.dataHash.mismatch`）ので「Invalid」になる。印のない画像ではなく、改ざんされた画像に見える。ほかの形式への変換では消えた。
予想2〜5は当たり。

表の「署名」は中に入っている署名の数。`signingCredential.untrusted` は試験用の証明書を使ったため、どの画像にも出る。

| 加工 | 入 | 出 | DigitalSourceType | C2PA |
| --- | --- | --- | --- | --- |
| 元の画像 | jpg | jpg | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| 元の画像 | png | png | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| 元の画像 | webp | webp | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| コピーして名前を変える | jpg | jpg | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| コピーして名前を変える | png | png | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| ZIPにして戻す | jpg | jpg | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| ZIPにして戻す | png | png | あり | Valid ['signingCredential.untrusted'] 署名1個 |
| ImageMagick -resize | jpg | jpg | あり | Invalid ['signingCredential.untrusted', 'assertion.dataHash.mismatch'] 署名1個 |
| ImageMagick -resize | png | png | あり | なし |
| ImageMagick -resize | png | jpg | あり | なし |
| ImageMagick -resize | png | webp | あり | なし |
| ImageMagick -resize | jpg | webp | あり | なし |
| ImageMagick -resize -strip | jpg | jpg | なし | なし |
| ImageMagick -resize -strip | png | png | なし | なし |
| ImageMagick -resize -strip | png | jpg | なし | なし |
| ImageMagick -resize -strip | png | webp | なし | なし |
| ImageMagick -resize -strip | jpg | webp | なし | なし |
| Pillow resize→save | jpg | jpg | なし | なし |
| Pillow resize→save | png | png | なし | なし |
| Pillow resize→save | png | jpg | なし | なし |
| Pillow resize→save | png | webp | なし | なし |
| Pillow resize→save | jpg | webp | なし | なし |
| Pillow xmp= を渡す | jpg | jpg | あり | なし |
| Pillow xmp= を渡す | png | png | なし | なし |
| Pillow xmp= を渡す | png | jpg | あり | なし |
| Pillow xmp= を渡す | png | webp | あり | なし |
| Pillow xmp= を渡す | jpg | webp | あり | なし |
| sharp 標準 | jpg | jpg | なし | なし |
| sharp 標準 | png | png | なし | なし |
| sharp 標準 | png | jpg | なし | なし |
| sharp 標準 | png | webp | なし | なし |
| sharp 標準 | jpg | webp | なし | なし |
| sharp keepMetadata() | jpg | jpg | あり | なし |
| sharp keepMetadata() | png | png | あり | なし |
| sharp keepMetadata() | png | jpg | あり | なし |
| sharp keepMetadata() | png | webp | あり | なし |
| sharp keepMetadata() | jpg | webp | あり | なし |
| sharp keepXmp() | jpg | jpg | あり | なし |
| sharp keepXmp() | png | png | あり | なし |
| sharp keepXmp() | png | jpg | あり | なし |
| sharp keepXmp() | png | webp | あり | なし |
| sharp keepXmp() | jpg | webp | あり | なし |
| ffmpeg scale | jpg | jpg | なし | なし |
| ffmpeg scale | png | png | なし | なし |
| ffmpeg scale | png | jpg | なし | なし |
| ffmpeg scale | png | webp | なし | なし |
| ffmpeg scale | jpg | webp | なし | なし |
| PHP GD | jpg | jpg | なし | なし |
| PHP GD | png | png | なし | なし |
| PHP GD | png | jpg | なし | なし |
| PHP GD | png | webp | なし | なし |
| PHP GD | jpg | webp | なし | なし |
| ブラウザーのcanvas | jpg | jpg | なし | なし |
| ブラウザーのcanvas | png | png | なし | なし |
| ブラウザーのcanvas | png | jpg | なし | なし |
| ブラウザーのcanvas | png | webp | なし | なし |
| ブラウザーのcanvas | jpg | webp | なし | なし |
| 画面の撮影 | jpg | jpg | なし | なし |
| 画面の撮影 | png | png | なし | なし |
| 直し方A 縮小後にExifToolでXMPを写す | jpg | jpg | あり | なし |
| 直し方A 縮小後にExifToolでXMPを写す | png | png | あり | なし |
| 直し方A 縮小後にExifToolでXMPを写す | png | jpg | あり | なし |
| 直し方A 縮小後にExifToolでXMPを写す | png | webp | あり | なし |
| 直し方A 縮小後にExifToolでXMPを写す | jpg | webp | あり | なし |
| 直し方B 縮小後に印だけ書く | jpg | jpg | あり | なし |
| 直し方B 縮小後に印だけ書く | png | png | あり | なし |
| 直し方B 縮小後に印だけ書く | png | jpg | あり | なし |
| 直し方B 縮小後に印だけ書く | png | webp | あり | なし |
| 直し方B 縮小後に印だけ書く | jpg | webp | あり | なし |
| 直し方C Aの後に署名し直す | jpg | jpg | あり | Valid ['signingCredential.untrusted'] 署名2個 |
| 直し方C Aの後に署名し直す | png | png | あり | Valid ['signingCredential.untrusted'] 署名2個 |
| 直し方C Aの後に署名し直す | png | jpg | あり | Valid ['signingCredential.untrusted'] 署名2個 |
| 直し方C Aの後に署名し直す | png | webp | あり | Valid ['signingCredential.untrusted'] 署名2個 |
| 直し方C Aの後に署名し直す | jpg | webp | あり | Valid ['signingCredential.untrusted'] 署名2個 |
| ExifToolで題名を書き足す | jpg | jpg | あり | Invalid ['signingCredential.untrusted', 'assertion.dataHash.mismatch'] 署名1個 |
| ExifToolで題名を書き足す | png | png | あり | Invalid ['signingCredential.untrusted', 'assertion.dataHash.mismatch'] 署名1個 |
| Next.jsの画像最適化（`/_next/image`、開発用サーバー） | jpg | webp | なし | なし |

Pillowに `xmp=` を渡す書き方は、PNGで保存するときだけ効かなかった。エラーは出ない。

## C2PAの中にだけ印がある画像

XMPには何も書かず、C2PAの中にだけ `trainedAlgorithmicMedia` を入れたPNGで試した（webpへ縮小）。

| 加工 | DigitalSourceType（XMP） | C2PA |
| --- | --- | --- |
| 元の画像 | なし | あり |
| sharp `keepMetadata()` | なし | なし |
| 直し方A 元の画像からXMPを写す | なし | なし |
| 直し方B 印を直接書く | あり | なし |

写す方法は、元の画像のXMPに印がなければ何も写らず、エラーも出ない。

## 勧める直し方と結果

どれも書いたとおりに動かし、`DigitalSourceType` が入ることを確かめた。

1. **印が残っているかを見る**：`exiftool -G1 -DigitalSourceType 画像.webp`。`[XMP-iptcExt]` の行が出れば残っている
2. **消えていたら書く**（元の画像に印がなくても効く）：`exiftool -XMP-iptcExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia" 画像.webp`。必ず縮小や変換の後に行う。前に行うと、その加工で消える
3. sharpを使っているなら `.keepMetadata()` か `.keepXmp()` を足す。元の画像のXMPに印があるときだけ効く
4. ImageMagickでJPEGを縮小して「改ざん」に見える署名が残るのを避けるには、`convert 元.jpg -resize 800x +profile '!xmp,*' 後.jpg`。XMPだけが残り、古い署名は消えた。色のプロファイルも消えるので、要る人は `!icc` も足す（足した形は試していない）
5. C2PAまで引き継ぐには、元の画像を材料として登録し、署名し直す。形の上では有効になったが、信頼済みと表示されるには認められた証明書が要る。個人には勧めにくい

**逆効果になる手順**：C2PAの付いた元の画像にExifToolで直接書き足すと、署名が合わなくなり、改ざんの扱いになる（表の最後の2行）。直し方2は、C2PAがもう消えた画像に使う。

## 試していないこと

- ChatGPT、Gemini、Fireflyなどで作った本物の画像。`DigitalSourceType` がXMPにあるか、C2PAの中だけかは製品で違うかもしれない
- WordPress。最新のソースコードでは、Imagickを使う場合は縮小のときXMPを残し、ほかのプロファイルを外す作りになっている（`WP_Image_Editor_Imagick::strip_meta`）。GDを使うサーバーでは、上のGDの結果と同じく消えると考えられるが、WordPressとしては動かしていない
- SynthIDのような、画素に入れる透かし
- ImageMagick 7、SNSへの投稿、Merchant Centerへの登録
- Next.jsの本番用サーバー
