// ROLLBACK da produção (projeto Pages "laupp-site") para um deploy anterior. Uso: node scripts/rollback_producao.mjs <id-do-deploy>
// Token lido do cofre dentro do processo (nunca impresso). API oficial: POST /pages/projects/{p}/deployments/{id}/rollback.
import { readFileSync } from 'node:fs';
const id = process.argv[2];
if (!/^[0-9a-f-]{36}$/.test(id ?? '')) {
  console.log('Informe o id do deploy (36 caracteres). Anotado em docs/HANDOFF.md.');
  process.exit(1);
}
const env = {};
for (const l of readFileSync('D:/ProjetosClaude/Credentials/cloudflare.env', 'utf-8').split(/\r?\n/)) {
  const m = /^\s*(CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID)\s*=\s*(.*)\s*$/.exec(l);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}
const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/pages/projects/laupp-site/deployments/${id}/rollback`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}` },
});
const j = await r.json().catch(() => ({}));
console.log(r.ok && j.success ? `Rollback feito para ${id}.` : `Falhou (${r.status}): ${(j.errors ?? []).map((e) => e.message).join('; ')}`);
