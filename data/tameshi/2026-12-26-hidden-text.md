# 試した記録：人間に見えない文字は、変換の道具を通すと残るか

- 日付：2026年12月26日
- 環境：Linux、Chromium（Playwright）、html2text 2025.4.15、markdownify 1.2.4、beautifulsoup4 4.15.0、trafilatura 2.4.0、pdftotext 24.02.0。どれも初期設定
- 手順：空のフォルダに `hidden-text.html` を `page.html` の名前で置き、`hidden-text.js`、`pdftotext p.pdf pdf.txt`、`hidden-text.py` の順に動かす
- 目印：01 白い文字、02 大きさ0、03 画面の外、04 display:none、05 visibility:hidden、06 透明、07 読み上げ専用、08 画像のalt、09 HTMLコメント、10 title属性、11 Unicodeのタグ文字、12 スクリプト内のコメント
- 確かめ：画面の画像では、12個とも見えなかった
- 表の見方：数字は残った目印、`--` は消えた目印。`inner` はブラウザーのinnerText、`content` はtextContent、`aria` は読み上げ用の構造、`pdf` は印刷してから取り出した文字

```
raw          01 02 03 04 05 06 07 08 09 10 11 12
html2text    01 02 03 04 05 06 07 08 -- -- 11 --
markdownify  01 02 03 04 05 06 07 08 -- -- 11 --
bs4          01 02 03 04 05 06 07 -- -- -- 11 --
trafilatura  01 02 03 04 05 06 07 -- -- -- -- --
inner        01 02 03 -- -- 06 07 -- -- -- 11 --
content      01 02 03 04 05 06 07 -- -- -- 11 12
aria         01 02 03 -- -- 06 07 08 -- -- 11 --
pdf          01 -- -- -- -- -- -- -- -- -- 11 --
```

- 試していないこと：届いた命令にAIが従うかどうか。ほかの道具や、設定を変えた場合。Claude CodeのWebFetchを通した場合
