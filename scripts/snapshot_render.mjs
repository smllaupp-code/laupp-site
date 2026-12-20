// B2 (20/12/2026): gera o HTML pré-renderizado das páginas pesadas e sobe para o R2 (bucket laupp-site-snapshots).
// Uso:  BASE_URL=http://localhost:4342 node scripts/snapshot_render.mjs --so-gerar     (só grava em snap/, não sobe)
//       BASE_URL=http://localhost:4321 node scripts/snapshot_render.mjs                (gera e sobe; token só por env)
// Env:  BASE_URL (servidor do site já rodando: preview/dev), CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID (só para subir; nunca impressos).
// Chaves e rotas: as mesmas de src/lib/snapshot.ts (v1/<caminho>.html). Rotas dinâmicas saem do próprio site:
// bairros = /sitemap-bairros.xml; páginas de /imoveis, /blog e /bairro/* = links ?pagina=N que o próprio HTML mostra.
// Falhou uma página (status, sem <h1, pequena, texto de erro, noindex indevido) = mantém a cópia anterior; nada vazio sobe.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SO_GERAR = process.argv.includes('--so-gerar');
const BASE = (process.env.BASE_URL || 'http://localhost:4321').replace(/\/+$/, '');
const BUCKET = 'laupp-site-snapshots';
const PASTA = path.join(raiz, 'snap');
const UA = 'laupp-snapshot/1';
const TAMANHO_MIN = 5000;
const MAX_PAGINAS = 60; // trava de segurança por lista
const SEM_INDEXACAO_OK = new Set(['/comparar', '/favoritos']); // noindex de propósito
const ERRO = /error\s*1102|worker exceeded|exceeded resource limits|503 service|service unavailable|estamos atualizando os im[óo]veis|site em atualiza/i;

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const pausa = () => dormir(1000 + Math.floor(Math.random() * 2000) + Math.random()); // 1–3 s aleatório
const tira = (rota) => rota.replace(/\?.*$/, '');

/** Mesma regra de src/lib/snapshot.ts#chaveSnapshot para rotas já canônicas ('/', '/imoveis', '/imoveis?pagina=2'). */
export function chaveDeRota(rota) {
  const [caminho, query] = rota.split('?');
  const base = caminho === '/' ? 'index' : caminho.slice(1);
  const pag = query ? /pagina=(\d+)/.exec(query)?.[1] : undefined;
  return pag ? `v1/${base}/pagina-${pag}.html` : `v1/${base}.html`;
}

async function baixar(rota) {
  const r = await fetch(BASE + rota, { headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'manual', signal: AbortSignal.timeout(90_000) });
  const html = r.status === 200 ? await r.text() : '';
  return { status: r.status, html };
}

function validar(rota, status, html) {
  if (status !== 200) return `status ${status}`;
  if (!/<h1[\s>]/i.test(html)) return 'sem <h1';
  if (Buffer.byteLength(html) < TAMANHO_MIN) return `pequena (${Buffer.byteLength(html)} B)`;
  if (ERRO.test(html)) return 'texto de erro (1102/503)';
  const noindex = /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html);
  const esperado = SEM_INDEXACAO_OK.has(tira(rota));
  if (noindex && !esperado) return SO_GERAR ? null : 'noindex indevido (servidor não está em modo produção/SNAPSHOT_RENDER)';
  return null;
}

function maxPagina(html) {
  let m = 1;
  for (const x of html.matchAll(/[?&;]pagina=(\d{1,3})/g)) m = Math.max(m, Number(x[1]));
  return m;
}

const rotas = []; // { rota, html? }
const resultado = { ok: [], falhou: [], semMudanca: [] };
const manifestoArq = path.join(PASTA, '.manifesto.json');
const manifesto = existsSync(manifestoArq) ? JSON.parse(readFileSync(manifestoArq, 'utf-8')) : {};

async function processar(rota) {
  let status = 0, html = '';
  try { ({ status, html } = await baixar(rota)); } catch (e) { resultado.falhou.push(`${rota}: ${e.name === 'TimeoutError' ? 'tempo esgotado' : 'rede'}`); return { html: '' }; }
  const motivo = validar(rota, status, html);
  if (motivo) { resultado.falhou.push(`${rota}: ${motivo}`); return { html: '' }; }
  const chave = chaveDeRota(rota);
  const arq = path.join(PASTA, chave);
  mkdirSync(path.dirname(arq), { recursive: true });
  writeFileSync(arq, html, 'utf-8');
  rotas.push({ rota, chave, arq, hash: createHash('sha256').update(html).digest('hex') });
  return { html };
}

async function listaComPaginas(rota) {
  const p1 = await processar(rota);
  if (!p1.html) return;
  let visto = maxPagina(p1.html);
  for (let n = 2; n <= Math.min(visto, MAX_PAGINAS); n++) {
    await pausa();
    const r = await processar(`${rota}?pagina=${n}`);
    if (r.html) visto = Math.max(visto, maxPagina(r.html));
  }
}

// 1) rotas fixas e listas; 2) bairros do sitemap do próprio site.
console.log(`snapshot_render: base ${BASE}${SO_GERAR ? ' (--so-gerar)' : ''}`);
for (const r of ['/', '/comparar', '/favoritos']) { await processar(r); await pausa(); }
await listaComPaginas('/imoveis'); await pausa();
await listaComPaginas('/blog');
let slugs = [];
try {
  const xml = (await (await fetch(`${BASE}/sitemap-bairros.xml`, { headers: { 'User-Agent': UA } })).text());
  slugs = [...xml.matchAll(/\/bairro\/([a-z0-9-]+)<\/loc>/g)].map((m) => m[1]);
} catch { resultado.falhou.push('/sitemap-bairros.xml: não leu'); }
for (const s of [...new Set(slugs)]) { await pausa(); await listaComPaginas(`/bairro/${s}`); }

// 3) sobe (só mudou) — nada vazio, nada de página que falhou.
if (!SO_GERAR && rotas.length) {
  // Dois jeitos de subir (valores só por env, nunca impressos): S3 do R2 (GitHub Actions: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT)
  // ou o login local do wrangler (SNAPSHOT_LOGIN_LOCAL=1, só neste PC) / CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID.
  const usaS3 = !!(process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_ENDPOINT);
  const usaWrangler = process.env.SNAPSHOT_LOGIN_LOCAL === '1' || !!(process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID);
  if (!usaS3 && !usaWrangler) { console.error('Sem credenciais do R2 no ambiente (R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_ENDPOINT): não sobe.'); process.exitCode = 2; }
  else {
    let s3, PutObjectCommand;
    if (usaS3) {
      const sdk = await import('@aws-sdk/client-s3');
      PutObjectCommand = sdk.PutObjectCommand;
      s3 = new sdk.S3Client({ region: 'auto', endpoint: process.env.R2_ENDPOINT, credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY } });
    }
    const wrangler = path.join(raiz, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
    for (const x of rotas) {
      if (!usaS3 && manifesto[x.chave] === x.hash) { resultado.semMudanca.push(x.chave); continue; }
      let ok = false; let motivo = '';
      if (usaS3) {
        try { await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: x.chave, Body: readFileSync(x.arq), ContentType: 'text/html; charset=utf-8' })); ok = true; }
        catch (e) { motivo = e && e.name ? e.name : 'erro'; }
      } else {
        const r = spawnSync(process.execPath, [wrangler, 'r2', 'object', 'put', `${BUCKET}/${x.chave}`, '--file', x.arq, '--content-type', 'text/html; charset=utf-8', '--remote'], { cwd: raiz, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, stdio: 'ignore' });
        ok = r.status === 0; motivo = `código ${r.status}`;
      }
      if (ok) { manifesto[x.chave] = x.hash; resultado.ok.push(x.chave); }
      else resultado.falhou.push(`${x.chave}: upload falhou (${motivo})`);
    }
    writeFileSync(manifestoArq, JSON.stringify(manifesto, null, 1));
  }
}
const geradas = rotas.map((x) => x.chave);
console.log(`geradas ${geradas.length}: ${geradas.join(', ')}`);
if (!SO_GERAR) console.log(`subiram ${resultado.ok.length}, sem mudança ${resultado.semMudanca.length}`);
if (resultado.falhou.length) { console.log(`FALHARAM ${resultado.falhou.length} (cópia anterior mantida):\n  ${resultado.falhou.join('\n  ')}`); if (!rotas.length || !SO_GERAR) process.exitCode ||= rotas.length ? 0 : 1; }
if (!rotas.length) process.exitCode = 1;
