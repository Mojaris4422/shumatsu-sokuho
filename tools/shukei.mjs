// 戦略担当とコスト監査役のための集計: node tools/shukei.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, TYPES, loadAll, readJsonl } from './lib.mjs';

const count = (xs, f) => xs.reduce((a, x) => { const k = f(x) ?? 'なし'; a[k] = (a[k] || 0) + 1; return a; }, {});
const show = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join('、') || 'なし';
const { kiji } = loadAll();
const neta = readJsonl('data/neta.jsonl'), saki = readJsonl('data/atsumesaki.jsonl'), kanso = readJsonl('data/kanso.jsonl'), cost = readJsonl('data/cost.jsonl');
const pub = kiji.filter((k) => k.published);
// 感想は、今載っている版へのものだけを数える
const latest = new Map(kanso.map((k) => [`${k.kiji}@${k.kaitei ?? 0}`, k.kanso]));
const hyoka = (k) => latest.get(`${k.slug}@${k.meta.kaitei ?? 0}`);
// 書き直した記事は「評価なし」に戻るので、前の版への感想も横に出す（合計には入れない）
const maeno = (k) => { const m = kanso.filter((x) => x.kiji === k.slug && (x.kaitei ?? 0) < (k.meta.kaitei ?? 0)).at(-1); return m && !hyoka(k) ? `（版${m.kaitei ?? 0}には「${m.kanso}」）` : ''; };

console.log(`# 集計\n\n## 記事`);
console.log(`公開 ${pub.length}本、審査前か止まっているもの ${kiji.length - pub.length}本`);
console.log(`種類: ${show(count(pub, (k) => TYPES[k.meta.type]))}`);
console.log(`技術解説の軸: ${show(count(pub.filter((k) => k.meta.type === 'gijutsu'), (k) => k.meta.jiku))}`);
console.log(`感想: ${show(count(pub, (k) => hyoka(k) || '評価なし'))}`);
for (const [t, name] of Object.entries(TYPES)) console.log(`  - ${name}: ${show(count(pub.filter((k) => k.meta.type === t), (k) => hyoka(k) || '評価なし'))}`);
// 技術解説の題材が、検証の話（テーマ kensho）に偏っていないか
const themeOf = new Map(neta.map((n) => [n.id, n.theme]));
const gi = pub.filter((k) => k.meta.type === 'gijutsu');
const tane = neta.filter((n) => n.jotai === '書ける' && n.fukasa >= 3);
const hoka = tane.filter((n) => !['kensho', 'musk'].includes(n.theme)); // 技術解説に向くかは、中身を見て決める
console.log(`技術解説のうち検証の話: ${gi.filter((k) => (k.meta.neta || []).some((id) => themeOf.get(id) === 'kensho')).length}/${gi.length}本。書ける深さ3以上のネタ: ${tane.length}件（検証 ${tane.filter((n) => n.theme === 'kensho').length}、マスク師匠 ${tane.filter((n) => n.theme === 'musk').length}、そのほか ${hoka.length}${hoka.length ? '：' + hoka.map((n) => `${n.id} 深さ${n.fukasa}`).join('、') : ''}）`);
for (const k of pub) console.log(`- ${k.slug}: 深さ${k.meta.fukasa}、審査${Object.values(k.shinsa.ten).reduce((a, b) => a + b, 0)}/15点、審査係の直し${(k.shinsa.naoshita || []).length}か所、感想「${hyoka(k) || '評価なし'}」${maeno(k)}`);

const themes = fs.readdirSync(path.join(ROOT, 'data/theme')).filter((f) => f.endsWith('.md')).map((f) => { const t = fs.readFileSync(path.join(ROOT, 'data/theme', f), 'utf8'); return { f, d: Number(t.match(/深さ：(\d)/)?.[1] || 0), day: t.match(/最後に動いた日：([\d-]+)/)?.[1] }; });
console.log(`\n## ネタとテーマ\nネタ ${neta.length}件。深さ: ${show(count(neta, (n) => n.fukasa))}。状態: ${show(count(neta, (n) => n.jotai))}`);
console.log(`深さ3以上のテーマ: ${themes.filter((t) => t.d >= 3).length}/${themes.length}。${themes.map((t) => `${t.f} 深さ${t.d}（${t.day}）`).join('、')}`);
console.log(`集め先: ${show(count(saki, (s) => s.jotai))}`);
const umareta = count(neta.filter((n) => n.jotai === '記事にした'), (n) => n.atsumesaki);
console.log(`記事になったネタの集め先: ${show(umareta)}`);
const kiru = saki.filter((s) => s.jotai === '候補' && s.kigen && s.kigen <= new Date().toISOString().slice(0, 10));
if (kiru.length) console.log(`期限が来た候補: ${kiru.map((s) => s.id).join('、')}`);

console.log(`\n## 重さ（係ごと）`);
for (const k of new Set(cost.map((c) => c.kakari))) {
  const r = cost.filter((c) => c.kakari === k);
  const sum = (f) => { const v = r.map(f); return v.some((x) => typeof x !== 'number') ? `${v.filter((x) => typeof x === 'number').reduce((a, b) => a + b, 0)}（不明の回あり）` : v.reduce((a, b) => a + b, 0); };
  const kara = /監査|戦略/.test(k) ? 0 : r.filter((c) => Object.values(c.kekka).every((v) => !v)).length;
  console.log(`- ${k}: ${r.length}回、${sum((c) => c.fun)}分、検索${sum((c) => c.kawari.kensaku)}、取得${sum((c) => c.kawari.shutoku)}、やり直し${sum((c) => c.kawari.yarinaoshi)}、空振り${kara}回、トークン不明${r.filter((c) => c.token === '不明').length}回`);
}
if (pub.length) {
  const min = cost.reduce((a, c) => a + (typeof c.fun === 'number' ? c.fun : 0), 0), hit = pub.filter((k) => hyoka(k) === '刺さった').length;
  console.log(`載った記事1本あたり: ${(min / pub.length).toFixed(1)}分。刺さった記事1本あたり: ${hit ? (min / hit).toFixed(1) + '分' : '評価なし'}`);
}
