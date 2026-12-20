// Prepara o mini CRM de links curtos na Cloudflare (rodar UMA vez; seguro repetir). QUEM RODA É O CHAVEIRO.
// Este script NÃO lê o cofre: recebe tudo por variáveis de ambiente, que o Chaveiro carrega do cofre sem exibir:
//   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID  (conta Cloudflare do smllaupp)
//   LINKS_TOKEN                                   (token novo do painel/publicação; o Chaveiro gera e guarda no cofre)
// O que faz: 1) cria os bancos D1 "laupp-links" (produção) e "laupp-links-previa" (prévia) e aplica d1_links_schema.sql;
// 2) grava os ids em scripts/d1_links.json (lido por publicar_teste.mjs); 3) grava o secret LINKS_TOKEN nos projetos
// Pages laupp-site e laupp-site-preview. Nunca imprime o token.
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const v of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'LINKS_TOKEN']) {
  if (!process.env[v]) throw new Error(`falta a variável ${v}`);
}
const env = { ...process.env, npm_config_cache: 'D:/ProjetosClaude/Ferramentas/_npm_cache', WRANGLER_SEND_METRICS: 'false' };
const wrangler = path.join(raiz, 'node_modules', '.bin', 'wrangler.cmd');
const rodar = (args, input) => spawnSync(`"${wrangler}"`, args, { env, input, encoding: 'utf-8', shell: true, cwd: path.join(raiz, '.deploy') });

function listar() {
  try {
    return JSON.parse(rodar(['d1', 'list', '--json']).stdout);
  } catch {
    return [];
  }
}

function banco(nome) {
  let achou = listar().find((b) => b.name === nome);
  if (!achou) {
    const r = rodar(['d1', 'create', nome]);
    if (r.status !== 0) throw new Error(`falhou criar ${nome}: ${(r.stderr || r.stdout).slice(0, 200)}`);
    achou = listar().find((b) => b.name === nome);
  }
  const a = rodar(['d1', 'execute', nome, '--remote', '--yes', '--file', path.join(raiz, 'scripts', 'd1_links_schema.sql')]);
  if (a.status !== 0) throw new Error(`falhou aplicar esquema em ${nome}: ${(a.stderr || a.stdout).slice(0, 200)}`);
  return { database_name: nome, database_id: achou.uuid };
}

const ids = { producao: banco('laupp-links'), previa: banco('laupp-links-previa') };
writeFileSync(path.join(raiz, 'scripts', 'd1_links.json'), JSON.stringify(ids, null, 2));
console.log('Bancos prontos; ids gravados em scripts/d1_links.json');

for (const projeto of ['laupp-site', 'laupp-site-preview']) {
  const r = rodar(['pages', 'secret', 'put', 'LINKS_TOKEN', '--project-name', projeto], process.env.LINKS_TOKEN);
  console.log(projeto, r.status === 0 ? 'secret gravado' : `falhou (${r.status}) ${(r.stderr || '').slice(0, 120)}`);
}
