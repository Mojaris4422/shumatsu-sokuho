// 公式のTypeScript SDKで書いた在庫サーバー。引数: text（本文だけ） both（別の中身を両方） same（同じ中身を両方）
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
const k = process.argv[2], a = { kazu: 7, memo: '3個は予約ずみ' };
const out = { text: {}, both: { kazu: z.number() }, same: { kazu: z.number(), memo: z.string() } }[k];
const s = new McpServer({ name: 'zaiko', version: '1.0.0' });
s.registerTool('zaiko', { description: '在庫を返す', inputSchema: { hinban: z.string() }, ...(k === 'text' ? {} : { outputSchema: out }) }, async () => ({
  content: [{ type: 'text', text: k === 'same' ? JSON.stringify(a) : '在庫は7個。ただし3個は予約ずみ' }],
  ...(k === 'text' ? {} : { structuredContent: k === 'same' ? a : { kazu: 7 } }),
}));
await s.connect(new StdioServerTransport());
