// Gera src/lib/mapa_301.json a partir de docs/MAPA_301_TECIMOB.csv (772 URLs antigas do Tecimob).
// Regras: chave = caminho antigo normalizado (sem domínio, sem barra final, minúsculo, decodificado). TUDO é 301, 1 salto.
//   - destino igual à origem ("/") → ignorado (já responde 200);
//   - BLOG (publicado em 06/11, Integrador 2): o post que declara o caminho antigo em `antigos:` (src/content/blog/*.md)
//     ganha o 301; senão, o post com o mesmo slug do destino sugerido; senão, /blog (nunca a home);
//   - PRÉDIOS: os do lote em src/lib/predios.json (`antigos`) vão para /predio/{slug}; os demais seguem a sugestão do CSV;
//   - /lancamentos → /imoveis (página de lançamentos ainda não existe).
// Uso: node scripts/gerar_mapa_301.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const csv = readFileSync(path.join(raiz, '..', 'docs', 'MAPA_301_TECIMOB.csv'), 'utf-8').replace(/^﻿/, '');
const [cab, ...linhas] = csv.split(/\r?\n/).filter(Boolean);
const col = cab.split(';');
const iA = col.indexOf('url_antiga');
const iN = col.indexOf('url_nova_sugerida');

export function normalizar(caminho) {
  let p = caminho;
  try { p = decodeURI(p); } catch { /* mantém */ }
  p = p.split('?')[0].split('#')[0].toLowerCase().replace(/\/+$/, '');
  return p === '' ? '/' : p;
}

// Posts do blog: id = nome do arquivo; `antigos` lidos do cabeçalho YAML (lista simples "  - "/caminho"").
const dirBlog = path.join(raiz, 'src', 'content', 'blog');
const posts = new Set();
const antigoParaPost = {};
for (const arq of readdirSync(dirBlog).filter((a) => a.endsWith('.md'))) {
  const id = arq.replace(/\.md$/, '');
  posts.add(id);
  const cabecalho = readFileSync(path.join(dirBlog, arq), 'utf-8').split(/^---\s*$/m)[1] ?? '';
  const bloco = /^antigos:\s*\n((?:\s+-\s+.*\n?)+)/m.exec(cabecalho);
  for (const m of (bloco?.[1] ?? '').matchAll(/-\s+"?([^"\n]+)"?/g)) antigoParaPost[normalizar(m[1].trim())] = `/blog/${id}`;
}

// Prédios do lote (páginas /predio/{slug}).
const predios = JSON.parse(readFileSync(path.join(raiz, 'src', 'lib', 'predios.json'), 'utf-8'));
const antigoParaPredio = {};
for (const p of predios) for (const a of p.antigos) antigoParaPredio[normalizar(a)] = `/predio/${p.slug}`;

const permanentes = {};
let ignorados = 0;
let genericos = 0;
for (const l of linhas) {
  const c = l.split(';');
  const antiga = new URL(c[iA]).pathname;
  let destino = c[iN].trim();
  const chave = normalizar(antiga);
  if (!destino || normalizar(destino) === chave) { ignorados++; continue; }
  if (destino === '/lancamentos') destino = '/imoveis';
  // Anúncio antigo com destino genérico na tabela: deixa o resolvedor decidir (ele acha o bairro pelo slug ou pelo ref).
  if (/^\/imovel\//.test(chave) && destino === '/imoveis' && !antigoParaPredio[chave]) { genericos++; continue; }
  if (antigoParaPredio[chave]) destino = antigoParaPredio[chave];
  else if (antigoParaPost[chave]) destino = antigoParaPost[chave];
  else if (/^\/blog\//.test(destino)) {
    const slug = destino.slice('/blog/'.length);
    destino = posts.has(slug) ? destino : '/blog';
  }
  permanentes[chave] = destino;
}
// Caminhos antigos declarados nos posts/prédios que não estão no CSV.
for (const [k, v] of Object.entries({ ...antigoParaPost, ...antigoParaPredio })) if (!permanentes[k] && k !== v) permanentes[k] = v;

// Link curto do Tecimob /imovel/a/{ref} (546 no Search Console): ref → slug antigo do MESMO anúncio, tirado só de fontes
// locais (catálogos da API do Tecimob, listas do Search Console, sitemap antigo). Guarda só o slug (tipo, negócio, bairro,
// cidade): nada de endereço. O resolvedor aplica a mesma regra do anúncio completo (bairro → tipo → lista).
const refParaSlug = {};
// Prioridade: slug que cita o bairro ("…-no-bairro-x-…") vence o genérico ("apartamento-a-venda-em-praia-grande-sp").
const temBairro = (s) => /-no-bairro-/.test(s ?? '');
const gravar = (ref, slug) => {
  if (!ref || !slug) return;
  if (!refParaSlug[ref] || (!temBairro(refParaSlug[ref]) && temBairro(slug))) refParaSlug[ref] = slug;
};
const anotar = (url) => {
  const m = /laupp\.com\.br\/imovel\/([a-z][a-z0-9-]*)\/(\d+)/.exec(url ?? '');
  if (m) gravar(m[2], m[1]);
};
const slugTxt = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Anúncio do catálogo do Tecimob sem bairro no link: monta o slug no padrão do Tecimob com o BAIRRO do cadastro (só o nome). */
const anotarCatalogo = (i) => {
  anotar(i?.site_link);
  const ref = /\/(\d+)$/.exec(i?.site_link ?? '')?.[1];
  const nb = i?.neighborhood?.name;
  if (!ref || !nb || temBairro(refParaSlug[ref])) return;
  const cidade = slugTxt(i?.neighborhood?.city?.name ?? 'praia grande');
  const tipo = slugTxt(i?.type?.title ?? 'imovel');
  const negocio = i?.transaction === 2 ? 'para-alugar' : 'a-venda';
  gravar(ref, `${tipo}-${negocio}-no-bairro-${slugTxt(nb)}-em-${cidade}-sp`);
};
const tecimob = path.join(raiz, '..', '..', 'tecimob-cadastro');
for (const arq of ['_catalogo_completo_tecimob_2026-07-24.json', '_catalogo_completo_tecimob_2026-07-12.json', '_catalogo_fresco_2026-07-18.json']) {
  try {
    for (const i of JSON.parse(readFileSync(path.join(tecimob, arq), 'utf-8'))) anotarCatalogo(i);
  } catch { /* fonte opcional */ }
}
const listas = [path.join(raiz, '..', 'docs', 'MAPA_301_TECIMOB.csv'), path.join(tecimob, 'sitemap_corrigido.xml')];
try {
  const dirGsc = path.join(raiz, '..', 'docs', 'gsc_export_2026-11-06');
  for (const a of readdirSync(dirGsc).filter((x) => x.endsWith('.csv') && !x.startsWith('auditoria_'))) listas.push(path.join(dirGsc, a));
} catch { /* sem export */ }
for (const arq of listas) {
  try {
    for (const m of readFileSync(arq, 'utf-8').matchAll(/https?:\/\/laupp\.com\.br\/imovel\/[a-z][a-z0-9-]*\/\d+/g)) anotar(m[0]);
  } catch { /* fonte opcional */ }
}
const slugsUnicos = [...new Set(Object.values(refParaSlug))].sort();
const indice = new Map(slugsUnicos.map((s, i) => [s, i]));
const curto = Object.fromEntries(Object.entries(refParaSlug).map(([r, s]) => [r, indice.get(s)]));
if (slugsUnicos.some((s) => /rua|avenida|\bav-|cep|\d{5}-?\d{3}/.test(s))) { console.error('ERRO: slug antigo com cara de endereço'); process.exit(1); }
console.log(`link curto /imovel/a/{ref}: ${Object.keys(curto).length} refs · ${slugsUnicos.length} slugs distintos`);

const saida = { gerado: new Date().toISOString().slice(0, 10), fonte: 'docs/MAPA_301_TECIMOB.csv + content/blog + lib/predios.json + catálogos Tecimob (só slug)', p: permanentes, t: {}, posts: [...posts].sort(), a: curto, slugs: slugsUnicos };
writeFileSync(path.join(raiz, 'src', 'lib', 'mapa_301.json'), JSON.stringify(saida));
const destinos = [...new Set(Object.values(permanentes))].sort();
const qtd = (re) => Object.values(permanentes).filter((d) => re.test(d)).length;
console.log(`301: ${Object.keys(permanentes).length} · para posts: ${qtd(/^\/blog\//)} · para /blog: ${qtd(/^\/blog$/)} · para prédios: ${qtd(/^\/predio\//)} · ignorados: ${ignorados} · anúncios genéricos deixados ao resolvedor: ${genericos} · linhas: ${linhas.length} · posts: ${posts.size}`);
const semPost = Object.values(antigoParaPost).filter((d) => !posts.has(d.slice(6)));
if (semPost.length) { console.error('ERRO: antigos apontando para post inexistente', semPost); process.exit(1); }
console.log(`destinos distintos: ${destinos.length}`);
