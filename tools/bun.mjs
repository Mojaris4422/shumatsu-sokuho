// 記事を1文ずつに分けて並べる: node tools/bun.mjs <記事の名前>
// 書く係は読み直しに、審査係は1文ごとの問いに使う。印は疑わしい所で、間違いとは限らない
import { loadAll } from './lib.mjs';
import { pathToFileURL } from 'node:url';

// 手本（2026-12-25-claude-p-stdin）は、平均51字、20字以下が7%。崩れた記事は、平均36字、19%だった
export const MEYASU = { heikin: 42, mijikai: 0.1 };

const plain = (t) => t
  .replace(/\[\[@?[^\]|]+\|([^\]]+)\]\]/g, '$1').replace(/\[\[@?([^\]]+)\]\]/g, '$1')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '');

export function sentences(k) {
  const out = [{ t: k.meta.title, kind: '題名' }, { t: k.meta.yoten, kind: '要点' }];
  let code = false, after = '';
  for (const raw of k.body.split('\n')) {
    if (raw.startsWith('```')) { code = !code; after = 'コードの直後'; continue; }
    if (code || !raw.trim()) continue;
    const l = plain(raw.trim());
    if (l.startsWith('|')) { after = '表の直後'; continue; }
    const h = l.match(/^#+ (.+)/);
    if (h) { out.push({ t: h[1], kind: '見出し' }); after = h[1] === 'くろたんのひとこと' ? 'ひとこと' : ''; continue; }
    const body = l.replace(/^(- |\d+\. |> )/, '');
    // かぎかっこの中の「。」では切らない
    for (const m of body.match(/(?:「[^」]*」|[^。「])+(?:。|$)/g) || [body]) {
      out.push({ t: m.trim(), kind: after === 'ひとこと' ? 'ひとこと' : '本文', shirushi: after && after !== 'ひとこと' ? [after] : [] });
      if (after !== 'ひとこと') after = '';
    }
  }
  for (const s of out) {
    s.shirushi ||= [];
    if (s.kind !== '本文') continue;
    if (s.t.length <= 20) s.shirushi.push('短い');
    if (/[一-龠ァ-ヶーA-Za-z0-9]。$/.test(s.t)) s.shirushi.push('体言止め');
    if (/^(見るのは|必要なのは|大事なのは|理由は|答えは|原因は|違いは|ポイントは)/.test(s.t)) s.shirushi.push('「〜は」で溜める文');
  }
  return out;
}

export function sokutei(k) {
  const h = sentences(k).filter((s) => s.kind === '本文');
  const heikin = h.reduce((a, s) => a + s.t.length, 0) / (h.length || 1);
  return { bun: h.length, heikin, mijikai: h.filter((s) => s.t.length <= 20).length / (h.length || 1), taigen: h.filter((s) => s.shirushi.includes('体言止め')).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const k = loadAll().kiji.find((x) => x.slug === process.argv[2]);
  if (!k) { console.error('使い方: node tools/bun.mjs <記事の名前>'); process.exit(1); }
  sentences(k).forEach((s, i) => console.log(`${i + 1} [${s.kind}]${s.shirushi.length ? `〔${s.shirushi.join('、')}〕` : ''} ${s.t}`));
  const m = sokutei(k);
  console.log(`\n本文${m.bun}文、平均${m.heikin.toFixed(0)}字、20字以下${(m.mijikai * 100).toFixed(0)}%、体言止め${m.taigen}（目安：平均${MEYASU.heikin}字以上、20字以下は${MEYASU.mijikai * 100}%まで。手本は51字と7%）`);
}
