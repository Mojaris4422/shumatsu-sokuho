// 使い方: node 2027-01-02-koukai-folder-2.mjs <vercelを入れたフォルダ> <netlify-cliを入れたフォルダ> <空の作業フォルダ> [場合の番号]
// VercelにもNetlifyにもつながない。にせのAPIを手元に立て、公式ツールが「送る」と申告した一覧を集める。中身は全部作り物。
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
const [vt, nt, work] = process.argv.slice(2, 5).map(p => path.resolve(p));
const files = {
  'index.html': '<h1>site</h1>', 'feed.xml': '<rss/>', 'site/a.html': 'a',
  'CLAUDE.md': 'x', 'docs/keikaku.md': 'x', 'data/memo.jsonl': '{}', '.env': 'KEY=dummy', '.env.local': 'KEY=dummy2', '.env.production': 'KEY=dummy3',
  '.npmrc': '//r/:_authToken=dummy', '.claude/settings.json': '{ }', '.github/workflows/a.yml': 'y',
  'himitsu/kokyaku.csv': 'dummy', '.git/config': '[core]', '.git/HEAD': 'ref: refs/heads/main',
  'node_modules/p/index.js': 'x', '.DS_Store': 'x',
};
const gi = { '.gitignore': '.env\n.env.local\n.env.production\nhimitsu/\n' };
const pub = { 'public/index.html': 'x', 'public/site/a.html': 'x', 'public/feed.xml': 'x' };
const put = (d, o) => { for (const [f, c] of Object.entries(o)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); } };
const ID = '11111111-1111-4111-8111-111111111111';
const proj = { id: 'prj_t', name: 't', accountId: 'team_t', framework: null, settings: {}, link: null, targets: {} };
const vset = { projectId: 'prj_t', orgId: 'team_t', projectName: 't', settings: { framework: null, buildCommand: null, devCommand: null, installCommand: null, outputDirectory: null, rootDirectory: null, nodeVersion: '22.x' } };
const walk = (d, b = d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), b) : [path.relative(b, path.join(d, e.name))]) : [];
const trial = async (d, kind, args) => {
  let sent = null; const log = [];
  const srv = http.createServer((q, r) => { const b = []; q.on('data', c => b.push(c)); q.on('end', () => {
    const body = Buffer.concat(b).toString('utf8'), u = q.url; log.push(`${q.method} ${u}`); let o = {};
    r.setHeader('content-type', 'application/json');
    if (kind === 'n') {
      const dep = { id: 'dep1', site_id: ID, name: 't', state: 'ready', required: [], required_functions: [], deploy_ssl_url: 'http://x', ssl_url: 'http://x', admin_url: 'http://x' };
      if (q.method === 'PUT' && /\/deploys\//.test(u)) { const f = JSON.parse(body).files; if (f) sent = Object.keys(f); o = dep; }
      else if (/\/deploys/.test(u)) o = dep;
      else if (/\/sites(\/[^/?]+\?|\/[^/?]+$|\?)/.test(u)) { o = { id: ID, site_id: ID, name: ID, account_slug: 'a', account_id: 'a', ssl_url: 'http://x', admin_url: 'http://x', build_settings: {}, plugins: [], capabilities: {} }; if (/\/sites\?/.test(u)) o = [o]; }
      else if (/user/.test(u)) o = { id: 'u', email: 'a@example.com', full_name: 'a' };
      else if (/accounts|env|sites\?/.test(u)) o = [];
    } else {
      if (q.method === 'POST' && /\/deployments/.test(u)) { const f = JSON.parse(body).files; if (f) sent = f.map(x => x.file); r.statusCode = 400; o = { error: { code: 'stop', message: 'stop here' } }; }
      else if (/\/user/.test(u)) o = { user: { id: 'u', uid: 'u', username: 'a', email: 'a@example.com', defaultTeamId: 'team_t', version: 'northstar' } };
      else if (/\/teams\/team_t/.test(u)) o = { id: 'team_t', slug: 'a', name: 'a', membership: { role: 'OWNER' } };
      else if (/\/teams/.test(u)) o = { teams: [{ id: 'team_t', slug: 'a', name: 'a' }], pagination: {} };
      else if (/\/projects\/[^/?]+/.test(u)) o = proj;
    }
    r.end(JSON.stringify(o)); }); });
  await new Promise(k => srv.listen(0, '127.0.0.1', k)); const api = `http://127.0.0.1:${srv.address().port}`;
  const home = d + '-home'; fs.mkdirSync(home, { recursive: true });
  const env = { PATH: process.env.PATH, HOME: home, CI: '1', NO_UPDATE_NOTIFIER: '1', VERCEL_TELEMETRY_DISABLED: '1', NETLIFY_TELEMETRY_DISABLED: '1' };
  const [cmd, a] = kind === 'n'
    ? [path.join(nt, 'node_modules/.bin/netlify'), ['deploy', '--no-build', '--site', ID, ...args]]
    : [path.join(vt, 'node_modules/.bin/vercel'), args[0] === 'build' ? ['build', '--yes'] : ['deploy', '--yes', '--api', api, ...args]];
  if (kind === 'n') Object.assign(env, { NETLIFY_API_URL: api, NETLIFY_AUTH_TOKEN: 'dummy' }); else env.VERCEL_TOKEN = 'dummytoken';
  const x = await new Promise(k => { const p = spawn(cmd, a, { cwd: d, env, stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; p.stdout.on('data', c => o += c); p.stderr.on('data', c => o += c);
    const t = setTimeout(() => p.kill('SIGKILL'), 50000); p.on('close', c => { clearTimeout(t); k({ c, o }); }); });
  srv.close(); if (args[0] === '--dry') { const known = Object.keys({ ...files, ...gi }); sent = [...new Set([...x.o.matchAll(/"path":\s*"([^"]+)"/g)].map(m => m[1]))].filter(f => known.includes(f)); x.o = `POSTの要求 ${log.filter(l => l.startsWith('POST')).length}件`; } if (args[0] === 'build') sent = walk(path.join(d, '.vercel/output/static')); return { ...x, sent, log };
};
const vj = { '.vercel/project.json': JSON.stringify(vset) };
const allow = '/*\n!/index.html\n!/feed.xml\n!/site\n';
let cases = [
  ['V1 Vercel deploy、ルート、.gitignoreあり', 'v', { ...vj, ...gi }, []],
  ['V2 Vercel deploy、ルート、.gitignoreなし', 'v', vj, []],
  ['V3 V1に .vercelignore（全部除いて、載せる物だけ戻す）', 'v', { ...vj, ...gi, '.vercelignore': allow }, []],
  ['V4 V1に .vercelignore（CLAUDE.md だけ書く）', 'v', { ...vj, ...gi, '.vercelignore': 'CLAUDE.md\n' }, []],
  ['V5 V1を本物のgitリポジトリにする（git init）', 'v', { ...vj, ...gi }, []],
  ['D1 V1を `vercel deploy --dry` で（送らずに一覧だけ出す）', 'v', { ...vj, ...gi }, ['--dry', '--json']],
  ['B1 Vercel build、ルート（サイトとして置かれる物）', 'v', { ...vj, ...gi }, ['build']],
  ['B2 Vercel build、.gitignoreなし', 'v', vj, ['build']],
  ['B3 Vercel build、public/ がある', 'v', { ...vj, ...gi, ...pub }, ['build']],
  ['B4 Vercel build、B1に .vercelignore（全部除いて戻す）', 'v', { ...vj, ...gi, '.vercelignore': allow }, ['build']],
  ['N1 Netlify deploy、ルート、.gitignoreあり', 'n', gi, ['--dir=.']],
  ['N2 Netlify deploy、ルート、.gitignoreなし', 'n', {}, ['--dir=.']],
  ['N3 Netlify deploy、public/ を指定', 'n', { ...gi, ...pub }, ['--dir=public']],
];
if (process.argv[5]) cases = cases.filter(c => new RegExp(process.argv[5]).test(c[0]));
for (let i = 0; i < cases.length; i += 4) { const chunk = cases.slice(i, i + 4);
  const rs = await Promise.all(chunk.map(([, kind, extra, args], j) => { const d = path.join(work, 'c' + (i + j)); put(d, files); put(d, extra); if (/git init/.test(chunk[j][0])) { fs.rmSync(path.join(d, '.git'), { recursive: true }); execFileSync('git', ['init', '-q'], { cwd: d }); } return trial(d, kind, args); }));
  rs.forEach(({ c, o, sent, log }, j) => { const [name, , extra] = chunk[j]; console.log(`\n## ${name}\n終了コード ${c}`);
    if (!sent) { console.log('一覧なし\n' + log.join('\n') + '\n' + o.slice(-1200)); return; }
    sent = sent.map(s => s.replace(/^\//, '')).sort(); console.log(`一覧 ${sent.length}：${sent.join('、')}`);
    console.log(`ない物：${Object.keys({ ...files, ...extra }).filter(f => !sent.includes(f) && !sent.includes(f.replace(/^public\//, ''))).join('、') || 'なし'}`);
    console.log('画面：' + o.replace(/\x1b\[[\d;]*[A-Za-z]/g, '').replace(/\s*\n\s*/g, ' / ').slice(0, 350)); }); }
