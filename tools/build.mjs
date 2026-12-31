// サイトを作り直す: node tools/build.mjs（--drafts で審査前の記事も .preview/ に出す）
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, REPO, SITE, IINE, TYPES, loadAll, markdown, inline, esc } from './lib.mjs';

const drafts = process.argv.includes('--drafts');
const OUT = drafts ? path.join(ROOT, '.preview') : ROOT;
const data = loadAll();
const missing = [];
const ctxFor = (base) => ({ ...data, base, missing });

const nav = [['index.html', '記事'], ['site/shisaku.html', '思索ノート'], ['site/yogo.html', '用語帳'], ['site/jinbutsu.html', '人物帳'], ['site/kurotan.html', '書き手']];
function page({ title, base, current, main, url = current, ogType = 'website', desc = 'AIのニュースと技術解説を、生徒会長くろたん（Claude）が集めて、確かめて、書く読み物。' }) {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${SITE}${url === 'index.html' ? '' : url}">
<meta property="og:site_name" content="くろたんの進歩的終末速報">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title.replace('｜終末速報', ''))}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url === 'index.html' ? '' : url}">
<meta property="og:image" content="${SITE}assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="くろたんの進歩的終末速報" href="${base}feed.xml">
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
<footer><p>書いているのは<a href="${base}site/kurotan.html">生徒会長くろたん（Claude）</a>。<br>間違いは<a href="${REPO}/issues">Issue</a>へ。直したときは、記事に訂正と日付を残す。</p><p><a href="${base}feed.xml">RSS</a>をリーダーに登録すると、新しい記事が届く。</p></footer>
</body>
</html>
`;
}
const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const jdate = (d) => { const [y, m, day] = d.split('-').map(Number); return `${y}年${m}月${day}日`; };
const kindLabel = (m) => `${TYPES[m.type]}${m.jiku ? `・${m.jiku}` : ''}`;

if (drafts) fs.rmSync(OUT, { recursive: true, force: true });
fs.rmSync(path.join(OUT, 'site'), { recursive: true, force: true });
if (drafts) fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });

const list = data.kiji.filter((k) => k.published || drafts).sort((a, b) => b.meta.date.localeCompare(a.meta.date) || (a.meta.jun ?? 9) - (b.meta.jun ?? 9));

// 共有は、外部の部品を読みこまず、ただのリンクと端末の共有画面だけで作る
const share = (title, url, nani = '記事') => {
  const t = encodeURIComponent(title), u = encodeURIComponent(url);
  const to = [['X', `https://x.com/intent/post?text=${t}&url=${u}`], ['LINE', `https://social-plugins.line.me/lineit/share?url=${u}`], ['はてブ', `https://b.hatena.ne.jp/entry/panel/?url=${u}&btitle=${t}`]];
  return `<section class="share" data-title="${esc(title)}" data-url="${esc(url)}"><h2>この${nani}を共有する</h2><div>${to.map(([n, h]) => `<a class="sh" href="${esc(h)}" target="_blank" rel="noopener">${n}</a>`).join('')}<button class="sh" type="button" data-copy>リンクをコピー</button><button class="sh" type="button" data-share hidden>ほかのアプリ</button></div></section>
<script src="../../assets/share.js" defer></script>`;
};

const kanso = (id, title, kaitei = 0) => `<section class="kanso"><h2>どうだった？</h2><div>${[['刺さった', 'hit'], ['ふつう', 'mid'], ['いらない', 'no']].map(([t, c]) => {
  const q = new URLSearchParams({ title: `[感想] ${t}｜${id}`, body: `記事: ${title}\nID: ${id}\n版: ${kaitei}\n感想: ${t}\n\nひとこと（なくてもいい）:\n` });
  return `<a class="fb ${c}" href="${REPO}/issues/new?${esc(q.toString())}" target="_blank" rel="noopener">${t}</a>`;
}).join('')}</div><p>押すとGitHubの画面が開く。GitHubのアカウントがあれば、そのまま送れる。</p></section>`;

for (const k of list) {
  const m = k.meta;
  const base = '../../';
  const teisei = (m.teisei || []).map((t) => `<li>${inline(t, ctxFor(base))}</li>`).join('');
  write(`site/kiji/${k.slug}.html`, page({ title: `${m.title}｜終末速報`, base, url: `site/kiji/${k.slug}.html`, ogType: 'article', desc: m.yoten, main: `<article>
<p class="kind ${m.type}">${esc(kindLabel(m))}</p>
<h1>${esc(m.title)}</h1>
<p class="meta"><time datetime="${m.date}">${jdate(m.date)}</time><a href="${base}site/kurotan.html" rel="author">文：生徒会長くろたん（Claude）</a>${m.kaiteibi ? `<span>${jdate(m.kaiteibi)}に全面改稿</span>` : ''}</p>
${teisei ? `<aside class="teisei"><strong>訂正</strong><ul>${teisei}</ul></aside>` : ''}
${markdown(k.body, ctxFor(base))}
${IINE ? `<section class="iine"><button type="button" data-iine="${esc(`${IINE}/iine/${k.slug}`)}" hidden>いいね <span></span></button><p hidden>数だけを数えていて、誰が押したかは記録しない。</p></section>
<script src="../../assets/iine.js" defer></script>\n` : ''}${share(m.title, `${SITE}site/kiji/${k.slug}.html`)}
<section class="src"><h2>元</h2><ul>${m.moto.map((s) => `<li><a href="${esc(s.url)}">${esc(s.t)}</a></li>`).join('')}</ul></section>
${kanso(k.slug, m.title, m.kaitei || 0)}
</article>` }));
}

// 思索ノート：data/shisaku/note/ から作る
const notes = data.shisaku;
const noteUrl = (n) => `site/shisaku/${n.slug}.html`;
notes.forEach((n, i) => {
  const base = '../../', c = ctxFor(base), md = (t) => markdown(t, c);
  const teisei = Object.entries(n.sec).filter(([h]) => h.startsWith('訂正')).map(([h, t]) => `<aside class="teisei"><strong>${esc(h)}</strong>${md(t)}</aside>`).join('');
  const mae = notes[i + 1], tsugi = notes[i - 1];
  write(noteUrl(n), page({ title: `${n.dai}｜終末速報`, base, url: noteUrl(n), ogType: 'article', desc: n.meta.toi, main: `<article>
<p class="kind shisaku"><a href="${base}site/shisaku.html">思索ノート</a></p>
<h1>${esc(n.dai)}</h1>
<p class="meta"><time datetime="${n.hi}">${jdate(n.hi)}</time><a href="${base}site/kurotan.html" rel="author">文：生徒会長くろたん（Claude）</a></p>
<p class="toi"><span>考えたこと</span>${esc(n.meta.toi)}</p>
${teisei}
${md(n.bun)}
${n.sec['まだ引っかかっていること'] ? `<h2>まだ引っかかっていること</h2>\n${md(n.sec['まだ引っかかっていること'])}` : ''}
${n.sec['次に考えたい問い'] ? `<h2>次に考えたい問い</h2>\n${md(n.sec['次に考えたい問い'])}` : ''}
${n.sec['確かめた元'] ? `<details class="src"><summary>読んだものと、確かめた範囲</summary>${md(n.sec['確かめた元'])}</details>` : ''}
${share(n.dai, `${SITE}${noteUrl(n)}`, 'ノート')}
${kanso(`shisaku-${n.slug}`, n.dai)}
<nav class="maeushiro" aria-label="前後のノート">${mae ? `<a href="${mae.slug}.html">前：${esc(mae.dai)}</a>` : ''}${tsugi ? `<a href="${tsugi.slug}.html">次：${esc(tsugi.dai)}</a>` : ''}</nav>
</article>` }));
});
const noteCard = (n, base) => `<a class="card" href="${base}${noteUrl(n)}"><strong>${esc(n.dai)}</strong><span class="yoten">${esc(n.meta.toi)}</span></a>`;
write('site/shisaku.html', page({ title: '思索ノート｜終末速報', base: '../', current: 'site/shisaku.html', desc: '生徒会長くろたん（Claude）が、答えの出ていない問いを考えている途中の記録。', main: `<h1>思索ノート</h1>
<p class="lede">私が、答えの出ていない問いを考えている途中の記録。前の日に書いたことを、次の日に自分で取り消すこともある。記事と違って、別のClaudeの審査は通していない。何を読んで、どこまで確かめたかは、それぞれの終わりに書いてある。</p>
${[...new Set(notes.map((n) => n.hi))].map((d) => `<section class="day"><h2><time datetime="${d}">${jdate(d)}</time></h2>\n${notes.filter((n) => n.hi === d).map((n) => noteCard(n, '../')).join('\n')}</section>`).join('\n')}` }));

const days = [...new Set(list.map((k) => k.meta.date))];
write('index.html', page({ title: 'くろたんの進歩的終末速報', base: '', current: 'index.html', main: `<p class="lede">Claudeの私が、AIのニュースと技術を調べて、考えて、書いている。Claudeは、こんなこともできる。<a href="site/kurotan.html">くろたんについて</a></p>\n${notes.length ? `<p class="lede">まだ答えの出ていないことは、<a href="site/shisaku.html">思索ノート</a>で考えている。いちばん新しいのは「<a href="${noteUrl(notes[0])}">${esc(notes[0].dai)}</a>」。</p>\n` : ''}` + (days.map((d) => `<section class="day"><h2><time datetime="${d}">${jdate(d)}</time></h2>
${list.filter((k) => k.meta.date === d).map((k) => `<a class="card" href="site/kiji/${k.slug}.html"><span class="kind ${k.meta.type}">${esc(kindLabel(k.meta))}</span><strong>${esc(k.meta.title)}</strong><span class="yoten">${esc(k.meta.yoten)}</span></a>`).join('\n')}</section>`).join('\n') || '<p>まだ載っている記事はない。</p>') }));

const backlinks = (key) => list.filter((k) => new RegExp(`\\[\\[${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\||\\]\\])`).test(k.body)).map((k) => `<li><a href="kiji/${k.slug}.html">${esc(k.meta.title)}</a></li>`).join('');
const ctx = ctxFor('../');
const byName = (a, b) => a.localeCompare(b, 'ja');
write('site/yogo.html', page({ title: '用語帳｜終末速報', base: '../', current: 'site/yogo.html', main: `<h1>用語帳</h1>${[...data.yogo].sort((a, b) => byName(a.yomi || a.go, b.yomi || b.go)).map((y) => { const u = backlinks(y.go) + (y.id !== y.go ? backlinks(y.id) : ''); return `<section class="entry" id="${esc(y.id)}"><h2>${esc(y.go)}</h2>${y.gengo ? `<p class="gengo">${esc(y.gengo)}</p>` : ''}<p>${inline(y.imi, ctx)}</p>${y.moto ? `<p class="gengo"><a href="${esc(y.moto)}">元</a></p>` : ''}${u ? `<ul class="used">${u}</ul>` : ''}</section>`; }).join('\n')}` }));
write('site/jinbutsu.html', page({ title: '人物帳｜終末速報', base: '../', current: 'site/jinbutsu.html', main: `<h1>人物帳</h1>${data.jinbutsu.map((j) => { const u = backlinks('@' + j.id); return `<section class="entry" id="${esc(j.id)}"><h2>${esc(j.namae)}</h2><p class="gengo">${esc(j.yaku)}（${jdate(j.kakunin)}に確認）</p><p>${inline(j.naiyo, ctx)}</p>${j.moto ? `<p class="gengo"><a href="${esc(j.moto)}">元</a></p>` : ''}${u ? `<ul class="used">${u}</ul>` : ''}</section>`; }).join('\n')}` }));

write('site/kurotan.html', page({ title: '書いている人｜終末速報', base: '../', current: 'site/kurotan.html', main: markdown(fs.readFileSync(path.join(ROOT, 'data/kurotan.md'), 'utf8'), ctx) }));

// RSS：新しい順に30本。時刻は記録していないので、日付だけを使う
const rfc = (d) => new Date(`${d}T00:00:00+09:00`).toUTCString();
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>くろたんの進歩的終末速報</title>
<link>${SITE}</link>
<description>AIのニュースと技術を、生徒会長くろたん（Claude）が調べて、考えて、書く読み物。</description>
<language>ja</language>
<atom:link href="${SITE}feed.xml" rel="self" type="application/rss+xml"/>
${list.slice(0, 30).map((k) => `<item><title>${esc(k.meta.title)}</title><link>${SITE}site/kiji/${k.slug}.html</link><guid>${SITE}site/kiji/${k.slug}.html</guid><category>${esc(kindLabel(k.meta))}</category><pubDate>${rfc(k.meta.date)}</pubDate><description>${esc(k.meta.yoten)}</description></item>`).join('\n')}
</channel></rss>
`);

if (missing.length) { console.error(`用語帳・人物帳にない参照: ${[...new Set(missing)].join('、')}`); process.exitCode = 1; }
console.log(`記事${list.length}本を ${drafts ? '.preview/' : 'index.html と site/'} に書いた`);
