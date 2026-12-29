// 使い方: node 2026-12-29-pdf-todoku.mjs <出力フォルダ>
// 見積書、グラフ、文章、スキャンの4ページのPDFと、同じ見積書を120ページにしたPDFを作る。中身は全部つくりもの。
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const out = process.argv[2];
const css = `<style>@page{size:A4;margin:18mm}body{font:11pt/1.7 "WenQuanYi Zen Hei"}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #333;padding:3px 6px}.p{break-after:page}.del{color:#c00;text-decoration:line-through}.hai{background:#f4a6a6}</style>`;
const hin = ['蛍光灯 40W','LED灯 20W','安定器','ブレーカー 20A','電線 2.0mm 100m','コンセント','スイッチ','分電盤','換気扇','端子台','圧着端子 100個','結束バンド'];
const gyo = hin.map((h,i)=>{const t=(1200+i*370).toLocaleString();const s=(1500+i*410).toLocaleString();
  const hai=[0,2,8].includes(i);const kae=[3,4,7].includes(i);
  return `<tr class="${hai?'hai':''}"><td>${h}</td><td>${kae?`<span class="del">${t}円</span> ${s}円`:`${t}円`}</td><td>${10+i}</td></tr>`}).join('');
const mitsu = `<h2>見積書</h2><p>赤く塗った行は廃番です。線を引いた値段は古い値段です。</p><table><tr><th>品名</th><th>単価</th><th>数量</th></tr>${gyo}</table>`;
const bars=[42,55,38,71,64,90].map((v,i)=>`<rect x="${40+i*80}" y="${220-v*2}" width="50" height="${v*2}" fill="#36c"/><text x="${48+i*80}" y="240" font-size="13">${i+1}月</text>`).join('');
const graph=`<h2>月ごとの売上</h2><svg width="560" height="260"><line x1="30" y1="220" x2="540" y2="220" stroke="#000"/>${bars}</svg><p>棒の高さが売上を表します。</p>`;
const bun='当社では、年度の初めに設備の点検計画を立て、毎月の第一週に現場を回っています。点検で見つかった不具合は、その日のうちに記録し、部品の手配が要るものと、現場で直せるものに分けます。';
const bunsho=`<h2>点検の手引き</h2>`+Array.from({length:9},(_,i)=>`<p>${i+1}. ${bun}</p>`).join('');
const b = await chromium.launch(); const pg = await b.newPage();
await pg.setContent(css+mitsu); await pg.setViewportSize({width:794,height:1123});
const shot=(await pg.screenshot()).toString('base64');
await pg.setContent(css+`<div class=p>${mitsu}</div><div class=p>${graph}</div><div class=p>${bunsho}</div><img style="width:100%" src="data:image/png;base64,${shot}">`);
await pg.pdf({path:`${out}/yon.pdf`,preferCSSPageSize:true,printBackground:true});
await pg.setContent(css+Array.from({length:120},(_,i)=>`<div class=p><p>${i+1}ページ目</p>${mitsu}</div>`).join('').replace(/<div class=p>(?!.*<div class=p>)/s,'<div>'));
await pg.pdf({path:`${out}/hyakunijuu.pdf`,preferCSSPageSize:true,printBackground:true});
await b.close();
