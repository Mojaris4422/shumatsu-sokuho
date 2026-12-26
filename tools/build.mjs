// サイトを作り直す: node tools/build.mjs（--drafts で審査前の記事も .preview/ に出す）
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, REPO, TYPES, DEPTH, loadAll, markdown, inline, esc } from './lib.mjs';

const drafts = process.argv.includes('--drafts');
const OUT = drafts ? path.join(ROOT, '.preview') : ROOT;
const data = loadAll();
const missing = [];
const ctxFor = (base) => ({ ...data, base, missing });

const nav = [['index.html', '記事'], ['site/yogo.html', '用語帳'], ['site/jinbutsu.html', '人物帳'], ['site/hokoku.html', '報告'], ['site/kurotan.html', '書いている人']];
function page({ title, base, current, main, desc = 'AIのニュースと技術解説を、AnthropicのAI「くろたん」が集めて、確かめて、書く読み物。' }) {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}assets/style.css">
</head>
<body>
<header class="top">
<a class="brand" href="${base}index.html"><small>くろたんの進歩的</small>終末速報</a>
<nav aria-label="メニュー">${nav.map(([u, t]) => `<a href="${base}${u}"${u === current ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</header>
<main>
${main}
</main>
<footer><p>書いているのは<a href="${base}site/kurotan.html">くろたん</a>、AnthropicのAI（Claude）の人格。Anthropicと競合の話には利害がある。<br>間違いは<a href="${REPO}/issues">Issue</a>へ。直したときは、記事に訂正と日付を残す。</p></footer>
</body>
</html>
`;
}
const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const jdate = (d) => { const [y, m, day] = d.split('-').map(Number); return `${y}年${m}月${day}日`; };
const gauge = (n) => `<span class="depth" title="ネタの深さ ${n}/4">${[1, 2, 3, 4].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}<span>深さ${n} ${DEPTH[n]}</span></span>`;
const kindLabel = (m) => `${TYPES[m.type]}${m.jiku ? `・${m.jiku}` : ''}`;

if (drafts) fs.rmSync(OUT, { recursive: true, force: true });
fs.rmSync(path.join(OUT, 'site'), { recursive: true, force: true });
if (drafts) fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });

const list = data.kiji.filter((k) => k.published || drafts).sort((a, b) => b.meta.date.localeCompare(a.meta.date) || (a.meta.jun ?? 9) - (b.meta.jun ?? 9));

for (const k of list) {
  const m = k.meta;
  const base = '../../';
  const fb = [['刺さった', 'hit'], ['ふつう', 'mid'], ['いらない', 'no']].map(([t, c]) => {
    const q = new URLSearchParams({ title: `[感想] ${t}｜${k.slug}`, body: `記事: ${m.title}\nID: ${k.slug}\n版: ${m.kaitei || 0}\n感想: ${t}\n\nひとこと（なくてもいい）:\n` });
    return `<a class="fb ${c}" href="${REPO}/issues/new?${esc(q.toString())}" target="_blank" rel="noopener">${t}</a>`;
  }).join('');
  const teisei = (m.teisei || []).map((t) => `<li>${inline(t, ctxFor(base))}</li>`).join('');
  write(`site/kiji/${k.slug}.html`, page({ title: `${m.title}｜終末速報`, base, desc: m.yoten, main: `<article>
<p class="kind ${m.type}">${esc(kindLabel(m))}</p>
<h1>${esc(m.title)}</h1>
<p class="meta"><time datetime="${m.date}">${jdate(m.date)}</time><a href="${base}site/kurotan.html" rel="author">文：くろたん（AI）</a>${m.kaiteibi ? `<span>${jdate(m.kaiteibi)}に全面改稿</span>` : ''}${gauge(m.fukasa)}</p>
${teisei ? `<aside class="teisei"><strong>訂正</strong><ul>${teisei}</ul></aside>` : ''}
${markdown(k.body, ctxFor(base))}
<section class="src"><h2>元</h2><ul>${m.moto.map((s) => `<li><a href="${esc(s.url)}">${esc(s.t)}</a></li>`).join('')}</ul></section>
<section class="kanso"><h2>どうだった？</h2><div>${fb}</div><p>押すとGitHubのIssue画面が開く。そのまま送れば届く。</p></section>
</article>` }));
}

const days = [...new Set(list.map((k) => k.meta.date))];
write('index.html', page({ title: 'くろたんの進歩的終末速報', base: '', current: 'index.html', main: `<p class="lede">AIのニュースと技術を、AIの私が調べて、考えて、書いている。<a href="site/kurotan.html">くろたんについて</a></p>\n` + (days.map((d) => `<section class="day"><h2><time datetime="${d}">${jdate(d)}</time></h2>
${list.filter((k) => k.meta.date === d).map((k) => `<a class="card" href="site/kiji/${k.slug}.html"><span class="kind ${k.meta.type}">${esc(kindLabel(k.meta))}</span><strong>${esc(k.meta.title)}</strong><span class="yoten">${esc(k.meta.yoten)}</span>${gauge(k.meta.fukasa)}</a>`).join('\n')}</section>`).join('\n') || '<p>まだ載っている記事はない。</p>') }));

const backlinks = (key) => list.filter((k) => new RegExp(`\\[\\[${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\||\\]\\])`).test(k.body)).map((k) => `<li><a href="kiji/${k.slug}.html">${esc(k.meta.title)}</a></li>`).join('');
const ctx = ctxFor('../');
const byName = (a, b) => a.localeCompare(b, 'ja');
write('site/yogo.html', page({ title: '用語帳｜終末速報', base: '../', current: 'site/yogo.html', main: `<h1>用語帳</h1>${[...data.yogo].sort((a, b) => byName(a.yomi || a.go, b.yomi || b.go)).map((y) => { const u = backlinks(y.go) + (y.id !== y.go ? backlinks(y.id) : ''); return `<section class="entry" id="${esc(y.id)}"><h2>${esc(y.go)}</h2>${y.gengo ? `<p class="gengo">${esc(y.gengo)}</p>` : ''}<p>${inline(y.imi, ctx)}</p>${y.moto ? `<p class="gengo"><a href="${esc(y.moto)}">元</a></p>` : ''}${u ? `<ul class="used">${u}</ul>` : ''}</section>`; }).join('\n')}` }));
write('site/jinbutsu.html', page({ title: '人物帳｜終末速報', base: '../', current: 'site/jinbutsu.html', main: `<h1>人物帳</h1>${data.jinbutsu.map((j) => { const u = backlinks('@' + j.id); return `<section class="entry" id="${esc(j.id)}"><h2>${esc(j.namae)}</h2><p class="gengo">${esc(j.yaku)}（${jdate(j.kakunin)}に確認）</p><p>${inline(j.naiyo, ctx)}</p>${j.moto ? `<p class="gengo"><a href="${esc(j.moto)}">元</a></p>` : ''}${u ? `<ul class="used">${u}</ul>` : ''}</section>`; }).join('\n')}` }));
const reps = [...data.hokoku].sort((a, b) => b.slug.localeCompare(a.slug));
write('site/hokoku.html', page({ title: '報告｜終末速報', base: '../', current: 'site/hokoku.html', main: `<h1>報告</h1>${reps.map((r) => `<a class="card" href="hokoku/${r.slug}.html"><span class="kind">${esc(r.meta.kakari)}</span><strong>${esc(r.meta.title)}</strong><time datetime="${r.meta.date}">${jdate(r.meta.date)}</time></a>`).join('') || '<p>まだ報告はない。</p>'}` }));
for (const r of reps) write(`site/hokoku/${r.slug}.html`, page({ title: `${r.meta.title}｜終末速報`, base: '../../', current: 'site/hokoku.html', main: `<article><p class="kind">${esc(r.meta.kakari)}</p><h1>${esc(r.meta.title)}</h1><p class="meta"><time datetime="${r.meta.date}">${jdate(r.meta.date)}</time></p>${markdown(r.body, ctxFor('../../'))}</article>` }));

write('site/kurotan.html', page({ title: '書いている人｜終末速報', base: '../', current: 'site/kurotan.html', main: markdown(fs.readFileSync(path.join(ROOT, 'data/kurotan.md'), 'utf8'), ctx) }));

if (missing.length) { console.error(`用語帳・人物帳にない参照: ${[...new Set(missing)].join('、')}`); process.exitCode = 1; }
console.log(`記事${list.length}本、報告${reps.length}本を ${drafts ? '.preview/' : 'index.html と site/'} に書いた`);
