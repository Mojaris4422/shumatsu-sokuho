// 書きかえを見張る道具 tools/sabun.mjs に、答えの分かっている変化を混ぜて、見つけるかを数える
//   使い方: node data/tameshi/2026-12-27-zero-kensa.mjs [調べるsabun.mjs]
//   本物の控えは読むだけ。使い捨ての場所に写し、「前の版」の側を書きかえてから道具を動かす
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tool = process.argv[2] || path.join(REPO, 'tools/sabun.mjs');
const src = '/mnt/project-files/claude-sabun/code.json.gz';
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'zero-'));
fs.mkdirSync(path.join(W, 'data/sabun'), { recursive: true }); fs.mkdirSync(path.join(W, 'hikae'));
fs.cpSync(path.join(REPO, 'tools'), path.join(W, 'tools'), { recursive: true });
fs.copyFileSync(tool, path.join(W, 'tools/sabun.mjs'));
fs.copyFileSync(path.join(REPO, 'data/sabun/shimon.tsv'), path.join(W, 'data/sabun/shimon.tsv'));

const run = (na) => {
  const r = spawnSync('node', [path.join(W, 'tools/sabun.mjs'), '--only=code', '--dry'], { env: { ...process.env, SABUN_DIR: path.join(W, 'hikae') }, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${na}: 終了コード ${r.status} ${r.stderr}`);
  return r.stdout;
};
const save = (d) => fs.writeFileSync(path.join(W, 'hikae/code.json.gz'), zlib.gzipSync(JSON.stringify(d)));
const load = () => JSON.parse(zlib.gunzipSync(fs.readFileSync(src)).toString());

// 0. 何も変えない（まちがって「変わった」と言わないか）
save(load());
const base = run('変更なし');

// 1. 変化を1ページに1つずつ混ぜる
const db = load(), used = new Set(), cases = [];
const page = (ok) => { const u = Object.keys(db).sort().find((x) => !used.has(x) && ok(db[x].lines)); used.add(u); return u; };
const add = (na, u) => cases.push([na, u]);
const isLi = (l) => /^(\*|-) /.test(l);
{ const u = page((L) => L.some((l) => / \d{2,} /.test(l))); const L = db[u].lines, i = L.findIndex((l) => / \d{2,} /.test(l)); L[i] = L[i].replace(/ (\d{2,}) /, (_, n) => ` ${Number(n) + 7} `); add('数字を1つ変える', u); }
{ const u = page((L) => L.some((l) => /\bcannot\b|can't/.test(l))); const L = db[u].lines, i = L.findIndex((l) => /\bcannot\b|can't/.test(l)); L[i] = L[i].replace(/\bcannot\b|can't/, 'can'); add('「できる」が「できない」になる', u); }
{ const u = page((L) => L.length > 40); db[u].lines.splice(20, 0, 'This older paragraph was removed from the page.'); add('1行が消える', u); }
{ const u = page((L) => L.length > 40); db[u].lines.splice(20, 1); add('1行が増える', u); }
{ const u = page((L) => L.some((l) => l.length > 900)); const L = db[u].lines, i = L.findIndex((l) => l.length > 900); L[i] = `${L[i].slice(0, 700)} 12345 ${L[i].slice(700)}`; add('長い行の後ろの方が変わる', u); }
{ const u = page((L) => L.some((l, i) => isLi(l) && isLi(L[i + 1] || ''))); const L = db[u].lines, i = L.findIndex((l, k) => isLi(l) && isLi(L[k + 1] || '') && l !== L[k + 1]); [L[i], L[i + 1]] = [L[i + 1], L[i]]; add('となり合う項目の順番が入れかわる', u); }
{ const sec = (L) => { const h = L.map((l, i) => (/^## /.test(l) ? i : -1)).filter((i) => i >= 0); return [L.findIndex((l, i) => isLi(l) && i > h[0] && i < h[1]), h[2]]; };
  const u = page((L) => { const [a, b] = sec(L); return a > 0 && b > 0; }); const L = db[u].lines, [a, b] = sec(L); const [l] = L.splice(a, 1); L.splice(b, 0, l); add('項目が別の見出しの下へ移る', u); }
{ const u = page((L) => L.length > 200); const L = db[u].lines; for (let i = 5; i < 45; i++) L[i] = `${L[i]} zz`; L[120] = `${L[120]} ATODE`; add('40か所の言い直しの後に、大事な変更が1つ', u); }
{ const u = 'https://code.claude.com/docs/en/zz-kieta-page'; db[u] = { mod: '', lines: ['# gone'] }; add('ページが消える', u); }
{ const u = page(() => true); delete db[u]; const f = path.join(W, 'data/sabun/shimon.tsv'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\n').filter((l) => !l.startsWith(`${u}\t`)).join('\n')); add('ページが増える', u); }
save(db);
const out = run('変更あり');

const sum = (t) => t.match(/書きかえ\d+、増えた\d+、消えた\d+/)[0];
console.log(`何も変えないとき: ${sum(base)}\n混ぜた変化${cases.length}件: ${sum(out)}\n`);
for (const [na, u] of cases) {
  const sec = out.split('\n### ').find((s) => s.split('\n')[0].includes(u) && !s.startsWith('#'));
  const mark = na.includes('40か所') ? (sec ? (sec.includes('ATODE') ? '全部見える' : `ページは見つけたが、大事な変更は「${sec.match(/ほか\d+か所/)?.[0] || ''}」に隠れる`) : null) : sec && '見つけた';
  console.log(`${mark ? mark : '見逃した'} | ${na} | ${u.split('/').pop()}`);
}
fs.rmSync(W, { recursive: true, force: true });
