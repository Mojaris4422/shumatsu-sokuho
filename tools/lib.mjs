// データの読み込みと、依存なしの小さなMarkdown変換
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REPO = 'https://github.com/Mojaris4422/shumatsu-sokuho';
export const SITE = 'https://mojaris4422.github.io/shumatsu-sokuho/';
// いいねの集計役のURL（最後の / なし）。空の間は、いいねボタンをどこにも出さない。作り方は iine/README.md
export const IINE = '';
// shasetsu は以前の呼び名「社説」の名残。URLと記録を変えないため、中の名前だけ残す
export const TYPES = { musk: '今日のマスク師匠', gijutsu: '技術解説', news: 'ニュース', shasetsu: '論考' };
const p = (...a) => path.join(ROOT, ...a);

export function readJsonl(file) {
  if (!fs.existsSync(p(file))) return [];
  return fs.readFileSync(p(file), 'utf8').split('\n').flatMap((l, i) => {
    if (!l.trim()) return [];
    try { return [JSON.parse(l)]; } catch (e) { throw new Error(`${file}:${i + 1} がJSONとして読めない: ${e.message}`); }
  });
}

export function parseFront(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: 先頭の --- で囲んだ項目がない`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim()) continue;
    const i = line.indexOf(':');
    if (i < 0) throw new Error(`${file}: 項目の行に : がない → ${line}`);
    const raw = line.slice(i + 1).trim();
    let v = raw;
    if (/^[[{"]/.test(raw)) {
      try { v = JSON.parse(raw); } catch { throw new Error(`${file}: ${line.slice(0, i)} がJSONとして読めない`); }
    } else if (/^\d+$/.test(raw)) v = Number(raw);
    meta[line.slice(0, i).trim()] = v;
  }
  return { meta, body: m[2] };
}

const mdFiles = (dir) => fs.existsSync(p(dir)) ? fs.readdirSync(p(dir)).filter((f) => f.endsWith('.md')).sort() : [];
const loadMd = (dir) => mdFiles(dir).map((f) => ({ slug: f.slice(0, -3), file: `${dir}/${f}`, ...parseFront(fs.readFileSync(p(dir, f), 'utf8'), `${dir}/${f}`) }));

// 思索ノート。サイトに出すのは、文章、訂正、引っかかり、次の問い、元だけ。「前と変わったこと」と、（ ）で始まる回の断り書きは係の記録なので出さない
export function loadShisaku() {
  return loadMd('data/shisaku/note').map((n) => {
    const [head, ...rest] = n.body.split(/\n(?=## )/);
    const sec = Object.fromEntries(rest.map((s) => { const i = s.indexOf('\n'); return [s.slice(3, i < 0 ? undefined : i).trim(), i < 0 ? '' : s.slice(i + 1).trim()]; }));
    const dai = head.match(/^# (.+)$/m)?.[1];
    const bun = head.replace(/^# .+$/m, '').trim().replace(/^（[^\n]*）\n+/, '');
    const [, hi, kai] = n.slug.match(/^(\d{4}-\d{2}-\d{2})(?:-(\d+))?$/) || [];
    // koukai: いいえ と書いたノートと、文章のないノート（進まなかった回）は出さない
    n.meta.toi = String(n.meta.toi || '').replace(/（[^）]*ノート[^）]*）$/, '');
    return { ...n, dai, bun, sec, hi, kai: Number(kai || 1), published: Boolean(dai && bun && hi && n.meta.koukai !== 'いいえ') };
  }).filter((n) => n.published).sort((a, b) => b.hi.localeCompare(a.hi) || b.kai - a.kai);
}

export function loadAll() {
  const kiji = loadMd('kiji').map((k) => {
    const s = p('data/shinsa', `${k.slug}.json`);
    const shinsa = fs.existsSync(s) ? JSON.parse(fs.readFileSync(s, 'utf8')) : null;
    // 審査が「載せる」で、審査したセッションが、書いたセッションとも推敲したセッションとも違うときだけ公開する
    const published = Boolean(shinsa && shinsa.yukisaki === '載せる' && shinsa.session && k.meta.session && shinsa.session !== k.meta.session && shinsa.session !== k.meta.suikou);
    return { ...k, shinsa, published };
  });
  return { kiji, yogo: readJsonl('data/yogo.jsonl'), jinbutsu: readJsonl('data/jinbutsu.jsonl'), hokoku: loadMd('data/hokoku'), shisaku: loadShisaku() };
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// [[用語]] は用語帳、[[@id]] は人物帳、[[用語|見せ方]] で表示を変えられる
export function inline(src, ctx) {
  const keep = [];
  const hold = (h) => `\u0000${keep.push(h) - 1}\u0000`;
  let s = src.replace(/`([^`]+)`/g, (_, c) => hold(`<code>${esc(c)}</code>`));
  s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, key, label) => {
    const person = key.startsWith('@');
    const hit = person ? ctx.jinbutsu.find((x) => x.id === key.slice(1)) : ctx.yogo.find((x) => x.go === key || x.id === key);
    if (!hit) { ctx.missing.push(key); return hold(esc(label || key)); }
    const url = `${ctx.base}site/${person ? 'jinbutsu' : 'yogo'}.html#${hit.id}`;
    return hold(`<a class="ref" href="${url}">${esc(label || hit.namae || hit.go)}</a>`);
  });
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|[^\s):]+)\)/g, (_, t, u) => hold(`<a href="${esc(u)}">${esc(t)}</a>`));
  s = esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/~~([^~]+)~~/g, '<s>$1</s>');
  while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]);
  return s;
}

export function markdown(src, ctx) {
  const lines = src.split('\n');
  const out = [];
  const il = (t) => inline(t, ctx);
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) {
      const lang = l.slice(3).trim(), buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      // 文例（text、markdown）と1行だけのコマンドは画面の幅で折り返す。複数行のスクリプトは、行の区切りを読み違えないように横へ送る
      const oru = lang === 'text' || lang === 'markdown' || buf.length === 1;
      i++; out.push(`<pre${oru ? ' class="oru"' : ' tabindex="0"'}><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    const h = l.match(/^(#{1,4}) (.+)$/);
    if (h) { const n = Math.max(2, h[1].length); out.push(`<h${n}>${il(h[2])}</h${n}>`); i++; continue; }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++].replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|')));
      const [head, , ...rest] = rows;
      out.push(`<div class="table" tabindex="0"><table><thead><tr>${head.map((c) => `<th>${il(c)}</th>`).join('')}</tr></thead><tbody>${rest.map((r) => `<tr>${r.map((c) => `<td>${il(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    // 図：1行に ![説明](assets/kiji/名前.png) だけを書く。説明は、画像の下にも出す
    const zu = l.match(/^!\[([^\]]+)\]\((assets\/[\w./-]+)\)$/);
    if (zu) { out.push(`<figure><img src="${ctx.base}${esc(zu[2])}" alt="${esc(zu[1])}" loading="lazy"><figcaption>${esc(zu[1])}</figcaption></figure>`); i++; continue; }
    const li = l.match(/^(- |\d+\. )/);
    if (li) {
      const re = li[1] === '- ' ? /^- / : /^\d+\. /;
      const tag = li[1] === '- ' ? 'ul' : 'ol';
      const items = [];
      while (i < lines.length && re.test(lines[i])) items.push(`<li>${il(lines[i++].replace(re, ''))}</li>`);
      out.push(`<${tag}>${items.join('')}</${tag}>`); continue;
    }
    if (l.startsWith('> ')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('> ')) buf.push(lines[i++].slice(2));
      out.push(`<blockquote><p>${buf.map(il).join('<br>')}</p></blockquote>`); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,4} |\||- |\d+\. |> )/.test(lines[i])) buf.push(lines[i++]);
    if (!buf.length) buf.push(lines[i++]);
    out.push(`<p>${buf.map(il).join('<br>')}</p>`);
  }
  return out.join('\n');
}
