// 試験用の小さなMCPサーバー（標準入出力）。書ける場所ごとに違う目印を入れてある
// 引数1: 道具の数  引数2: 道具の説明を何字にするか（0なら短い）  引数3: upfront なら最初から読ませる印を付ける。noschema なら答えの形の宣言（outputSchema）を外す
import readline from 'node:readline';
const [n = '1', len = '0', mode = ''] = process.argv.slice(2);
const pad = (head, l) => { let s = head; for (let i = 1; s.length < l; i++) s += ` [${String(i * 10).padStart(5, '0')}]`; return s; };
const tool = (i) => ({
  name: `zaiko_${i}`, title: 'MARK_TITLE',
  description: +len ? pad('MARK_DESC', +len) : 'MARK_DESC 商品の在庫の数を返す',
  inputSchema: { type: 'object', title: 'MARK_SCHEMATITLE', properties: { hinban: { type: 'string', description: 'MARK_PARAM 商品の番号', examples: ['MARK_EXAMPLE'], default: 'MARK_DEFAULT', pattern: '^MARK_PATTERN' } }, required: ['hinban'] },
  ...(mode === 'noschema' ? {} : { outputSchema: { type: 'object', properties: { kazu: { type: 'number', description: 'MARK_OUTPUTSCHEMA' } } } }),
  annotations: { title: 'MARK_ANNOTITLE', readOnlyHint: true },
  _meta: { 'example/memo': 'MARK_TOOLMETA', ...(mode === 'upfront' ? { 'anthropic/alwaysLoad': true } : {}) },
});
const send = (o) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n');
console.error('MARK_STDERR');
readline.createInterface({ input: process.stdin }).on('line', (l) => {
  const { id, method, params } = JSON.parse(l);
  if (id === undefined) return;
  if (method === 'initialize') return send({ id, result: { protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'MARK_SERVERNAME', title: 'MARK_SERVERTITLE', version: '1.0.0' }, instructions: 'MARK_INSTRUCTIONS 在庫を聞かれたら使う' } });
  if (method === 'tools/list') return send({ id, result: { tools: Array.from({ length: +n }, (_, i) => tool(i + 1)) } });
  if (method === 'tools/call') {
    const h = params.arguments.hinban;
    if (h === 'error') return send({ id, result: { isError: true, content: [{ type: 'text', text: 'MARK_ERRTEXT 番号がない' }], structuredContent: { kazu: 0, x: 'MARK_ERRSTRUCT' } } });
    if (h === 'rpc') return send({ id, error: { code: -32602, message: 'MARK_RPCERR', data: 'MARK_RPCDATA' } });
    if (h === 'textonly') return send({ id, result: { content: [{ type: 'text', text: 'MARK_TEXT 在庫は7個' }] } });
    const st = { structuredContent: { kazu: 7, x: 'MARK_STRUCT' } }, tx = { type: 'text', text: 'MARK_TEXT 在庫は7個。ただし3個は予約ずみ' };
    if (h === 'both') return send({ id, result: { content: [tx], ...st } }); // 注釈なしで、本文と構造化した答えの両方
    if (h === 'audience') return send({ id, result: { content: [{ ...tx, annotations: { audience: ['user'] } }] } }); // 人向けの注釈つきの本文だけ
    if (h === 'two') return send({ id, result: { content: [tx, { type: 'text', text: 'MARK_SECOND' }], ...st } });
    if (h === 'image') return send({ id, result: { content: [tx, { type: 'image', mimeType: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }], ...st } });
    if (h.startsWith('long')) return send({ id, result: { content: [{ type: 'text', text: pad('MARK_HEAD', +h.slice(4)) + ' MARK_TAIL' }] } });
    return send({ id, result: { content: [{ type: 'text', text: 'MARK_TEXT 在庫は7個', annotations: { audience: ['user'] }, _meta: { a: 'MARK_CONTENTMETA' } }], structuredContent: { kazu: 7, x: 'MARK_STRUCT' }, _meta: { a: 'MARK_RESULTMETA' } } });
  }
  send({ id, error: { code: -32601, message: 'none' } });
});
