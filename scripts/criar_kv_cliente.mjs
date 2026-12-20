// Cria (uma vez) o namespace KV "laupp-cliente-previa" da ÁREA DO CLIENTE da prévia. Lê o token do cofre dentro do processo
// (nunca imprime). Saída: só o id do namespace (não é segredo), gravado em .deploy/kv_cliente_previa.txt.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, npm_config_cache: 'D:/ProjetosClaude/Ferramentas/_npm_cache' };
for (const l of readFileSync('D:/ProjetosClaude/Credentials/cloudflare.env', 'utf-8').split(/\r?\n/)) {
  const m = /^\s*(CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID)\s*=\s*(.*)\s*$/.exec(l);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}
const wr = path.join(raiz, 'node_modules', '.bin', process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler');
const tmp = path.join(raiz, '.deploy', 'kvtmp');
mkdirSync(tmp, { recursive: true });
writeFileSync(path.join(tmp, 'wrangler.jsonc'), JSON.stringify({ name: 'kvtmp', compatibility_date: '2026-10-01' }));
const lista = spawnSync(wr, ['kv', 'namespace', 'list'], { cwd: tmp, env, shell: true, encoding: 'utf-8' });
let id = '';
if (lista.status === 0) {
  try { id = (JSON.parse(lista.stdout.slice(lista.stdout.indexOf('['))).find((n) => n.title === 'laupp-cliente-previa') ?? {}).id ?? ''; } catch { /* */ }
} else {
  console.log('Sem permissão para listar KV:', (lista.stderr || '').split('\n').find((x) => /error|Authentication|permission/i.test(x)) ?? lista.status);
}
if (!id && lista.status === 0) {
  const c = spawnSync(wr, ['kv', 'namespace', 'create', 'laupp-cliente-previa'], { cwd: tmp, env, shell: true, encoding: 'utf-8' });
  const m = /"id":\s*"([0-9a-f]{32})"|id = "([0-9a-f]{32})"/.exec(c.stdout + c.stderr);
  id = m ? m[1] || m[2] : '';
  if (!id) console.log('Falha ao criar KV:', (c.stderr || c.stdout).split('\n').filter((x) => /error|permission|Auth/i.test(x)).slice(0, 2).join(' | '));
}
if (id) {
  writeFileSync(path.join(raiz, '.deploy', 'kv_cliente_previa.txt'), id);
  console.log('KV pronto:', id);
}
