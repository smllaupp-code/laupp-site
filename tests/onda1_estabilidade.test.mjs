// Onda 1 (27/11/2026): A2 (503 real no estado degradado), A3 (TTL único, stale-if-error, 1 tentativa, disjuntor),
// A4 (/lancamentos/<slug>: 404 só se não existe; falha do CRM = 503; sitemap só com o que pode ser servido) e 2.3 (contrato do TTL).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });
const cf = { name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } };
async function carregar(arquivo) {
  const destino = path.join(saida, `onda1_${path.basename(arquivo).replace(/\.(ts|js)$/, '')}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}
const leitura = (rel) => readFileSync(path.join(raiz, rel), 'utf-8');

const borda = await import(pathToFileURL(path.join(raiz, 'scripts', 'borda_cache.js')).href);

// ---------------------------------------------------------------- Cache API falsa (respeita max-age com relógio injetado)
function cacheFalso(relogio) {
  const m = new Map();
  return {
    m,
    async match(req) {
      const e = m.get(req.url);
      if (!e || relogio() >= e.expira) return undefined;
      return new Response(e.texto, { status: e.status, headers: e.headers });
    },
    async put(req, resp) {
      const maxAge = Number(/max-age=(\d+)/.exec(resp.headers.get('Cache-Control') ?? '')?.[1] ?? 0);
      m.set(req.url, { texto: await resp.text(), status: resp.status, headers: new Headers(resp.headers), expira: relogio() + maxAge * 1000 });
    },
  };
}
const html = (corpo, status = 200, extra = {}) => new Response(corpo, { status, headers: { 'Content-Type': 'text/html', ...extra } });
const pedido = (caminho, init = {}) => new Request(`https://laupp.com.br${caminho}`, init);
const ctxFalso = () => { const fila = []; return { fila, waitUntil: (p) => fila.push(p) }; };

function montar(respostas) {
  let t = 1_000_000;
  const relogio = () => t;
  const cache = cacheFalso(relogio);
  const chamadas = [];
  const servidor = { async fetch(req) { chamadas.push(req.url); const r = respostas.shift(); if (r instanceof Error) throw r; return r; } };
  const fetch = borda.criarManipulador(servidor, { cache: () => cache, agora: relogio });
  return { fetch, cache, chamadas, avancar: (s) => { t += s * 1000; } };
}

// ---------------------------------------------------------------- A3.2: stale-if-error no Worker
test('A3: 200 bom vai ao cache (60 s) e à reserva (24 h); dentro de 60 s é HIT sem gerar de novo', async () => {
  const w = montar([html('<h1>ok</h1>')]);
  const ctx = ctxFalso();
  const r1 = await w.fetch(pedido('/imoveis'), {}, ctx);
  await Promise.all(ctx.fila);
  assert.equal(r1.status, 200);
  assert.equal(w.cache.m.size, 2, 'cópia fresca + reserva');
  w.avancar(30);
  const r2 = await w.fetch(pedido('/imoveis'), {}, ctxFalso());
  assert.equal(r2.headers.get('X-Laupp-Cache'), 'HIT');
  assert.equal(w.chamadas.length, 1);
});

test('A3: página falha (5xx ou exceção) depois de 60 s → serve a reserva com X-Laupp-Cache: STALE (não 503)', async () => {
  const w = montar([html('<h1>boa</h1>'), html('erro', 503), new Error('1102')]);
  const ctx = ctxFalso();
  await w.fetch(pedido('/'), {}, ctx);
  await Promise.all(ctx.fila);
  w.avancar(3600); // cópia fresca expirou; reserva (24 h) não
  const r = await w.fetch(pedido('/'), {}, ctxFalso());
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('X-Laupp-Cache'), 'STALE');
  assert.equal(await r.text(), '<h1>boa</h1>');
  const r2 = await w.fetch(pedido('/'), {}, ctxFalso());
  assert.equal(r2.headers.get('X-Laupp-Cache'), 'STALE', 'exceção do servidor também cai na reserva');
});

test('A2/A3: sem reserva, falha vira 503 real com Retry-After, X-Robots-Tag noindex e no-store', async () => {
  const w = montar([html('<h1>Erro</h1>', 503), new Error('estourou')]);
  const r = await w.fetch(pedido('/imovel/1349-x'), {}, ctxFalso());
  assert.equal(r.status, 503);
  assert.equal(r.headers.get('Retry-After'), String(borda.RETRY_AFTER_S));
  assert.match(r.headers.get('X-Robots-Tag'), /noindex/);
  assert.equal(r.headers.get('Cache-Control'), 'no-store');
  const r2 = await w.fetch(pedido('/imovel/1349-x'), {}, ctxFalso());
  assert.equal(r2.status, 503);
  const corpo = await r2.text();
  assert.equal((corpo.match(/<h1/g) ?? []).length, 1, 'um único H1');
  assert.match(corpo, /<meta name="robots" content="noindex/);
  assert.ok(!corpo.includes('application/ld+json'), 'sem JSON-LD');
  assert.match(corpo, /lang="pt-BR"/);
});

test('A3: nunca cacheia POST, /api, /area-do-cliente, sessão, formulário enviado nem resposta com Set-Cookie', async () => {
  for (const [caminho, init] of [['/imoveis', { method: 'POST' }], ['/api/lead', {}], ['/area-do-cliente', {}], ['/imoveis', { headers: { Cookie: 'laupp_sessao=1' } }], ['/contato?enviado=1', {}]]) {
    const w = montar([html('x')]);
    await w.fetch(pedido(caminho, init), {}, ctxFalso());
    assert.equal(w.cache.m.size, 0, caminho);
  }
  const w = montar([html('x', 200, { 'Set-Cookie': 'a=1' })]);
  await w.fetch(pedido('/imoveis'), {}, ctxFalso());
  assert.equal(w.cache.m.size, 0, 'Set-Cookie');
  const w2 = montar([html('erro', 503)]);
  await w2.fetch(pedido('/imoveis'), {}, ctxFalso());
  assert.equal(w2.cache.m.size, 0, '503 nunca é guardado');
});

test('A2: aplicarCabecalhosDegradado só mexe em 5xx; Retry-After só no 503; mantém noindex, nofollow de host não oficial', () => {
  assert.equal(borda.aplicarCabecalhosDegradado(new Headers(), 200).has('Retry-After'), false);
  const h = borda.aplicarCabecalhosDegradado(new Headers({ 'X-Robots-Tag': 'noindex, nofollow' }), 503);
  assert.equal(h.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(h.get('Retry-After'), String(borda.RETRY_AFTER_S));
  const h500 = borda.aplicarCabecalhosDegradado(new Headers(), 500);
  assert.equal(h500.has('Retry-After'), false);
  assert.equal(h500.get('Cache-Control'), 'no-store');
});

// ---------------------------------------------------------------- A3.1 + 2.3: fonte única do TTL
test('2.3 contrato: TTL do HTML = 60 s numa fonte só (scripts/borda_cache.js); ninguém escreve o número de novo', async () => {
  assert.equal(borda.TTL_HTML_S, 60);
  const arquivos = { 'src/middleware.ts': '../scripts/borda_cache.js', 'scripts/pages_worker_index.js': './borda_cache.js', 'src/lib/imobdeal/api.ts': '../../../scripts/borda_cache.js' };
  for (const [rel, imp] of Object.entries(arquivos)) {
    const t = leitura(rel);
    assert.ok(!/(CACHE_HTML_S|TTL_HTML_S|RENOVAR_APOS_S)\s*=\s*\d/.test(t), `${rel}: número do TTL escrito à mão`);
    assert.ok(t.includes(`from '${imp}'`), `${rel}: não importa ${imp}`);
  }
  assert.ok(/borda_cache\.js/.test(leitura('scripts/publicar_teste.mjs')), 'o deploy copia borda_cache.js para _worker.js/');
  const api = await carregar('src/lib/imobdeal/api.ts');
  assert.equal(api.TTL_HTML_S, borda.TTL_HTML_S);
  assert.ok(api.TTL_LISTA_S + borda.TTL_HTML_S <= 120, 'lista ≤ 120 s no total');
  assert.ok(api.TTL_DETALHE_S + borda.TTL_HTML_S <= 300, 'detalhe ≤ 300 s no total');
});

// ---------------------------------------------------------------- A3.3 + A3.4: uma tentativa e disjuntor
test('A3.4: disjuntor abre com 2 falhas seguidas, fica aberto N minutos (relógio injetado) e fecha com sucesso', async () => {
  const { criarDisjuntor, FALHAS_PARA_ABRIR, DISJUNTOR_ABERTO_MS } = await carregar('src/lib/imobdeal/disjuntor.ts');
  assert.equal(FALHAS_PARA_ABRIR, 2);
  assert.equal(DISJUNTOR_ABERTO_MS, 2 * 60 * 1000);
  let t = 0;
  const d = criarDisjuntor({ agora: () => t });
  assert.equal(d.podeChamar(), true);
  d.falha();
  assert.equal(d.podeChamar(), true, '1 falha não abre');
  d.sucesso();
  d.falha();
  assert.equal(d.podeChamar(), true, 'sucesso zera a contagem');
  d.falha();
  assert.equal(d.podeChamar(), false, '2 falhas seguidas abrem');
  t += DISJUNTOR_ABERTO_MS - 1;
  assert.equal(d.podeChamar(), false);
  t += 1;
  assert.equal(d.podeChamar(), true, 'meia-abertura: deixa 1 chamada passar');
  d.falha();
  assert.equal(d.podeChamar(), false, 'falhou na meia-abertura: abre de novo');
  t += DISJUNTOR_ABERTO_MS;
  d.sucesso();
  assert.equal(d.podeChamar(), true);
  d.falha();
  assert.equal(d.podeChamar(), true, 'fechou: precisa de 2 falhas de novo');
});

async function apiComFetch(ambiente) {
  const api = await carregar('src/lib/imobdeal/api.ts');
  globalThis.__LAUPP_ENV = { AMBIENTE: ambiente };
  let t = 10_000_000;
  api._teste.reiniciar();
  api._teste.relogio(() => t);
  const respostas = [];
  const chamadas = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => { chamadas.push(String(url)); const r = respostas.shift(); if (!r || r instanceof Error) throw r ?? new Error('sem resposta'); return r; };
  const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
  return { api, respostas, chamadas, json, avancar: (s) => { t += s * 1000; }, fim: () => { globalThis.fetch = original; delete globalThis.__LAUPP_ENV; } };
}

test('A3.3: em produção, UMA chamada ao portal por falha (sem 2ª tentativa); em teste/prévia continua com 2', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(new Response('x', { status: 500 }));
    await assert.rejects(p.api.lerPortalBruto());
    assert.equal(p.chamadas.length, 1);
  } finally { p.fim(); }
  const q = await apiComFetch('teste');
  try {
    q.respostas.push(new Response('x', { status: 500 }), new Response('x', { status: 500 }));
    await assert.rejects(q.api.lerPortalBruto());
    assert.equal(q.chamadas.length, 2);
  } finally { q.fim(); }
});

test('A3.4: portal falha 2x → disjuntor aberto: não chama o portal por 2 min e serve a última cópia boa; fecha com sucesso', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json({ buildings: [1] }));
    assert.deepEqual((await p.api.lerPortalBruto()).dados, { buildings: [1] });
    p.avancar(61); // dado da lista venceu (60 s)
    p.respostas.push(new Error('timeout'), new Error('timeout'));
    assert.deepEqual((await p.api.lerPortalBruto()).dados, { buildings: [1] }, '1ª falha: cópia boa');
    assert.deepEqual((await p.api.lerPortalBruto()).dados, { buildings: [1] }, '2ª falha: cópia boa, disjuntor abre');
    assert.equal(p.chamadas.length, 3);
    assert.deepEqual((await p.api.lerPortalBruto()).dados, { buildings: [1] });
    assert.equal(p.chamadas.length, 3, 'aberto: nenhuma chamada ao portal');
    p.avancar(121);
    p.respostas.push(p.json({ buildings: [2] }));
    assert.deepEqual((await p.api.lerPortalBruto()).dados, { buildings: [2] }, 'depois de 2 min: tenta e fecha');
    assert.equal(p.chamadas.length, 4);
  } finally { p.fim(); }
});

test('A3.4: disjuntor aberto e SEM cópia boa → erro (a página vira 503), sem chamar o portal', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(new Error('x'), new Error('x'));
    await assert.rejects(p.api.lerPortalBruto());
    await assert.rejects(p.api.lerPortalBruto());
    await assert.rejects(p.api.lerPortalBruto());
    assert.equal(p.chamadas.length, 2);
  } finally { p.fim(); }
});

// ---------------------------------------------------------------- A2: cabeça da página degradada
test('A2: estado degradado = noindex, nofollow e nenhum JSON-LD de página comercial', async () => {
  const { cabecaPagina } = await carregar('src/lib/degradado.ts');
  const esq = [{ '@type': 'RealEstateAgent' }];
  assert.deepEqual(cabecaPagina({ indexavel: true, noindex: false, degradado: true, esquemas: esq }), { robots: 'noindex, nofollow', esquemas: [] });
  assert.deepEqual(cabecaPagina({ indexavel: true, noindex: false, degradado: false, esquemas: esq }), { robots: 'index, follow, max-image-preview:large', esquemas: esq });
  assert.equal(cabecaPagina({ indexavel: true, noindex: true, degradado: false, esquemas: [] }).robots, 'noindex, follow');
  assert.equal(cabecaPagina({ indexavel: false, noindex: false, degradado: false, esquemas: [] }).robots, 'noindex, nofollow');
});

test('A2: toda página que cai em <ErroAmigavel /> usa marcarDegradado; Base usa cabecaPagina; middleware aplica os cabeçalhos', () => {
  const paginas = ['src/pages/index.astro', 'src/pages/imoveis.astro', 'src/pages/imoveis/[filtro].astro', 'src/pages/bairro/[slug]/index.astro', 'src/pages/bairro/[slug]/[filtro].astro', 'src/pages/comparar.astro', 'src/pages/favoritos.astro', 'src/pages/imovel/[slug].astro', 'src/pages/portfolio/[id].astro', 'src/pages/lancamentos/[slug].astro'];
  for (const rel of paginas) {
    const t = leitura(rel);
    assert.ok(/marcarDegradado\(Astro\)/.test(t), `${rel}: sem marcarDegradado`);
    assert.ok(!/Astro\.response\.status\s*=\s*503/.test(t), `${rel}: 503 sem marcar degradado`);
  }
  const base = leitura('src/layouts/Base.astro');
  assert.ok(/cabecaPagina\(/.test(base) && /Astro\.locals\.degradado/.test(base));
  assert.ok(/aplicarCabecalhosDegradado\(/.test(leitura('src/middleware.ts')));
});

test('A2: um único H1 no estado degradado (ErroAmigavel usa H2; só a ficha do imóvel, que não tem outro H1, pede H1)', () => {
  const erro = leitura('src/components/ErroAmigavel.astro');
  assert.ok(/h1\s*\?\s*'h1'\s*:\s*'h2'/.test(erro), 'ErroAmigavel: H2 por padrão');
  assert.ok(!/<h1[\s>]/.test(erro));
  assert.ok(/<ErroAmigavel h1 \/>/.test(leitura('src/pages/imovel/[slug].astro')));
  for (const rel of ['src/pages/index.astro', 'src/components/PaginaLista.astro', 'src/pages/comparar.astro', 'src/pages/favoritos.astro', 'src/pages/portfolio/[id].astro']) assert.ok(/<ErroAmigavel \/>/.test(leitura(rel)), rel);
});

// ---------------------------------------------------------------- A4: /lancamentos/<slug>
const grupos = await carregar('src/lib/lanc_grupos.ts');
const card = (o) => ({ id: String(o.codigo), codigo: o.codigo, titulo: 't', categoria: 'apartment', categoriaRotulo: 'Apartamento', venda: true, aluguel: false, naPlanta: true, fotos: [], ...o });
const grupoCrm = grupos.filtrarGrupos([grupos.montarGrupo('maya', [card({ codigo: 1, preco: 1000, quartos: 2, areaPrivativa: 60 })], { empreendimentoNome: 'Maya', riLancamento: '1.234' })], []);
const fixos = [{ slug: 'grena', nome: 'Grena', atualizado: '01/11/2026', img: { hero: { src: '/g.webp' }, renders: [] } }];

test('A4: slug inexistente = 404; existente no CRM = ficha; fixo = ficha fixa; CRM falhou e slug fora do arquivo = 503 (nunca 404)', () => {
  assert.equal(grupos.decidirFichaLanc('nao-existe', { grupos: grupoCrm, falhou: false }, fixos).tipo, 'nao_existe');
  const crm = grupos.decidirFichaLanc('maya', { grupos: grupoCrm, falhou: false }, fixos);
  assert.equal(crm.tipo, 'crm');
  assert.equal(crm.grupo.slug, 'maya');
  assert.equal(grupos.decidirFichaLanc('maya', { grupos: [], falhou: true }, fixos).tipo, 'indisponivel');
  assert.equal(grupos.decidirFichaLanc('grena', { grupos: [], falhou: true }, fixos).tipo, 'fixo', 'fixo é dado local: serve mesmo com o CRM fora');
  assert.equal(grupos.decidirFichaLanc(undefined, { grupos: grupoCrm, falhou: false }, fixos).tipo, 'nao_existe');
});

test('A4: a rota usa decidirFichaLanc (404 só em nao_existe; indisponivel = marcarDegradado) e o CRM informa a falha', () => {
  const rota = leitura('src/pages/lancamentos/[slug].astro');
  assert.ok(/decidirFichaLanc\(/.test(rota) && /carregarGruposCrmEstado\(LANCS\)/.test(rota));
  assert.ok(/'nao_existe'[\s\S]{0,80}rewrite\('\/404'\)/.test(rota));
  const crm = leitura('src/lib/lanc_crm.ts');
  assert.ok(/falhou:\s*true/.test(crm), 'falha do CRM não vira lista vazia muda');
});

test('A4: sitemap de lançamentos só tem slug que a página consegue servir', async () => {
  const smap = await carregar('src/lib/lanc_sitemap.ts');
  const semDados = { ...grupoCrm[0], slug: 'vazio', slugPublico: '', nome: '' };
  const fixosTeste = [...fixos, { slug: 'sem-foto', nome: 'Sem Foto', atualizado: '01/11/2026', img: { renders: [] } }];
  const xml = smap.sitemapLancamentos([...grupoCrm, semDados], fixosTeste);
  const slugs = [...xml.matchAll(/<loc>[^<]*\/lancamentos\/([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(slugs.sort(), ['grena', 'maya']);
  for (const s of slugs) assert.ok(['crm', 'fixo'].includes(grupos.decidirFichaLanc(s, { grupos: grupoCrm, falhou: false }, fixosTeste).tipo), s);
});

// Revisão independente do Release 1 (27/11/2026): o parâmetro interno da reserva não pode ser usado de fora para desarmar a reserva de 24 h.
test('borda: pedido com ?__laupp_reserva=1 nunca é cacheável (não desarma a reserva de 24 h)', () => {
  const req = (u) => new Request(u, { method: 'GET' });
  const a = 'https://laupp.com.br/imoveis?__laupp_reserva=1';
  const b = 'https://laupp.com.br/?bairro=guilhermina&__laupp_reserva=0';
  assert.equal(borda.ehCacheavel(req(a), new URL(a)), false);
  assert.equal(borda.ehCacheavel(req(b), new URL(b)), false);
  const normal = 'https://laupp.com.br/imoveis?bairro=guilhermina';
  assert.equal(borda.ehCacheavel(req(normal), new URL(normal)), true);
});
