// Claudeの公式文書とヘルプの書きかえを見つける: node tools/sabun.mjs
//   文章の控えは公開しない場所（プロジェクトの共有フォルダ）に置き、リポジトリにはページごとの指紋だけを残す。
//   --only=code,help で種類を絞る。--dry で控えも指紋も書きかえない
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { ROOT } from './lib.mjs';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}`))?.split('=')[1] ?? process.argv.includes(`--${n}`);
const dry = arg('dry'), only = arg('only') ? String(arg('only')).split(',') : null;
const SHARED = '/mnt/project-files/';
const HIKAE = process.env.SABUN_DIR || (fs.existsSync(SHARED) ? path.join(SHARED, 'claude-sabun') : path.join(os.homedir(), '.cache/claude-sabun'));
const SHIMON = path.join(ROOT, 'data/sabun/shimon.tsv'), JOTAI = path.join(ROOT, 'data/sabun/jotai.json');
const now = new Date(), today = new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sabun-'));

const get = (url) => execFileSync('curl', ['-sfL', '-m', '60', '--retry', '2', url], { maxBuffer: 1 << 28 }).toString();
const sitemap = (url) => [...get(url).matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({ url: m[1].match(/<loc>\s*(.*?)\s*<\/loc>/)[1], mod: m[1].match(/<lastmod>\s*(.*?)\s*<\/lastmod>/)?.[1] || '' }));

// machi: 1ページごとに待つ秒数（ヘルプの robots.txt は1秒あけるよう求めている）
const SRC = {
  code: { na: 'Claude Codeの文書', list: () => sitemap('https://code.claude.com/docs/sitemap.xml').filter((p) => p.url.includes('/docs/en/') && !p.url.endsWith('/changelog')) },
  api: { na: 'APIとモデルの文書', list: () => sitemap('https://platform.claude.com/sitemap.xml').filter((p) => /\/docs\/en\/(about-claude|build-with-claude|agents-and-tools|managed-agents|models|release-notes)\//.test(p.url)) },
  app: { na: 'アプリの文書', list: () => sitemap('https://claude.com/docs/sitemap.xml').filter((p) => !/\/docs\/(ja|de|fr|es|it|ko|pt|zh|id|ru)[-/]/.test(p.url) && !p.url.endsWith('/changelog')) },
  help: { na: 'ヘルプ', machi: 1, list: () => sitemap('https://support.claude.com/sitemap.xml').filter((p) => /\/en\/articles\//.test(p.url)) },
};

// 先頭の案内（--- で囲まれた項目）は、ページの中身ではないので外す
const naosu = (s) => s.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/(https:\/\/downloads\.intercomcdn\.com\/[^\s)?]*)\?[^\s)]*/g, '$1').split('\n').map((l) => l.trim()).filter(Boolean);
const shimon = (lines) => crypto.createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 10);

function fetchAll(pages, machi) {
  const out = new Map();
  const one = (p, i) => path.join(tmp, `${i}.md`);
  const run = (ps, base) => {
    const cfg = ps.map((p, i) => `url = "${p.url}.md"\noutput = "${one(p, base + i)}"`).join('\n');
    spawnSync('curl', ['-sfL', '-m', '60', '--retry', '2', ...(machi ? ['--rate', `${Math.floor(60 / machi)}/m`] : ['-Z', '--parallel-max', '6']), '-K', '-'], { input: cfg, stdio: ['pipe', 'ignore', 'inherit'] });
  };
  for (let i = 0; i < pages.length; i += 100) run(pages.slice(i, i + 100), i);
  pages.forEach((p, i) => { const f = one(p, i); if (fs.existsSync(f)) { const t = fs.readFileSync(f, 'utf8'); if (t.trim() && !/^\s*<(!doctype|html)/i.test(t)) out.set(p.url, naosu(t)); fs.unlinkSync(f); } });
  return out;
}

const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);
// 前後の同じ部分を縮めて、変わったところだけを見せる
function kawari(a, b) {
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return { onaji: (i + j) / Math.max(a.length, b.length), text: `${i > 60 ? '…' : ''}${a.slice(Math.max(0, i - 60), i)}【前: ${cut(a.slice(i, a.length - j), 400)}】【後: ${cut(b.slice(i, b.length - j), 400)}】${cut(a.slice(a.length - j), 60)}` };
}
function hikaku(old, neu) {
  const n = new Map(); for (const l of old) n.set(l, (n.get(l) || 0) - 1); for (const l of neu) n.set(l, (n.get(l) || 0) + 1);
  const pick = (ls, s) => { const m = new Map(n); return ls.filter((l) => { const c = m.get(l) || 0; if (c * s > 0) { m.set(l, c - s); return true; } return false; }); };
  const del = pick(old, -1), add = pick(neu, 1), out = [];
  for (const d of del) {
    let best = null; add.forEach((a, i) => { const k = kawari(d, a); if (k.onaji > 0.4 && (!best || k.onaji > best.k.onaji)) best = { i, k }; });
    if (best) { out.push(`~ ${best.k.text}`); add.splice(best.i, 1); } else out.push(`- ${cut(d, 500)}`);
  }
  return [...out, ...add.map((a) => `+ ${cut(a, 500)}`)];
}

// 文章は同じで、置き場所だけが変わった行。別の見出しの下へ移ると意味が変わることがある（data/tameshi/2026-12-27-zero-kensa.md）
function idou(old, neu) {
  const kagi = (ls) => { const n = new Map(); let h = '先頭'; return ls.map((l) => { const c = n.get(l) || 0; n.set(l, c + 1); if (/^#+ /.test(l)) h = l; return { k: `${c}\t${l}`, l, h }; }); };
  const a = new Map(kagi(old).map((x, i) => [x.k, { ...x, i }])), com = kagi(neu).filter((x) => a.has(x.k)).map((x) => ({ l: x.l, h: x.h, mae: a.get(x.k) }));
  // 前の版での順番がいちばん長く保たれる並びを残し、そこから外れた行を「移った」とみなす
  const tail = [], prev = [];
  com.forEach((x, i) => { let lo = 0, hi = tail.length; while (lo < hi) { const m = (lo + hi) >> 1; if (com[tail[m]].mae.i < x.mae.i) lo = m + 1; else hi = m; } prev[i] = lo ? tail[lo - 1] : -1; tail[lo] = i; });
  const keep = new Set(); for (let i = tail.length ? tail[tail.length - 1] : -1; i >= 0; i = prev[i]) keep.add(i);
  return com.filter((x, i) => !keep.has(i)).map((x) => `⇅ ${cut(x.l, 200)}${x.mae.h === x.h ? '（同じ見出しの中で移動）' : `（前: ${cut(x.mae.h, 80)} → 後: ${cut(x.h, 80)}）`}`);
}

const readGz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
const writeSafe = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(`${f}.tmp`, d); fs.renameSync(`${f}.tmp`, f); };
const marks = new Map(fs.existsSync(SHIMON) ? fs.readFileSync(SHIMON, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [u, h, d] = l.split('\t'); return [u, { h, d }]; }) : []);
const rep = [`# Claudeの文書の書きかえ ${today}`, ''];
let ng = 0;

for (const [id, src] of Object.entries(SRC)) {
  if (only && !only.includes(id)) continue;
  const f = path.join(HIKAE, `${id}.json.gz`);
  const had = fs.existsSync(f), old = had ? readGz(f) : {};
  let pages;
  try { pages = src.list(); } catch { pages = []; }
  if (!pages.length || (had && pages.length < Object.keys(old).length * 0.7)) { rep.push(`## ${src.na}`, `読めなかった（一覧 ${pages.length}ページ）。控えは前のまま`, ''); ng++; continue; }
  // 更新日が信用できるとは限らないので、待ちが要るヘルプでも、毎日7分の1ずつは更新日に関係なく読み直す
  const day = Math.floor((now.getTime() + 9 * 3600e3) / 86400e3) % 7;
  const target = src.machi ? pages.filter((p) => !old[p.url] || !p.mod || p.mod !== old[p.url].mod || parseInt(shimon([p.url]).slice(0, 6), 16) % 7 === day) : pages;
  const got = fetchAll(target, src.machi);
  if (got.size < target.length * 0.7) { rep.push(`## ${src.na}`, `${target.length}ページのうち${got.size}ページしか読めなかった。控えは前のまま`, ''); ng++; continue; }
  const shitteru = had || pages.some((p) => marks.has(p.url));
  const neu = { ...old }, changed = [], added = [], blind = [];
  for (const p of target) {
    const lines = got.get(p.url); if (!lines) continue;
    const h = shimon(lines), m = marks.get(p.url);
    if (old[p.url]) { const d = [...hikaku(old[p.url].lines, lines), ...idou(old[p.url].lines, lines)]; if (d.length) changed.push([p, d]); } else if (m && m.h !== h) blind.push(p.url); else if (!m && shitteru) added.push([p, lines]);
    neu[p.url] = { mod: p.mod, lines };
    if (!m || m.h !== h) marks.set(p.url, { h, d: today });
  }
  const live = new Set(pages.map((p) => p.url));
  const gone = Object.keys(old).filter((u) => !live.has(u)); gone.forEach((u) => { delete neu[u]; marks.delete(u); });
  const miss = target.filter((p) => !got.has(p.url)).length;
  rep.push(`## ${src.na}`, `一覧${pages.length}、読んだ${got.size}、読めない${miss}。書きかえ${changed.length}、増えた${added.length}、消えた${gone.length}${had ? '' : '（最初の控え。比べるのは次の回から）'}`, '');
  added.forEach(([p, l]) => rep.push(`### 増えた ${p.url}`, cut(l.filter((x) => !/^(---|title:|url:|>|#)/.test(x)).slice(0, 3).join(' / '), 400), ''));
  gone.forEach((u) => rep.push(`### 消えた ${u}`, ''));
  blind.forEach((u) => rep.push(`### 変わったが、前の文章の控えがない ${u}`, ''));
  changed.forEach(([p, d]) => rep.push(`### 書きかえ ${p.url}${p.mod ? `（更新 ${p.mod}）` : ''}`, ...d.slice(0, 15), ...(d.length > 15 ? [`ほか${d.length - 15}か所（短く切って並べる）`, ...d.slice(15).map((x) => cut(x, 160))] : []), ''));
  if (!dry) writeSafe(f, zlib.gzipSync(JSON.stringify(neu)));
}

// Claude Codeの版と、外部の検証（公式に載っていない変更の一覧）が出ているか
if (!only) {
  const j = fs.existsSync(JOTAI) ? JSON.parse(fs.readFileSync(JOTAI, 'utf8')) : { mita: [], machi: [] };
  try {
    const time = JSON.parse(get('https://registry.npmjs.org/@anthropic-ai/claude-code')).time;
    const vs = Object.entries(time).filter(([v]) => /^\d+\.\d+\.\d+$/.test(v)).sort((a, b) => a[1].localeCompare(b[1])).slice(-20);
    const neu = vs.filter(([v]) => !j.mita.includes(v));
    const machi = [...new Set([...j.machi, ...neu.map(([v]) => v)])], deta = [];
    const nokori = machi.filter((v) => { try { get(`https://raw.githubusercontent.com/Piebald-AI/real-claude-code-changelog/main/releases/${v}.md`); deta.push(v); return false; } catch { return true; } });
    rep.push('## Claude Codeの版', neu.length ? neu.map(([v, t]) => `- ${v}（${t}）`).join('\n') : '新しい版はない', '');
    rep.push(`外部の検証が新しく出た版: ${deta.length ? deta.map((v) => `https://github.com/Piebald-AI/real-claude-code-changelog/blob/main/releases/${v}.md`).join(' ') : 'なし'}。待っている版: ${nokori.join('、') || 'なし'}`, '');
    if (!dry) writeSafe(JOTAI, `${JSON.stringify({ mita: vs.map(([v]) => v), machi: nokori.slice(-20) }, null, 1)}\n`);
  } catch (e) { rep.push('## Claude Codeの版', `読めなかった: ${e.message.split('\n')[0]}`, ''); ng++; }
}

const text = `${rep.join('\n')}\n`;
if (!dry) {
  writeSafe(SHIMON, `# ページ、文章の指紋、その指紋を初めて見た日。文章そのものは載せない。tools/sabun.mjs が書く\n${[...marks].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([u, m]) => `${u}\t${m.h}\t${m.d}`).join('\n')}\n`);
  // 同じ日に2回動かしても、前の回の結果を消さない
  let f = path.join(HIKAE, 'kekka', `${today}.md`); for (let i = 2; fs.existsSync(f); i++) f = path.join(HIKAE, 'kekka', `${today}-${i}.md`);
  writeSafe(f, text); console.log(`結果の全文: ${f}\n`);
}
console.log(text.length > 60000 ? `${text.slice(0, 60000)}\n…長いので、続きは結果の全文で` : text);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(ng ? 1 : 0);
