// Grava as URLs dos webhooks das roletas do ImobDeal como SECRETS do Pages laupp-site (production), pelo stdin.
// Lê do cofre, nunca imprime valor. Uso: node scripts/gravar_segredos_webhook.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = (arq) =>
  Object.fromEntries(
    readFileSync(arq, 'utf-8')
      .split(/\r?\n/)
      .map((l) => /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l))
      .filter(Boolean)
      .map((m) => [m[1], m[2].replace(/^['"]|['"]$/g, '')]),
  );
const cf = ler('D:/ProjetosClaude/Credentials/cloudflare.env');
const wh = ler('D:/ProjetosClaude/Credentials/imobdeal_webhooks.env');
const env = { ...process.env, CLOUDFLARE_API_TOKEN: cf.CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: cf.CLOUDFLARE_ACCOUNT_ID, npm_config_cache: 'D:/ProjetosClaude/Ferramentas/_npm_cache', WRANGLER_SEND_METRICS: 'false' };
const wrangler = path.join(raiz, 'node_modules', '.bin', 'wrangler.cmd');
for (const [nome, chave] of [['IMOBDEAL_WEBHOOK_SITE', 'IMOBDEAL_WEBHOOK_ROLETA_SITE'], ['IMOBDEAL_WEBHOOK_CAPTACAO', 'IMOBDEAL_WEBHOOK_ROLETA_CAPTACAO']]) {
  if (!wh[chave]) { console.log(nome, 'sem valor no cofre'); continue; }
  const r = spawnSync(`"${wrangler}"`, ['pages', 'secret', 'put', nome, '--project-name', 'laupp-site'], { input: wh[chave], env, encoding: 'utf-8', shell: true, cwd: path.join(raiz, '.deploy') });
  const linhas = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /Success|error|✘/i.test(l)).join(' | ').slice(0, 200);
  console.log(nome, r.status === 0 ? 'gravado' : `falhou (${r.status})`, linhas);
}
