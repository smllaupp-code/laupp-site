// Auditoria LOCAL dos 404/redirecionamentos do Search Console contra o resolvedor de 301 do site (sem rede).
// Monta src/lib/redirecionamentos.ts com o esbuild do projeto e classifica cada URL antiga:
//   ok_301      → 1 salto até uma rota que responde 200 (destino conhecido e que não redireciona de novo)
//   cadeia      → o destino redireciona outra vez (2+ saltos)
//   destino_404 → o destino não existe no site
//   home        → foi para "/" (proibido, salvo a própria home)
//   sem_regra   → nenhuma regra: o roteador do site decide (404 se a rota não existir)
//   nativa_200  → a URL antiga já é rota válida do site novo
// Uso: node tests/auditar_404_gsc.mjs [csv ...]   (padrão: docs/gsc_export_2026-11-06/404.csv e redirecionamento.csv)
// Saída: docs/gsc_export_2026-11-06/auditoria_<nome>.csv + resumo no console. Sai com 1 se houver falha.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(app, '..', 'docs', 'gsc_export_2026-11-06');
const tmp = mkdtempSync(path.join(tmpdir(), 'laupp301-'));
const entrada = path.join(tmp, 'entrada.ts');
writeFileSync(
  entrada,
  [
    `export { resolverRedirecionamento, normalizarCaminho } from ${JSON.stringify(path.join(app, 'src/lib/redirecionamentos.ts').replace(/\\/g, '/'))};`,
    `export { BAIRROS_FIXOS } from ${JSON.stringify(path.join(app, 'src/lib/bairros.ts').replace(/\\/g, '/'))};`,
    `export { COLECOES } from ${JSON.stringify(path.join(app, 'src/lib/colecoes.ts').replace(/\\/g, '/'))};`,
    `export { PREDIOS } from ${JSON.stringify(path.join(app, 'src/lib/predios.ts').replace(/\\/g, '/'))};`,
  ].join('\n'),
);
const saidaMjs = path.join(tmp, 'r.mjs');
const esbuild = path.join(app, 'node_modules', 'esbuild', 'bin', 'esbuild');
execFileSync(process.execPath, [esbuild, entrada, '--bundle', '--format=esm', '--platform=node', `--outfile=${saidaMjs}`, '--log-level=error']);
const { resolverRedirecionamento, BAIRROS_FIXOS, COLECOES, PREDIOS } = await import(pathToFileURL(saidaMjs).href);

const posts = new Set(readdirSync(path.join(app, 'src/content/blog')).filter((a) => a.endsWith('.md')).map((a) => a.slice(0, -3)));
const bairros = new Set(BAIRROS_FIXOS.map((b) => b.slug));
const colecoes = new Set(COLECOES.map((c) => c.slug));
const predios = new Set(PREDIOS.map((p) => p.slug));
const FIXAS = new Set(['/', '/imoveis', '/predios', '/blog', '/sobre', '/contato', '/anunciar', '/privacidade', '/favoritos', '/comparar', '/feed.xml', '/llms.txt', '/llms-full.txt', '/robots.txt', '/sitemap.xml']);

/** A rota responde 200 no site novo? (status 410 = rota existe, mas imóvel saiu; tratado como "gone"). */
export function rotaValida(caminho) {
  const p = caminho.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/';
  if (FIXAS.has(p)) return true;
  let m;
  if ((m = /^\/imoveis\/([^/]+)$/.exec(p))) return colecoes.has(m[1]);
  if ((m = /^\/bairro\/([^/]+)$/.exec(p))) return bairros.has(m[1]);
  if ((m = /^\/bairro\/([^/]+)\/([^/]+)$/.exec(p))) return bairros.has(m[1]) && colecoes.has(m[2]);
  if ((m = /^\/predio\/([^/]+)$/.exec(p))) return predios.has(m[1]);
  if ((m = /^\/blog\/([^/]+)$/.exec(p))) return posts.has(m[1]);
  if (/^\/imovel\/\d{1,7}(-[a-z0-9-]+)?$/.test(p)) return true; // ficha: 200 ou 410 (o roteador acha pelo código)
  return false;
}

function classificar(url) {
  const caminho = new URL(url).pathname;
  const r = resolverRedirecionamento(caminho);
  if (!r || r.destino === caminho) return { caminho, destino: '', classe: rotaValida(caminho) ? 'nativa_200' : 'sem_regra', status: '' };
  if (r.status === 410) return { caminho, destino: '', classe: 'gone_410', status: 410 };
  const d = r.destino;
  const segundo = resolverRedirecionamento(d.split('#')[0]);
  if (segundo && segundo.destino !== d) return { caminho, destino: d, classe: 'cadeia', status: r.status };
  if (d === '/' && caminho !== '/') return { caminho, destino: d, classe: 'home', status: r.status };
  return { caminho, destino: d, classe: rotaValida(d) ? 'ok_301' : 'destino_404', status: r.status };
}

const arquivos = process.argv.slice(2).length ? process.argv.slice(2) : ['404.csv', 'redirecionamento.csv'].map((a) => path.join(docs, a));
let falhou = false;
for (const arq of arquivos) {
  const linhas = readFileSync(arq, 'utf-8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean).slice(1);
  const urls = linhas.map((l) => l.split(/[,;]/)[0].trim()).filter((u) => u.startsWith('http'));
  const res = urls.map(classificar);
  const conta = {};
  for (const r of res) conta[r.classe] = (conta[r.classe] ?? 0) + 1;
  const destinos = {};
  for (const r of res) if (r.destino) destinos[r.destino] = (destinos[r.destino] ?? 0) + 1;
  const nome = path.basename(arq, '.csv');
  writeFileSync(path.join(docs, `auditoria_${nome}.csv`), ['caminho;classe;status;destino', ...res.map((r) => `${r.caminho};${r.classe};${r.status};${r.destino}`)].join('\n') + '\n');
  console.log(`\n== ${nome}: ${urls.length} URLs`, conta);
  console.log('destinos mais comuns:', Object.entries(destinos).sort((a, b) => b[1] - a[1]).slice(0, 12));
  // /cdn-cgi/ é da Cloudflare (o app não recebe): fica no relatório, mas não reprova.
  const ruins = res.filter((r) => ['sem_regra', 'cadeia', 'destino_404', 'home'].includes(r.classe) && !r.caminho.startsWith('/cdn-cgi/'));
  for (const r of ruins.slice(0, 40)) console.log(' -', r.classe, r.caminho, r.destino);
  if (ruins.length) falhou = true;
}
process.exit(falhou ? 1 : 0);
