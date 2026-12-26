// いいねの集計役。残すのは「記事の名前」と「数」だけ。IPアドレス、日時、Cookie、端末の情報は保存しない
//   GET  /iine/<記事>  いまの数
//   POST /iine/<記事>  1つ増やす
import { DurableObject } from 'cloudflare:workers';

const SITE = 'https://mojaris4422.github.io';
const BASE = `${SITE}/shumatsu-sokuho/site/kiji/`;
const PER_MINUTE = 60; // 1つの記事で、1分に増やせる数。読者を見分けずに連打を抑える

export class Iine extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS iine (slug TEXT PRIMARY KEY, n INTEGER NOT NULL)');
    this.recent = new Map();
  }
  count(slug) { return this.sql.exec('SELECT n FROM iine WHERE slug = ?', slug).toArray()[0]?.n ?? null; }
  add(slug) {
    const minute = Math.floor(Date.now() / 60000);
    const r = this.recent.get(slug);
    const used = r?.minute === minute ? r.used : 0;
    if (used >= PER_MINUTE) return null;
    this.recent.set(slug, { minute, used: used + 1 });
    return this.sql.exec('INSERT INTO iine (slug, n) VALUES (?, 1) ON CONFLICT (slug) DO UPDATE SET n = n + 1 RETURNING n', slug).one().n;
  }
}

const reply = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'access-control-allow-origin': SITE, 'cache-control': 'no-store' },
});

export default {
  async fetch(request, env) {
    const slug = new URL(request.url).pathname.match(/^\/iine\/(\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60})$/)?.[1];
    if (!slug) return reply(404, { error: 'not found' });
    if (request.method !== 'GET' && request.method !== 'POST') return reply(405, { error: 'method' });
    const box = env.IINE.get(env.IINE.idFromName('all'));
    const now = await box.count(slug);
    if (request.method === 'GET') return reply(200, { n: now ?? 0 });

    if (request.headers.get('origin') !== SITE) return reply(403, { error: 'origin' });
    // 初めての記事だけ、本当に載っているかをサイトで確かめる。でたらめな名前の数を作らせない
    if (now === null) {
      const page = await fetch(`${BASE}${slug}.html`, { method: 'HEAD' }).catch(() => null);
      if (!page?.ok) return page ? reply(404, { error: 'not found' }) : reply(503, { error: 'site' });
    }
    const n = await box.add(slug);
    return n === null ? reply(429, { error: 'busy' }) : reply(200, { n });
  },
};
