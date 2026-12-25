// Claude Codeが送ってくる依頼文を記録するだけの、偽のAPIサーバー（手元だけで動く）
import http from 'node:http';
import fs from 'node:fs';
const log = process.argv[2];
http.createServer((q, s) => {
  let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
    if (!q.url.startsWith('/v1/messages') || q.url.includes('count_tokens')) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end('{"input_tokens":1}'); }
    const j = JSON.parse(b);
    const texts = j.messages.filter((m) => m.role === 'user').flatMap((m) => typeof m.content === 'string' ? [m.content] : m.content.filter((c) => c.type === 'text').map((c) => c.text));
    fs.appendFileSync(log, JSON.stringify(texts) + '\n');
    const msg = { id: 'msg_1', type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } };
    if (!j.stream) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ ...msg, content: [{ type: 'text', text: 'OK' }], stop_reason: 'end_turn' })); }
    s.writeHead(200, { 'content-type': 'text/event-stream' });
    const e = (t, d) => s.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`);
    e('message_start', { message: msg });
    e('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    e('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'OK' } });
    e('content_block_stop', { index: 0 });
    e('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } });
    e('message_stop', {}); s.end();
  });
}).listen(8765, '127.0.0.1');
