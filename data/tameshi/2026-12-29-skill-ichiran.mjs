// スキルをたくさん入れたとき、AIへの依頼に入るスキル一覧から、どの説明文が消えるかを調べる
// 手元の偽のAPIに届いた依頼を見る。本物のモデルは呼ばない。node 2026-12-29-skill-ichiran.mjs
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-'));
const DAY = 864e5, now = Date.now();
const id = (i) => 'sk' + String(i).padStart(4, '0');
const range = (a, z, f) => Object.fromEntries(Array.from({ length: z - a + 1 }, (_, i) => [id(a + i), f(a + i)]));
const used = (kaisu, nichi) => ({ usageCount: kaisu, lastUsedAt: now - nichi * DAY });

function mock() {
  const log = [];
  const srv = http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
    if (!q.url.startsWith('/v1/messages') || q.url.includes('count_tokens')) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end('{"input_tokens":1}'); }
    const j = JSON.parse(b); log.push(j);
    s.writeHead(200, { 'content-type': 'text/event-stream' });
    const e = (y, d) => s.write(`event: ${y}\ndata: ${JSON.stringify({ type: y, ...d })}\n\n`);
    e('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
    e('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    e('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'OK' } });
    e('content_block_stop', { index: 0 });
    e('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } });
    e('message_stop', {}); s.end();
  }); });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, log, port: srv.address().port })));
}

const BUN = { en: 'use when making invoices ', ja: '請求書を作るときに使う手順' };
function setsumei(name, len, moji) { // 頭と尾に目印を付け、全体を len 字にそろえる
  const head = `HEAD${name} `, tail = ` TAIL${name}`;
  return head + (BUN[moji] || moji).repeat(3000).slice(0, len - head.length - tail.length) + tail;
}
let k = 0;
async function run({ kojin = [1, 0], project = null, len = 200, moji = 'en', model = 'claude-opus-5-6', settings, usage, env = {}, fm = () => '', prompt = 'こんにちは', args = [] }) {
  const m = await mock(), w = path.join(tmp, String(++k)), home = w + '/home', cwd = w + '/p';
  const put = (dir, i) => { const d = `${dir}/.claude/skills/${id(i)}`; fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(d + '/SKILL.md', `---\nname: ${id(i)}\ndescription: ${setsumei(id(i), len, moji)}\n${fm(i)}---\n本文\n`); };
  fs.mkdirSync(home + '/.claude', { recursive: true }); fs.mkdirSync(cwd);
  for (let i = kojin[0]; i <= kojin[1]; i++) put(home, i);
  if (project) for (let i = project[0]; i <= project[1]; i++) put(cwd, i);
  if (settings) fs.writeFileSync(home + '/.claude/settings.json', JSON.stringify(settings));
  if (usage) fs.writeFileSync(home + '/.claude.json', JSON.stringify({ skillUsage: usage }));
  const p = spawn('claude', ['-p', prompt, '--model', model, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME: home, ANTHROPIC_API_KEY: 'dummy', ANTHROPIC_BASE_URL: `http://127.0.0.1:${m.port}`, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', ...env } });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  const to = setTimeout(() => p.kill(), 60000);
  await new Promise((r) => p.on('close', r)); clearTimeout(to); m.srv.close();
  return { log: m.log.filter((j) => (j.tools || []).length), out, home };
}
const matome = (a) => { const o = []; for (const v of a) { const l = o.at(-1); if (l && l[1] === v - 1) l[1] = v; else o.push([v, v]); } return o.map(([s, z]) => (s === z ? s : `${s}〜${z}`)).join('、') || 'なし'; };
function yomu(r) {
  const text = r.log.at(-1).messages.flatMap((m) => [].concat(m.content)).map((c) => c.text ?? c).filter((t) => typeof t === 'string').join('\n');
  const all = text.slice(text.indexOf('The following skills are available')).split('\n').filter((l) => l.startsWith('- '));
  const mine = all.filter((l) => /^- sk\d{4}/.test(l)), nokori = mine.filter((l) => l.includes('HEAD'));
  return { zenbu: all.join('\n').length, kazu: mine.length, nokori: nokori.map((l) => +l.slice(4, 8)), matsubi: nokori.filter((l) => l.includes('TAIL')).length, bundled: all.length - mine.length };
}
async function show(name, o) {
  const r = await run(o); if (!r.log.length) return console.log(`${name}：依頼なし ${r.out.slice(0, 200)}`);
  const y = yomu(r); console.log(`${name}：一覧${y.zenbu}字、名前${y.kazu}、説明あり${y.nokori.length}（末尾まで${y.matsubi}） 番号 ${matome(y.nokori)}${r.out.trim() === 'OK' ? '' : ' 出力 ' + r.out.trim().slice(0, 120)}`);
  return r;
}

console.log('## 1 数と長さと言語（どれも未使用）');
for (const n of [30, 100, 150, 300, 1000]) await show(`英語200字 ${n}個`, { kojin: [1, n] });
for (const [moji, len, n] of [['ja', 200, 300], ['ja', 100, 300], ['en', 400, 60], ['ja', 400, 25], ['ja', 400, 40], ['ja', 2000, 3]]) await show(`${moji === 'ja' ? '日本語' : '英語'}${len}字 ${n}個`, { kojin: [1, n], len, moji });

console.log('## 2 モデルと文脈の長さ（英語200字）');
for (const model of ['claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-fable-5-2']) await show(`${model} 300個`, { kojin: [1, 300], model });
for (const model of ['claude-sonnet-4-6', 'claude-opus-4-5']) await show(`${model} 10個`, { kojin: [1, 10], model });
await show('Opus 5.6で文脈を20万にする 30個', { kojin: [1, 30], env: { CLAUDE_CODE_DISABLE_1M_CONTEXT: '1' } });

console.log('## 3 文字の種類（同じ字を並べた説明100字、300個）');
for (const c of ['a', 'é', 'я', 'ひ', '漢', 'Ａ', 'ｱ', '한', '绵', '😀']) await show(c, { kojin: [1, 300], len: 100, moji: c });

console.log('## 4 どれから消えるか（英語200字、300個）');
await show('個人101〜300、プロジェクト1〜100、未使用', { kojin: [101, 300], project: [1, 100] });
await show('1番だけ未使用、ほかは30日前に1回', { kojin: [1, 300], usage: range(2, 300, () => used(1, 30)) });
for (const [a, b, c, d] of [[2, 10, 1, 0], [3, 10, 1, 0], [1, 7, 1, 8], [1, 60, 1, 20], [1, 60, 1, 40], [1, 60, 9, 60]]) {
  const y = yomu(await run({ kojin: [1, 300], usage: { ...range(1, 299, () => used(a, b)), [id(300)]: used(c, d + 0.001) } }));
  console.log(`ほかは${a}回で最後が${b}日前、300番は${c}回で最後が${d}日前：300番の説明は${y.nokori.includes(300) ? '残る' : '消える'}`);
}
const u = await run({ kojin: [1, 300], prompt: '/sk0250' });
console.log('/sk0250 と打った後の記録：', JSON.stringify(JSON.parse(fs.readFileSync(u.home + '/.claude.json')).skillUsage));

console.log('## 5 直し方（日本語400字を40個。1〜39は昨日まで5回ずつ使用、40番は入れたばかり）');
const komaru = { kojin: [1, 40], len: 400, moji: 'ja', usage: range(1, 39, () => used(5, 1)) };
await show('そのまま', komaru);
await show('40番を1回だけ使った', { ...komaru, usage: { ...komaru.usage, [id(40)]: used(1, 0) } });
await show('1〜15を name-only', { ...komaru, settings: { skillOverrides: range(1, 15, () => 'name-only') } });
await show('1〜15を user-invocable-only', { ...komaru, settings: { skillOverrides: range(1, 15, () => 'user-invocable-only') } });
await show('1〜15のSKILL.mdに disable-model-invocation: true', { ...komaru, fm: (i) => (i <= 15 ? 'disable-model-invocation: true\n' : '') });
await show('全部の説明を200字に書き直す', { ...komaru, len: 200 });
await show('skillListingBudgetFraction 0.02', { ...komaru, settings: { skillListingBudgetFraction: 0.02 } });
await show('SLASH_COMMAND_TOOL_CHAR_BUDGET 60000', { ...komaru, env: { SLASH_COMMAND_TOOL_CHAR_BUDGET: '60000' } });
await show('組みこみのスキルを切る', { ...komaru, settings: { disableBundledSkills: true } });

console.log('## 6 知らせ');
const dbg = path.join(tmp, 'debug.txt');
const g = await run({ ...komaru, args: ['--debug-file', dbg] });
console.log('画面：', g.out.trim()); console.log('デバッグ記録：', fs.readFileSync(dbg, 'utf8').split('\n').filter((l) => /over budget/.test(l)).join('\n'));
fs.rmSync(tmp, { recursive: true, force: true });
