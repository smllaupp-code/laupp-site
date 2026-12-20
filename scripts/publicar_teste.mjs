// Publica o site no ENDEREÇO DE TESTE (Cloudflare Pages, projeto "laupp-site", *.pages.dev).
// - Lê CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID do cofre DENTRO do script (nunca imprime, nunca grava no projeto).
// - Não liga domínio, não mexe em DNS, não toca nos projetos lauppimovel / prospeccao-sl / funil-laupp.
// - Variáveis do teste: AMBIENTE=teste, LEAD_DRY_RUN=1, SAMY_ATIVA=0.
// Uso: node scripts/publicar_teste.mjs                 (build + publica em modo TESTE: noindex, lead em dry-run)
//      node scripts/publicar_teste.mjs --producao      (PRODUÇÃO: AMBIENTE=producao, lead real por e-mail; ImobDeal só
//                                                        com LEAD_IMOBDEAL=1 no env de quem publica, depois do OK do suporte)
//      node scripts/publicar_teste.mjs --previa        (PRÉVIA do redesign: projeto laupp-site-preview, noindex, lead em dry-run)
//      node scripts/publicar_teste.mjs --sem-build
// Antes de publicar roda o gitleaks (gitleaks-d) em src/ e public/: achado = publicação cancelada.
// IDs PÚBLICOS (Turnstile site key, token do beacon do Web Analytics, chave IndexNow) são lidos do cofre e vão como
// variáveis; SEGREDOS (TURNSTILE_SECRET_KEY, BREVO_API_KEY) ficam só como "secrets" do Pages (gravados pelo Chaveiro).
import { lerConfig, montarHomeTemporaria } from './home_temporaria.mjs';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { limitesCpu } from './limite_cpu.mjs'; // REV21: limits.cpu_ms (só com LAUPP_CPU_MS, plano Workers Paid)
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// --previa: projeto Pages SEPARADO (laupp-site-preview) para o Samuel aprovar o redesign antes de ir ao ar. Nunca toca a produção.
const PREVIA = process.argv.includes('--previa');
const PROJETO = PREVIA ? 'laupp-site-preview' : 'laupp-site';
const COFRE = 'D:\\ProjetosClaude\\Credentials\\cloudflare.env';
const PRODUCAO = process.argv.includes('--producao') && !PREVIA;
// 10/11/2026: sem flag, o deploy ia para o MESMO projeto/branch da produção (laupp-site/main) com AMBIENTE=teste
// (laupp.com.br ficou ~10 min em modo teste: lead em dry-run). Agora sem flag o script PARA.
if (!PREVIA && !PRODUCAO) {
  console.error('PARADO: use --previa (projeto laupp-site-preview, seguro) ou --producao (laupp.com.br). Sem flag publicava na produção em modo teste.');
  process.exit(1);
}
const GITLEAKS = 'D:\\ProjetosClaude\\Ferramentas\\bin\\gitleaks-d.cmd';

/** Lê UMA variável PÚBLICA de um .env do cofre (nunca imprime). Ausente = '' (módulo fica desligado). */
function lerPublico(arquivo, nome) {
  try {
    for (const linha of readFileSync(`D:\\ProjetosClaude\\Credentials\\${arquivo}`, 'utf-8').split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(linha);
      if (m && m[1] === nome) return m[2].replace(/^['"]|['"]$/g, '').trim();
    }
  } catch {
    /* arquivo ausente */
  }
  return '';
}
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const deploy = path.join(raiz, '.deploy');
const site = path.join(deploy, 'site');

function lerCofre() {
  const env = {};
  for (const linha of readFileSync(COFRE, 'utf-8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(linha);
    if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  if (!env.CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID) throw new Error('Cofre sem CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID');
  return { CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID };
}

function rodar(cmd, args, opcoes = {}) {
  const r = spawnSync(cmd, args, { stdio: opcoes.capturar ? 'pipe' : 'inherit', shell: process.platform === 'win32', encoding: 'utf-8', ...opcoes });
  return r;
}

function semMapas(dir) {
  for (const nome of readdirSync(dir)) {
    const p = path.join(dir, nome);
    if (statSync(p).isDirectory()) semMapas(p);
    else if (nome.endsWith('.map')) rmSync(p);
  }
}

const npmCache = { npm_config_cache: 'D:\\ProjetosClaude\\Ferramentas\\_npm_cache', WRANGLER_LOG_PATH: path.join(deploy, 'logs'), WRANGLER_SEND_METRICS: 'false' };

// 0) gitleaks em src/ e public/: segredo esquecido cancela a publicação.
for (const pasta of ['src', 'public', 'scripts']) {
  const g = rodar(GITLEAKS, ['dir', path.join(raiz, pasta), '--redact', '--no-banner'], { cwd: raiz });
  if (g.status !== 0) {
    console.error(`gitleaks achou possível segredo em ${pasta}/: publicação cancelada.`);
    process.exit(1);
  }
}

if (!process.argv.includes('--sem-build')) {
  const b = rodar('npx', ['astro', 'build'], { cwd: raiz, env: { ...process.env, ...npmCache } });
  if (b.status !== 0) process.exit(b.status ?? 1);
}

// O plugin da Cloudflare grava .wrangler/deploy/config.json (redireciona o wrangler para o Worker de dist/server).
// Para o Pages ele atrapalha: removemos e usamos o wrangler.toml gerado em .deploy/.
rmSync(path.join(raiz, '.wrangler', 'deploy', 'config.json'), { force: true });

// 1) Monta a pasta do Pages: estáticos + _worker.js/ (servidor Astro) com um invólucro que repassa o env.
rmSync(deploy, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
cpSync(path.join(raiz, 'dist', 'client'), site, { recursive: true });
const worker = path.join(site, '_worker.js');
cpSync(path.join(raiz, 'dist', 'server'), worker, { recursive: true });
rmSync(path.join(worker, 'wrangler.json'), { force: true });
semMapas(worker); // sem source maps no deploy
writeFileSync(path.join(worker, 'index.js'), readFileSync(path.join(raiz, 'scripts', 'pages_worker_index.js'), 'utf-8'));
// Onda 1 (27/11/2026): cache de HTML + reserva (stale-if-error) + TTL único; o index.js acima importa este arquivo.
writeFileSync(path.join(worker, 'borda_cache.js'), readFileSync(path.join(raiz, 'scripts', 'borda_cache.js'), 'utf-8'));
writeFileSync(path.join(worker, 'registro_visitas.js'), readFileSync(path.join(raiz, 'scripts', 'registro_visitas.js'), 'utf-8'));
const ESTATICOS = ['/js/*', '/css/*', '/img/*', '/v/*', `/${lerPublico('indexnow.env', 'INDEXNOW_KEY') || 'sem-chave'}.txt`, '/favicon.ico', '/favicon-32.png', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest', '/_astro/*'];
// REV20 (03/12/2026) PALIATIVO: home estática de emergência (home em 1102). Se app/paliativo_home/index.html existir (só produção),
// "/" sai da Function (vira arquivo estático, sem CPU de Worker) e os cabeçalhos de segurança vão pelo _headers.
// Reverter = tirar a pasta paliativo_home (mover para "arquivado"); a home volta ao SSR no próximo deploy.
const PALIATIVO_HOME = path.join(raiz, 'paliativo_home');
const HOME_ESTATICA = PRODUCAO && existsSync(path.join(PALIATIVO_HOME, 'index.html'));
if (HOME_ESTATICA) {
  // 18/12: religa os /_astro/*.hash da home estatica ao build atual (para o deploy se o nome nao casar)
  const r = spawnSync(process.execPath, [path.join(raiz, 'scripts', 'religar_home_estatica.mjs')], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('PARADO: home estatica nao casa com o build'); process.exit(1); }
  cpSync(path.join(PALIATIVO_HOME, 'index.html'), path.join(site, 'index.html'));
  console.log('[REV20] home estatica de emergencia incluida: / sai do Worker');
}
// Home temporária (16/12): só com "ativa": true em home_temporaria/config.json; desligar = false e publicar.
const HOME_TEMP = lerConfig().ativa === true;
if (HOME_TEMP) {
  montarHomeTemporaria(site, { producao: PRODUCAO, cfToken: lerPublico('cloudflare_web_analytics.env', 'CF_WA_SITE_TOKEN') });
  if (!HOME_ESTATICA) ESTATICOS.push('/');
  console.log('[home temporaria] ATIVA: / mostra o contador');
}
writeFileSync(path.join(site, '_routes.json'), JSON.stringify({ version: 1, include: ['/*'], exclude: [...ESTATICOS, ...(HOME_ESTATICA ? ['/'] : [])] }, null, 2));
const headersExtras = [
  '',
  '/js/*',
  '  Cache-Control: public, max-age=3600',
  '/img/*',
  '  Cache-Control: public, max-age=86400',
  // B15: arquivos próprios com hash no nome (public/v/<nome>.<hash>.<ext>) = 1 ano, imutáveis. Pasta separada de /img
  // (regras do _headers que casam o mesmo caminho SOMAM os valores do cabeçalho).
  '/v/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/*',
  ...(PRODUCAO ? [] : ['  X-Robots-Tag: noindex, nofollow']),
  '  X-Content-Type-Options: nosniff',
  '',
].join('\n');
const arqHeaders = path.join(site, '_headers');
const headersHome = HOME_ESTATICA || HOME_TEMP ? '\n' + readFileSync(path.join(PALIATIVO_HOME, '_headers_home.txt'), 'utf-8') : '';
writeFileSync(arqHeaders, (existsSync(arqHeaders) ? readFileSync(arqHeaders, 'utf-8') : '') + headersExtras + headersHome);
// IMPORTANTE (06/11): o wrangler procura wrangler.json/.jsonc ANTES do .toml e subia até o app/wrangler.jsonc (dev),
// ignorando o .toml e as variáveis (a Fase 1 rodou só com os padrões do código). Por isso o arquivo do deploy é
// .deploy/wrangler.jsonc (achado primeiro no cwd).
const vars = {
  AMBIENTE: PRODUCAO ? 'producao' : 'teste',
  FONTE_IMOVEIS: process.env.FONTE_IMOVEIS === 'crm' ? 'crm' : 'imobdeal',
  LEAD_DRY_RUN: PRODUCAO ? '0' : '1',
  // Produção: lead vai à roleta "Site laupp.com.br" (webhook provado em 06/11: 201). Desligar só com LEAD_IMOBDEAL=0.
  LEAD_IMOBDEAL: PRODUCAO && process.env.LEAD_IMOBDEAL !== '0' ? '1' : '0',
  // 17/12/2026: lead em paralelo ao Imob8 (ImobDeal segue ligado). Só liga com LEAD_IMOB8=1 e IMOB8_LEAD_URL válida no env de quem publica.
  LEAD_IMOB8: PRODUCAO && process.env.LEAD_IMOB8 === '1' && /^https:\/\/[a-z0-9.-]+\/p\/api\/site\/[a-z0-9-]+\/interesse$/.test(process.env.IMOB8_LEAD_URL ?? '') ? '1' : '0',
  IMOB8_LEAD_URL: PRODUCAO && process.env.LEAD_IMOB8 === '1' ? (process.env.IMOB8_LEAD_URL ?? '') : '',
  GA4_ID: PRODUCAO ? 'G-E7VX911TZH' : '',
  LEAD_EMAIL: '1',
  SAMY_ATIVA: PREVIA ? '1' : '0', // 20/11/2026: Samy (venda < R$ 350 mil) só na PRÉVIA; produção segue 0 até OK do Samuel e da sessão Laupp_Core
  TURNSTILE_SITE_KEY: lerPublico('cloudflare_turnstile.env', 'TURNSTILE_SITE_KEY'),
  CF_WA_TOKEN: lerPublico('cloudflare_web_analytics.env', 'CF_WA_SITE_TOKEN'),
  INDEXNOW_KEY: lerPublico('indexnow.env', 'INDEXNOW_KEY'),
  // Prévia/teste: mostra o aviso de cookies sem carregar medição nenhuma (nunca em produção).
  COOKIE_DEMO: PRODUCAO ? '0' : '1',
  // Área do cliente: DESLIGADA em produção até haver KV + envio real (o modo demonstração mostra o link na tela).
  AREA_CLIENTE: PRODUCAO ? '0' : '1',
  // Meta Pixel (dataset 509272923192164): produção ligado; prévia só com ?pixel_teste=1 (teste sem sujar os dados).
  META_PIXEL_ID: '509272923192164',
  META_PIXEL_TESTE: PRODUCAO ? '0' : '1',
};
// 12/11/2026 (Samuel): registro de acesso por 15 dias no D1 "laupp-acessos" (só produção; id em scripts/d1_acessos.json).
function d1Acessos() {
  const arq = path.join(raiz, 'scripts', 'd1_acessos.json');
  if (!PRODUCAO || !existsSync(arq)) return {};
  const d = JSON.parse(readFileSync(arq, 'utf-8'));
  return d.database_id ? { d1_databases: [{ binding: d.binding || 'ACESSOS', database_name: d.database_name, database_id: d.database_id }] } : {};
}
// 17/11/2026 (Samuel): mini CRM de links curtos (/w/<codigo>), D1 "laupp-links" (binding LINKS); id em scripts/d1_links.json.
// Vale para prévia e produção (bancos separados: o arquivo traz database_id de cada um).
function d1Links() {
  const arq = path.join(raiz, 'scripts', 'd1_links.json');
  if (!existsSync(arq)) return {};
  const d = JSON.parse(readFileSync(arq, 'utf-8'));
  const alvo = PRODUCAO ? d.producao : d.previa;
  return alvo?.database_id ? { d1_databases: [{ binding: 'LINKS', database_name: alvo.database_name, database_id: alvo.database_id }] } : {};
}
function d1Todos() {
  const a = d1Acessos().d1_databases ?? [];
  const l = d1Links().d1_databases ?? [];
  return a.length + l.length ? { d1_databases: [...a, ...l] } : {};
}
// B2 (20/12/2026): HTML pré-renderizado no R2 (src/lib/snapshot.ts). SÓ com LAUPP_SNAPSHOT=1 no env de quem publica, e só
// depois de o bucket "laupp-site-snapshots" existir na conta (sem ele o deploy do Pages falha). Vale para prévia e produção.
// Rollback: publicar sem LAUPP_SNAPSHOT=1 (o gancho vira null e o site renderiza como antes). Ver docs/B2_SNAPSHOT.md.
function r2Snapshot() {
  return process.env.LAUPP_SNAPSHOT === '1' ? { r2_buckets: [{ binding: 'SNAPSHOT', bucket_name: 'laupp-site-snapshots' }] } : {};
}
writeFileSync(
  path.join(deploy, 'wrangler.jsonc'),
  JSON.stringify({ name: PROJETO, pages_build_output_dir: './site', compatibility_date: '2026-10-01', compatibility_flags: ['nodejs_compat'], vars, ...d1Todos(), ...r2Snapshot(), ...(PRODUCAO ? limitesCpu(process.env.LAUPP_CPU_MS) : {}) }, null, 2),
);

// 2) Cria o projeto (se ainda não existir) e publica. O token fica só no env do processo filho.
const env = { ...process.env, ...npmCache, ...lerCofre() };
const wr = path.join(raiz, 'node_modules', '.bin', process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler');
const lista = rodar(wr, ['pages', 'project', 'list', '--json'], { cwd: deploy, env, capturar: true });
const existe = lista.status === 0 && lista.stdout.includes(`"${PROJETO}"`);
if (!existe) {
  console.log(`Criando projeto Pages "${PROJETO}"...`);
  const c = rodar(wr, ['pages', 'project', 'create', PROJETO, '--production-branch', 'main', '--force'] /* --force: cria no Pages clássico (o token só tem permissão de Pages) */, { cwd: deploy, env });
  if (c.status !== 0) process.exit(c.status ?? 1);
}
const d = rodar(wr, ['pages', 'deploy', 'site', '--project-name', PROJETO, '--branch', 'main', '--commit-dirty=true', '--no-bundle'], { cwd: deploy, env });
process.exit(d.status ?? 1);
