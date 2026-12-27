// 原稿で何度も出る言葉を、出てくる文ごとに並べる: node tools/kotoba.mjs <記事の名前> [回数]
// 推敲役が、同じ言葉が別々のものを指していないかを見るための道具。良し悪しは判定しない
import fs from 'node:fs';
const [slug, min = '4'] = process.argv.slice(2);
const raw = fs.readFileSync(new URL(`../kiji/${slug}.md`, import.meta.url), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const text = raw.replace(/```[\s\S]*?```/g, '\n').replace(/\[\[@?[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^[#\-|: ]+/gm, '').replace(/\*\*/g, '');
const bun = text.split(/(?<=[。？！])|\n+/).map((s) => s.trim()).filter(Boolean);
const seg = new Intl.Segmenter('ja', { granularity: 'word' });
const map = new Map();
bun.forEach((s, i) => {
  for (const w of seg.segment(s.replace(/`[^`]*`/g, '　'))) {
    if (!w.isWordLike || !/[一-龠ァ-ヴ]/.test(w.segment) || w.segment.length < 2) continue;
    const m = map.get(w.segment) || { n: 0, at: new Set() };
    m.n += 1; m.at.add(i); map.set(w.segment, m);
  }
});
for (const [w, m] of [...map].filter(([, m]) => m.n >= Number(min)).sort((a, b) => b[1].n - a[1].n)) {
  console.log(`\n■ ${w}（${m.n}回）`);
  for (const i of m.at) console.log(`  - ${bun[i]}`);
}
