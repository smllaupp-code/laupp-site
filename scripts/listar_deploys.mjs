// Lista os últimos deploys de um projeto Pages (só id, data, ambiente e URL; o token é lido do cofre e nunca impresso).
// Uso: node scripts/listar_deploys.mjs laupp-site
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, npm_config_cache: 'D:/ProjetosClaude/Ferramentas/_npm_cache' };
for (const l of readFileSync('D:/ProjetosClaude/Credentials/cloudflare.env', 'utf-8').split(/\r?\n/)) {
  const m = /^\s*(CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID)\s*=\s*(.*)\s*$/.exec(l);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}
const tmp = path.join(raiz, '.deploy', 'kvtmp'); mkdirSync(tmp, { recursive: true });
writeFileSync(path.join(tmp, 'wrangler.jsonc'), JSON.stringify({ name: 'tmp', compatibility_date: '2026-10-01' }));
const wr = path.join(raiz, 'node_modules', '.bin', process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler');
const r = spawnSync(`"${wr}" pages deployment list --project-name ${process.argv[2]} --json`, { cwd: tmp, env, shell: true, encoding: 'utf-8' });
try {
  const lista = JSON.parse(r.stdout.slice(r.stdout.indexOf('[')));
  for (const d of lista.slice(0, 6)) console.log([d.Id ?? d.id, d.Environment ?? d.environment, d.Branch ?? d.branch, d.Deployment ?? d.url, d['Created on'] ?? d.created_on].join(' | '));
} catch {
  console.log('falhou', r.status, (r.stderr || '').split('\n').filter((x) => /error/i.test(x)).slice(0, 2).join(' '));
}
