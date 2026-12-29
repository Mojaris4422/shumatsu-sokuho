// 使い方: node 2026-12-29-pdf-zu.mjs <PDFの出力フォルダ> <PNGの出力フォルダ>
// 「見積書の赤い行」に載せる図。試しと同じ見積書の初めの6行を、スマホでも読める幅に組み直したPDFにして、画像にする。
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [, , out, png] = process.argv;
const hin = [['蛍光灯 40W', '1,200', '', 10, 1], ['LED灯 20W', '1,570', '', 11], ['安定器', '1,940', '', 12, 1], ['ブレーカー 20A', '2,310', '2,730', 13], ['電線 2.0mm 100m', '2,680', '3,140', 14], ['コンセント', '3,050', '', 15]];
const b = await chromium.launch(); const pg = await b.newPage();
for (const kotoba of [false, true]) {
  const na = kotoba ? 'ato' : 'mae';
  const gyo = hin.map(([h, t, s, n, hai]) => `<tr class="${hai ? 'hai' : ''}"><td>${hai && kotoba ? '【廃番】' : ''}${h}</td><td>${s ? `<span class="del">${kotoba ? '旧' : ''}${t}円</span> ${kotoba ? '新' : ''}${s}円` : `${t}円`}</td><td>${n}</td></tr>`).join('');
  await pg.setContent(`<style>@page{size:112mm 67mm;margin:3mm}body{margin:0;font:11pt/1.7 "WenQuanYi Zen Hei"}p{margin:0 0 2mm;font-size:10pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #333;padding:2px 5px}.del{color:#c00;text-decoration:line-through}.hai{background:#f4a6a6}</style><p>赤く塗った行は廃番です。線を引いた値段は古い値段です。</p><table><tr><th>品名</th><th>単価</th><th>数量</th></tr>${gyo}</table>`);
  await pg.pdf({ path: `${out}/zu-${na}.pdf`, preferCSSPageSize: true, printBackground: true });
  execFileSync('pdftoppm', ['-r', '200', '-l', '1', '-singlefile', '-png', `${out}/zu-${na}.pdf`, `${png}/2026-12-29-pdf-shirushi-${na}`]);
  console.log(na, execFileSync('pdftotext', ['-layout', `${out}/zu-${na}.pdf`, '-']).toString());
}
await b.close();
