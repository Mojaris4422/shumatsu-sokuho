import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { ROOT, REPO, SITE, TYPES, loadAll, readJsonl } from '../../../../tools/lib.mjs';
import { MEYASU, sentences, sokutei } from '../../../../tools/bun.mjs';

const drafts = process.argv.includes('--drafts');
const tryExternal = process.argv.includes('--external');
const OUT = drafts ? path.join(ROOT, '.preview') : ROOT;
const ng = [], unsure = [];
const has = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);

// 1. 必須項目
const need = {
  'data/neta.jsonl': ['id', 'hizuke', 'midashi', 'youyaku', 'moto', 'atsumesaki', 'fukasa', 'jotai'],
  'data/atsumesaki.jsonl': ['id', 'namae', 'url', 'jotai', 'yomikata', 'hajime'],
  'data/yogo.jsonl': ['id', 'go', 'imi'],
  'data/jinbutsu.jsonl': ['id', 'namae', 'yaku', 'naiyo', 'kakunin', 'moto'],
  'data/cost.jsonl': ['kakari', 'hajime', 'model', 'token', 'kawari', 'kekka'],
  'data/dekinakatta.jsonl': ['hizuke', 'yaritakatta', 'riyu', 'saichosen'],
  'data/henka.jsonl': ['id', 'mitsuketa', 'itsu', 'muki', 'seihin', 'naiyo', 'kakunin', 'happyo', 'moto'],
  'data/kanso.jsonl': ['issue', 'kiji', 'kaitei', 'kanso', 'hizuke'],
};
let data;
try {
  for (const [f, keys] of Object.entries(need)) {
    const seen = new Set();
    readJsonl(f).forEach((r, i) => {
      for (const k of keys) if (!has(r[k])) ng.push(`${f} ${i + 1}件目: ${k} がない`);
      if (r.id && seen.has(r.id)) ng.push(`${f}: id「${r.id}」が重なっている`);
      seen.add(r.id);
    });
  }
  data = loadAll();
} catch (e) { console.log(`NG ${e.message}`); process.exit(1); }

const netaIds = new Set(readJsonl('data/neta.jsonl').map((n) => n.id));
for (const k of data.kiji) {
  const m = k.meta;
  for (const f of ['title', 'type', 'date', 'fukasa', 'yoten', 'neta', 'moto', 'session']) if (!has(m[f])) ng.push(`${k.file}: ${f} がない`);
  if (m.type && !TYPES[m.type]) ng.push(`${k.file}: type「${m.type}」は使えない`);
  if (m.type === 'gijutsu' && !(m.fukasa >= 3)) ng.push(`${k.file}: 技術解説なのに深さが${m.fukasa}`);
  if (m.type === 'gijutsu' && !has(m.jiku)) ng.push(`${k.file}: 技術解説なのに jiku がない`);
  if (m.type === 'shasetsu' && !(m.fukasa >= 3)) ng.push(`${k.file}: 論考なのに深さが${m.fukasa}`);
  if (m.type === 'news' && !(m.fukasa >= 2)) ng.push(`${k.file}: ニュースなのに深さが${m.fukasa}`);
  for (const s of m.moto || []) if (!has(s.t) || !/^https?:\/\//.test(s.url || '')) ng.push(`${k.file}: moto に見出しかURLの抜け`);
  for (const n of m.neta || []) if (!netaIds.has(n)) ng.push(`${k.file}: ネタ帳に ${n} がない`);
  // 文体のうち、機械で分かるものだけを見る（docs/BUNTAI.md）
  const [honbun, hitokoto] = k.body.replace(/```[\s\S]*?```/g, '').split('## くろたんのひとこと');
  const kuro = m.kutyo === 'くろたん'; // 全文をくろたんの口調で書く記事
  if (kuro && m.type === 'news') ng.push(`${k.file}: ニュースは「だ・である」で書く`);
  if (!kuro && hitokoto === undefined) ng.push(`${k.file}: 「くろたんのひとこと」がない`);
  for (const [re, why] of [
    [/[^。\n]*(?:だよ|だね|よね|かな|でね|の？|よ？)[。？\n][^\n]*/, '本文に話し言葉がある'],
    [/[^。\n]*師匠[^。\n]*/, '本文に「師匠」がある'],
    [/[^。\n]*(?:私を作った|読めなかった|読めていない|直接読めず)[^。\n]*/, '本文に作業の事情か断り書きがある'],
    [/(?:^|。)(?:理由は|答えは)、[^。\n]*/m, '「理由は、」「答えは、」で始まる文がある'],
  ].slice(kuro ? 1 : 0)) { const hit = honbun.match(re); if (hit) ng.push(`${k.file}: ${why} → ${hit[0].trim().slice(0, 40)}`); }
  // 文章の関門（2026年12月26日の夜から）。それより前に載った記事には当てない
  const atarashii = m.date >= '2026-12-27' || !k.shinsa || has(k.shinsa.bun?.toi);
  if (atarashii && !kuro) {
    const s = sokutei(k);
    if (s.heikin < MEYASU.heikin || s.mijikai > MEYASU.mijikai) ng.push(`${k.file}: 文が短すぎる（平均${s.heikin.toFixed(0)}字、20字以下${(s.mijikai * 100).toFixed(0)}%）。省いた「何が」「何を」「なぜ」を戻す。node tools/bun.mjs ${k.slug}`);
    if (s.taigen) ng.push(`${k.file}: 体言止めが${s.taigen}つある`);
  }
  if (atarashii && kuro && m.type === 'gijutsu') ng.push(`${k.file}: 技術解説は「だ・である」で書き、くろたんの口調は最後のひとことだけにする`);
  if (atarashii && k.shinsa?.yukisaki === '載せる') {
    const toi = k.shinsa.bun?.toi || [];
    const nashi = sentences(k).filter((s) => s.kind !== 'ひとこと' && !toi.some((t) => t.bun?.length >= Math.min(12, s.t.length) && s.t.startsWith(t.bun) && has(t.kotae)));
    if (!has(k.shinsa.bun?.honyaku)) ng.push(`data/shinsa/${k.slug}.json: 翻訳記事に見えないかの確認（bun の honyaku）がない`);
    if (nashi.length) ng.push(`data/shinsa/${k.slug}.json: 問いと答えがない文が${nashi.length}つある（例：「${nashi[0].t.slice(0, 24)}」）。答えが記事にないなら、載せずに直す`);
  }
  if (k.shinsa) {
    for (const f of ['session', 'hizuke', 'yukisaki', 'ten', 'jijitsu', 'links', 'bun']) if (!has(k.shinsa[f])) ng.push(`data/shinsa/${k.slug}.json: ${f} がない`);
    if (k.shinsa.session === m.session) ng.push(`${k.file}: 書いたセッションと審査したセッションが同じ`);
    const ten = Object.values(k.shinsa.ten || {}).reduce((a, b) => a + b, 0);
    if (k.shinsa.yukisaki === '載せる' && m.type !== 'musk' && ten < 10) ng.push(`data/shinsa/${k.slug}.json: ${ten}点で「載せる」になっている`);
  }
}

// 2. 作り直して、リンクを見る
const b = spawnSync('node', ['tools/build.mjs', ...(drafts ? ['--drafts'] : [])], { cwd: ROOT, encoding: 'utf8' });
if (b.status !== 0) ng.push(`build: ${b.stderr.trim()}`);
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []) : [];
const pages = [path.join(OUT, 'index.html'), ...walk(path.join(OUT, 'site'))];
const external = new Map();
let internal = 0;
for (const f of pages) {
  const html = fs.readFileSync(f, 'utf8');
  for (const [, raw] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = raw.replaceAll('&amp;', '&');
    if (/^https?:/.test(u)) { if (!u.includes('/issues/new?') && !u.startsWith(SITE) && !/^https:\/\/(x\.com\/intent|social-plugins\.line\.me|b\.hatena\.ne\.jp\/entry\/panel)/.test(u)) external.set(u, path.relative(OUT, f)); continue; }
    internal++;
    const [file, hash] = u.split('#');
    const target = file ? path.resolve(path.dirname(f), file) : f;
    if (!fs.existsSync(target)) ng.push(`${path.relative(OUT, f)}: ${u} の行き先がない`);
    else if (hash && !fs.readFileSync(target, 'utf8').includes(`id="${hash}"`)) ng.push(`${path.relative(OUT, f)}: ${u} の場所がない`);
  }
}
// 自分のリポジトリを指すリンクは、pushする前でも手元のファイルで確かめる
let opened = 0;
const rest = [];
for (const [u, from] of external) {
  if (u.startsWith(`${REPO}/blob/main/`)) {
    if (fs.existsSync(path.join(ROOT, decodeURI(u.slice(`${REPO}/blob/main/`.length).split('#')[0])))) opened++;
    else ng.push(`${from}: ${u} のファイルがない`);
  } else rest.push([u, from]);
}
const curl = (u) => new Promise((ok) => execFile('curl', ['-sL', '-o', '/dev/null', '-w', '%{http_code}', '-m', '15', u], (_, out) => ok(String(out || '000'))));
if (tryExternal) await Promise.all(rest.map(async ([u, from]) => {
  const code = await curl(u);
  if (/^2/.test(code)) opened++;
  else if (code === '404' || code === '410') ng.push(`${from}: ${u} が${code}`);
  else unsure.push(`${u}（${code}）`);
}));
else {
  // 審査係がWebFetchで開いたと記録したリンクは、確かめた数に入れる
  const seen = new Set(data.kiji.flatMap((k) => k.shinsa?.links || []).filter((l) => /開けた/.test(l.kekka)).map((l) => l.url));
  for (const [u] of rest) if (seen.has(u)) opened++; else unsure.push(u);
}

// 3. スマホ幅
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const shots = path.join(ROOT, '.preview/shots');
fs.mkdirSync(shots, { recursive: true });
for (const width of [360, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 780 } });
  for (const f of pages) {
    await page.goto(pathToFileURL(f).href);
    const r = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const inScroller = (e) => e.closest('pre,.table');
      const over = [...document.body.querySelectorAll('*')].filter((e) => !inScroller(e) && e.getBoundingClientRect().right > w + 1).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}「${e.textContent.trim().slice(0, 20)}」`);
      const small = [...document.querySelectorAll('.fb,.sh:not([hidden]),.top nav a')].filter((e) => e.getBoundingClientRect().height < 40).length;
      const yoko = [...document.querySelectorAll('pre')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => ({ t: e.textContent.trim().slice(0, 24), bun: (e.textContent.match(/[ぁ-んァ-ヶ一-龠]/g) || []).length > 40 }));
      return { yoko, scroll: document.documentElement.scrollWidth > w, over, small };
    });
    const name = path.relative(OUT, f);
    if (r.scroll || r.over.length) ng.push(`${name}: ${width}pxで横にはみ出す ${r.over.join('、')}`);
    for (const y of r.yoko) if (y.bun) ng.push(`${name}: ${width}pxで日本語の文例が横スクロールになる「${y.t}」。\`\`\`text か \`\`\`markdown を付ける`);
    if (width === 390 && r.yoko.length) console.log(`横に送るコード ${name}: ${r.yoko.map((y) => `「${y.t}」`).join('、')}`);
    if (r.small) ng.push(`${name}: ${width}pxで押す場所が低すぎる（${r.small}か所）`);
    if (width === 390) await page.screenshot({ path: path.join(shots, name.replaceAll('/', '_').replace('.html', '.png')), fullPage: true });
  }
  await page.close();
}
// 4. RSS：読める形か、載っている記事と数が合うか
const feed = fs.readFileSync(path.join(OUT, 'feed.xml'), 'utf8');
const fp = await browser.newPage();
const items = await fp.evaluate((x) => { const d = new DOMParser().parseFromString(x, 'application/xml'); return d.querySelector('parsererror') ? -1 : d.querySelectorAll('item').length; }, feed);
const want = Math.min(30, data.kiji.filter((k) => k.published || drafts).length);
if (items !== want) ng.push(`feed.xml: ${items < 0 ? 'XMLとして読めない' : `${items}本しかない（${want}本のはず）`}`);
// 5. 内部の記録（思索ノートと報告）へのリンクが、サイトに出ていないか
for (const f of pages) for (const w of ['data/shisaku', 'data/hokoku']) if (fs.readFileSync(f, 'utf8').includes(w)) ng.push(`${path.relative(OUT, f)}: 内部の記録 ${w} へのリンクがある`);
await browser.close();

console.log(`${drafts ? '審査前もふくむ' : '公開する形の'}${pages.length}ページ、中のリンク${internal}本、外のリンク${external.size}本（確かめた${opened}本）、幅360/390px`);
for (const u of unsure) console.log(`未確認 ${u}`);
for (const n of ng) console.log(`NG ${n}`);
console.log(ng.length ? `結果: NG ${ng.length}件` : `結果: NGなし${unsure.length ? '（未確認あり。WebFetchで開くこと）' : ''}`);
process.exit(ng.length ? 1 : 0);
