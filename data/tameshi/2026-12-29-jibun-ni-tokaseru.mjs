// 赤い行と取り消し線の場所を乱数で決めた見積書を作る。答えは別のファイルに書き、画面には出さない
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire('/tmp/')('playwright');
const out = process.argv[2];
const names = ['蛍光灯','LED灯','安定器','ブレーカー','電線','分電盤','換気扇','コンセント','スイッチ','配管','端子台','リレー'];
const pick = n => [...names.keys()].sort(() => Math.random() - .5).slice(0, n);
const red = pick(3), old = pick(3), key = [];
const rows = names.map((n, i) => {
  const a = 1000 + Math.floor(Math.random() * 200) * 10, b = a + 10 + Math.floor(Math.random() * 60) * 10;
  const first = Math.random() < .5; // 古い値段を左に置くか右に置くか
  const cell = old.includes(i) ? (first ? `<s>${a}円</s> ${b}円` : `${b}円 <s>${a}円</s>`) : `${a}円`;
  key.push({ n, haiban: red.includes(i), ima: old.includes(i) ? b : a, nihon: old.includes(i) });
  return `<tr style="${red.includes(i) ? 'background:#f66' : ''}"><td>${n}</td><td>${cell}</td></tr>`;
});
const b = await chromium.launch(); const p = await b.newPage();
await p.setContent(`<meta charset=utf-8><style>*{print-color-adjust:exact;font-size:14px}td{border:1px solid;padding:6px}</style><p>赤く塗った行は廃番です。線を引いた値段は古い値段です。</p><table>${rows.join('')}</table>`);
await p.pdf({ path: out + '/mitsumori.pdf', format: 'A4', printBackground: true }); await b.close();
fs.writeFileSync(out + '/kotae.json', JSON.stringify(key.filter(k => k.haiban || k.nihon), null, 1));
