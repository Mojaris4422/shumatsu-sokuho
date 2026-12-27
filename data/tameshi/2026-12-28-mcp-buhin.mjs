// よく使われる部品で書いたMCPサーバーの答えと、Claude Codeを通ってAIへの依頼に入るものを並べる
// 準備: 使い捨ての場所で python3 -m venv v && v/bin/pip install fastmcp==4.2.11 mcp==2.4.1、npm i @modelcontextprotocol/sdk@1.32.3 zod
// 動かす: node 2026-12-28-mcp-buhin.mjs <その場所>。前の試験（2026-12-28-mcp-todoku.mjs）の偽のAPIを使う
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, w = path.resolve(process.argv[2]), py = w + '/v/bin/python';
fs.copyFileSync(here + '/2026-12-28-mcp-buhin-ts.mjs', w + '/ts.mjs');
const src = fs.readFileSync(here + '/2026-12-28-mcp-todoku.mjs', 'utf8').split('const marks =')[0].replace("'mcp__zaiko__zaiko_1'", "'mcp__zaiko__zaiko'").replace("{ command: 'node', args: [server, ...args.map(String)] }", '{ command: args[0], args: args.slice(1) }');
fs.writeFileSync(w + '/run.gen.mjs', src + '\nexport { run };');
const { run } = await import(w + '/run.gen.mjs');
const F = here + '/2026-12-28-mcp-buhin-fastmcp.py', S = here + '/2026-12-28-mcp-buhin-sdk.py';
const C = { 'FastMCP str': [py, F, 'str'], 'FastMCP dict': [py, F, 'dict'], 'FastMCP model': [py, F, 'model'], 'FastMCP ToolResult': [py, F, 'toolresult'], 'Python SDK str': [py, S, 'str'], 'Python SDK dict': [py, S, 'dict'], 'TS text': ['node', w + '/ts.mjs', 'text'], 'TS both': ['node', w + '/ts.mjs', 'both'], 'TS same': ['node', w + '/ts.mjs', 'same'] };
const direct = (a) => new Promise((r) => { const p = spawn(a[0], a.slice(1), { stdio: ['pipe', 'pipe', 'pipe'] }); let b = '', e = ''; const s = (o) => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n');
  p.stderr.on('data', (d) => (e += d)); p.on('close', () => r('ERR ' + e.slice(-300)));
  let hello = false;
  p.stdout.on('data', (d) => { b += d; for (const l of b.split('\n').slice(0, -1)) { let j; try { j = JSON.parse(l); } catch { continue; }
    if (j.id === 1 && !hello) { hello = true; s({ method: 'notifications/initialized' }); s({ id: 2, method: 'tools/call', params: { name: 'zaiko', arguments: { hinban: 'x' } } }); }
    if (j.id === 2) { p.kill(); r(JSON.stringify(j.result || j.error)); } } });
  s({ id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 't', version: '1' } } }); });
const names = Object.keys(C), R = {};
await Promise.all([0, 1, 2].map(async () => { while (names.length) { const n = names.shift(); const d = await direct(C[n]); const { log, out } = await run({ args: C[n], hinban: 'x' });
  const c = log.flatMap((j) => j.messages).flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((x) => x.type === 'tool_result' && x.tool_use_id === 'toolu_call').at(-1);
  R[n] = `## ${n}\n  サーバーの答え: ${d}\n  AIに届いたもの: ${c ? JSON.stringify(c.content) : 'なし ' + out.slice(0, 200)}`; } }));
for (const n of Object.keys(C)) console.log(R[n]);
process.exit(0);
