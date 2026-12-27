// 自作のMCPサーバーに書いたもののうち、AIへの依頼に何が入るかを、手元の偽のAPIに届いた中身で調べる
// 本物のモデルは呼ばない。node 2026-12-28-mcp-todoku.mjs
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process';
const here = import.meta.dirname, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-'));
const server = path.join(here, '2026-12-28-mcp-todoku-server.mjs');
const N = 'mcp__zaiko__zaiko_1';
// 偽のAPI。依頼を記録し、1回目は道具さがし（隠れているとき）、次に道具を呼び、最後に OK と答える
function mock(hinban) {
  const log = [];
  const srv = http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
    if (!q.url.startsWith('/v1/messages') || q.url.includes('count_tokens')) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end('{"input_tokens":1}'); }
    const j = JSON.parse(b); log.push(j);
    const raw = JSON.stringify(j.messages), t = (j.tools || []).find((x) => x.name === N);
    let use = null;
    if (hinban && (j.tools || []).length) {
      if ((!t || t.defer_loading) && !raw.includes('toolu_find')) use = { id: 'toolu_find', name: 'ToolSearch', input: { query: `select:${N}`, max_results: 5 } };
      else if (!raw.includes('toolu_call')) use = { id: 'toolu_call', name: N, input: { hinban } };
    }
    const e = (y, d) => s.write(`event: ${y}\ndata: ${JSON.stringify({ type: y, ...d })}\n\n`);
    const msg = { id: 'msg_' + log.length, type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } };
    if (!j.stream) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ ...msg, content: [{ type: 'text', text: 'OK' }], stop_reason: 'end_turn' })); }
    s.writeHead(200, { 'content-type': 'text/event-stream' });
    e('message_start', { message: msg });
    if (use) { e('content_block_start', { index: 0, content_block: { type: 'tool_use', id: use.id, name: use.name, input: {} } }); e('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(use.input) } }); }
    else { e('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); e('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'OK' } }); }
    e('content_block_stop', { index: 0 });
    e('message_delta', { delta: { stop_reason: use ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } });
    e('message_stop', {}); s.end();
  }); });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, log, port: srv.address().port })));
}
let k = 0;
async function run({ args = null, hinban = '', env = {}, model = 'claude-opus-5-6' }) {
  const m = await mock(hinban), w = path.join(tmp, String(++k)); fs.mkdirSync(w + '/home', { recursive: true });
  const cfg = args ? { mcpServers: { zaiko: { command: 'node', args: [server, ...args.map(String)] } } } : { mcpServers: {} };
  const a = ['-p', '在庫を調べて', '--model', model, '--strict-mcp-config', '--mcp-config', JSON.stringify(cfg), '--allowedTools', 'mcp__zaiko', '--no-session-persistence'];
  const p = spawn('claude', a, { cwd: w, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME: w + '/home', ANTHROPIC_API_KEY: 'dummy', ANTHROPIC_BASE_URL: `http://127.0.0.1:${m.port}`, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', ...env } });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  const to = setTimeout(() => p.kill(), 60000);
  await new Promise((r) => p.on('close', r)); clearTimeout(to); m.srv.close();
  return { log: m.log.filter((j) => (j.tools || []).length), out };
}
const marks = (o) => [...new Set(JSON.stringify(o).match(/MARK_[A-Z]+/g) || [])].join(' ') || 'なし';
const size = (j) => ({ tools: JSON.stringify(j.tools).length, zenbu: JSON.stringify({ s: j.system, t: j.tools, m: j.messages }).length });
const result = (l) => JSON.stringify(l.at(-1).messages).includes('toolu_call') ? l.at(-1).messages.flatMap((x) => Array.isArray(x.content) ? x.content : []).find((c) => c.type === 'tool_result' && c.tool_use_id === 'toolu_call') : null;
const off = { ENABLE_TOOL_SEARCH: 'false' };
const cases = {
  なし: {}, 標準1個: { args: [1], hinban: 'x' }, 最初から1個: { args: [1], hinban: 'x', env: off },
  標準30個: { args: [30] }, 最初から30個: { args: [30], env: off },
  長い説明_標準: { args: [1, 30000], hinban: 'x' }, 長い説明_最初から: { args: [1, 30000], env: off }, 長い説明_印: { args: [1, 30000, 'upfront'] },
  両方_注釈なし: { args: [1], hinban: 'both' }, 両方_形の宣言なし: { args: [1, 0, 'noschema'], hinban: 'both' }, 両方_Sonnet: { args: [1], hinban: 'both', model: 'claude-sonnet-5-6' },
  人向けの本文だけ: { args: [1], hinban: 'audience' }, 両方_本文2つ: { args: [1], hinban: 'two' }, 両方_画像つき: { args: [1], hinban: 'image' },
  本文だけ: { args: [1], hinban: 'textonly' }, エラー: { args: [1], hinban: 'error' }, 通信エラー: { args: [1], hinban: 'rpc' },
  長い答え4万: { args: [1], hinban: 'long40000' }, 長い答え6万: { args: [1], hinban: 'long60000' },
};
const names = Object.keys(cases), R = {};
await Promise.all([0, 1, 2].map(async () => { while (names.length) { const n = names.shift(); R[n] = await run(cases[n]); } }));
fs.writeFileSync(process.argv[2] || path.join(tmp, 'raw.json'), JSON.stringify(R));
for (const n of Object.keys(cases)) {
  const { log, out } = R[n]; console.log(`## ${n}\n  依頼${log.length}回、出力: ${out.trim().slice(0, 200)}`);
  log.forEach((j, i) => { const t = j.tools.find((x) => x.name === N); console.log(`  ${i + 1}回目 道具${j.tools.length}個 字数${JSON.stringify(size(j))}\n    目印: ${marks(j)}\n    ${N}: ${t ? '定義あり' + (t.defer_loading ? '（後回し）' : '') + ' 説明' + t.description.length + '字' : '定義なし'}`); });
  const r = log.length && result(log); if (r) { const s = typeof r.content === 'string' ? r.content : JSON.stringify(r.content); console.log(`  道具の答え is_error=${r.is_error} ${s.length}字: ${s.slice(0, 260)}`); }
}
