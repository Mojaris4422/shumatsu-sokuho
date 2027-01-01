// 使い方: node 2027-01-01-koukai-folder.mjs <wranglerを入れたフォルダ> <空の作業フォルダ> [動かす場合の番号。例 'W2|W4']
// Cloudflareにはつながない。にせのAPIを手元に立て、wranglerが「送る」と申告したファイルの一覧を集める。
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const [tool, work] = process.argv.slice(2).map(p => path.resolve(p));
const wr = path.join(tool, 'node_modules/wrangler/bin/wrangler.js');
// 中身は全部作り物
const files = {
  'index.html': '<h1>site</h1>', 'feed.xml': '<rss/>', 'site/a.html': 'a',
  'CLAUDE.md': 'x', 'docs/keikaku.md': 'x', 'data/memo.jsonl': '{}', '.env': 'KEY=dummy', '.env.local': 'KEY=dummy',
  '.dev.vars': 'KEY=dummy', '.npmrc': '//r/:_authToken=dummy', '.claude/settings.json': '{}', '.github/workflows/a.yml': 'x',
  '.gitignore': '.env\n.env.local\n.dev.vars\nhimitsu/\n', 'himitsu/kokyaku.csv': 'dummy', '.git/config': '[core]', '.git/HEAD': 'ref',
  'node_modules/p/index.js': 'x', 'package.json': '{"name":"t","private":true}', '.DS_Store': 'x', 'functions/api.js': 'export const onRequest=()=>new Response("x")',
};
const put = (d, o) => { for (const [f, c] of Object.entries(o)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); } };
const jwt = 'e30.' + Buffer.from(JSON.stringify({ exp: 4e9, max_file_count_allowed: 20000 })).toString('base64url') + '.x';
const trial = async (d, args) => { let sent = null, log = [];
const srv = http.createServer((q, r) => { const b = []; q.on('data', c => b.push(c)); q.on('end', () => {
  const body = Buffer.concat(b).toString('latin1'), u = q.url; log.push(`${q.method} ${u}`);
  let result = {};
  r.setHeader('content-type', 'application/json');
  if (q.method === 'GET' && /\/workers\/(services|scripts|workers)\/t/.test(u)) { r.statusCode = 404; return r.end(JSON.stringify({ success: false, errors: [{ code: 10090, message: 'not found' }], messages: [], result: null })); }
  if (u.includes('assets-upload-session')) { sent = Object.keys(JSON.parse(body).manifest); result = { jwt, buckets: [] }; }
  else if (u.includes('upload-token')) result = { jwt };
  else if (u.includes('check-missing')) result = [];
  else if (/\/deployments/.test(u) && q.method === 'POST' && u.includes('/pages/')) { const m = body.match(/name="manifest"\r\n(?:.*\r\n)*?\r\n(\{.*?\})\r\n/); if (m) sent = Object.keys(JSON.parse(m[1])); result = { id: 'x', url: 'http://x', latest_stage: { name: 'deploy', status: 'success' } }; }
  else if (/\/pages\/projects\/t$/.test(u)) result = { name: 't', production_branch: 'main', deployment_configs: { production: {}, preview: {} } };
  else if (u.includes('/memberships') || u.endsWith('/accounts')) result = [];
  r.end(JSON.stringify({ success: true, errors: [], messages: [], result }));
}); });
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const api = `http://127.0.0.1:${srv.address().port}/client/v4`;
const run = (cwd, args) => new Promise(k => {
  const px = Object.fromEntries(['HTTPS_PROXY', 'NODE_EXTRA_CA_CERTS', 'npm_config_cafile'].filter(k => process.env[k]).map(k => [k, process.env[k]]));
  const env = { ...px, NO_PROXY: '127.0.0.1,localhost', PATH: process.env.PATH, HOME: path.join(cwd, '../home-' + path.basename(cwd)), CI: '1', CLOUDFLARE_API_TOKEN: 'dummy', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_API_BASE_URL: api, WRANGLER_SEND_METRICS: 'false', NO_UPDATE_NOTIFIER: '1' };
  const p = spawn('node', [wr, ...args], { cwd, env }); let o = ''; p.stdout.on('data', c => o += c); p.stderr.on('data', c => o += c);
  const t = setTimeout(() => p.kill(), 90000); p.on('close', c => { clearTimeout(t); k({ c, o }); }); });
const x = await run(d, args); srv.close(); return { ...x, sent, log }; };
const conf = dir => JSON.stringify({ name: 't', compatibility_date: '2026-12-01', assets: { directory: dir } });
const cases = [
  ['W1 Workers、ルートを指定、除外なし', { 'wrangler.jsonc': conf('.') }, ['deploy']],
  ['W2 Workers、設定ファイルなし（自動設定）', {}, ['deploy']],
  ['W3 W1に .assetsignore（.env だけ書く）', { 'wrangler.jsonc': conf('.'), '.assetsignore': '.env\n' }, ['deploy']],
  ['W4 W2に .assetsignore（.env だけ書く）', { '.assetsignore': '.env\n' }, ['deploy']],
  ['W5 Workers、公開用フォルダだけ', { 'wrangler.jsonc': conf('./public'), 'public/index.html': 'x', 'public/site/a.html': 'x', 'public/feed.xml': 'x' }, ['deploy']],
  ['W6 W1に .assetsignore（全部除いて、載せる物だけ戻す）', { 'wrangler.jsonc': conf('.'), '.assetsignore': '/*\n!/index.html\n!/feed.xml\n!/site\n' }, ['deploy']],
  ['P1 Pages、ルートを直接送る', {}, ['pages', 'deploy', '.', '--project-name=t', '--branch=main', '--commit-dirty=true']],
  ['P2 P1に .assetsignore（.env だけ書く）', { '.assetsignore': '.env\n' }, ['pages', 'deploy', '.', '--project-name=t', '--branch=main', '--commit-dirty=true']],
  ['P3 Pages、公開用フォルダだけ', { 'public/index.html': 'x', 'public/site/a.html': 'x', 'public/feed.xml': 'x' }, ['pages', 'deploy', 'public', '--project-name=t', '--branch=main', '--commit-dirty=true']],
];
if (process.argv[4]) { const re = new RegExp(process.argv[4]); cases.splice(0, cases.length, ...cases.filter(c => re.test(c[0]))); }
const results = await Promise.all(cases.map(([name, extra, args], i) => {
  const d = path.join(work, 'c' + i); put(d, files); put(d, extra);
  if (/^W/.test(name)) fs.rmSync(path.join(d, 'functions'), { recursive: true }); // あると自動設定が止まる
  return trial(d, args); }));
for (const [i, [name, extra]] of cases.entries()) {
  const d = path.join(work, 'c' + i); let { c, o, sent, log } = results[i];
  console.log(`\n## ${name}\n終了コード ${c}`);
  if (!sent) { console.log('一覧なし'); console.log(log.join('\n')); console.log(o.slice(-1800)); continue; }
  sent = sent.map(s => s.replace(/^\//, '')).sort();
  console.log(`送った物 ${sent.length}：${sent.join('、')}`);
  console.log(`除かれた物：${Object.keys({ ...files, ...extra }).filter(f => !sent.includes(f) && !sent.includes(f.replace(/^public\//, ''))).join('、') || 'なし'}`);
  const w = o.split('\n').filter(l => /WARN|warn|ignore|sensitive|secret/i.test(l)); console.log('警告：' + (w.join(' / ').replace(/\x1b\[[\d;]*m/g, '').slice(0, 500) || 'なし'));
  if (/W2|W4/.test(name)) { const g = path.join(d, '.assetsignore'); console.log('残った .assetsignore：' + (fs.existsSync(g) ? JSON.stringify(fs.readFileSync(g, 'utf8')) : 'なし')); console.log(o.replace(/\x1b\[[\d;]*m/g, '').slice(0, 1600)); }
}
