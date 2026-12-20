// B2 (20/12/2026): snapshot em R2. Lógica pura, sem rede. Rodar: node --test tests/snapshot.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chaveSnapshot, responderSnapshot, acharBinding, pedidoElegivel, CACHE_CONTROL_SNAPSHOT } from '../src/lib/snapshot.ts';

const u = (c: string) => new URL(`https://laupp.com.br${c}`);
const corpo = (t: string) => new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(t)); c.close(); } });
const bucketCom = (obj: unknown) => ({ get: async () => obj as never });

test('chave: ?r= aleatório é ignorado', () => {
  assert.equal(chaveSnapshot(u('/?r=0.123')), 'v1/index.html');
  assert.equal(chaveSnapshot(u('/imoveis?r=9&utm_source=x')), 'v1/imoveis.html');
});
test('chave: ?pagina=2 é mantido; ?pagina=abc e ?pagina=1 caem na página 1', () => {
  assert.equal(chaveSnapshot(u('/imoveis?pagina=2&r=1')), 'v1/imoveis/pagina-2.html');
  assert.equal(chaveSnapshot(u('/imoveis?pagina=abc')), 'v1/imoveis.html');
  assert.equal(chaveSnapshot(u('/imoveis?pagina=1')), 'v1/imoveis.html');
});
test('chave: bairro, comparar, favoritos, blog, barra final', () => {
  assert.equal(chaveSnapshot(u('/bairro/boqueirao')), 'v1/bairro/boqueirao.html');
  assert.equal(chaveSnapshot(u('/bairro/canto-do-forte?pagina=3')), 'v1/bairro/canto-do-forte/pagina-3.html');
  assert.equal(chaveSnapshot(u('/comparar')), 'v1/comparar.html');
  assert.equal(chaveSnapshot(u('/favoritos/')), 'v1/favoritos.html');
  assert.equal(chaveSnapshot(u('/blog')), 'v1/blog.html');
});
test('rota não elegível = null (rota fora da lista, slug inválido, parâmetro que muda o conteúdo)', () => {
  for (const c of ['/imovel/123-casa', '/api/x', '/lancamentos', '/bairro/../x', '/bairro/A_B', '/bairro/a/b', '/imoveis?tipo=casa', '/imoveis?bairro=x', '/comparar?c=1,2', '/favoritos?c=9', '/blog?q=a'])
    assert.equal(chaveSnapshot(u(c)), null, c);
});
test('binding ausente = null', async () => {
  assert.equal(await responderSnapshot(undefined, u('/')), null);
  assert.equal(await responderSnapshot(null, u('/')), null);
  assert.equal(await responderSnapshot({} as never, u('/')), null);
});
test('objeto ausente ou rota não elegível = null', async () => {
  assert.equal(await responderSnapshot(bucketCom(null), u('/')), null);
  assert.equal(await responderSnapshot(bucketCom({ body: corpo('x'), httpEtag: '"a"' }), u('/lancamentos')), null);
});
test('200: cabeçalhos, ETag e corpo em stream', async () => {
  const r = await responderSnapshot(bucketCom({ body: corpo('<h1>oi</h1>'), httpEtag: '"abc"' }), u('/imoveis?r=5'));
  assert.ok(r);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.equal(r.headers.get('Cache-Control'), CACHE_CONTROL_SNAPSHOT);
  assert.equal(CACHE_CONTROL_SNAPSHOT, 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  assert.equal(r.headers.get('X-Laupp-Snapshot'), 'HIT');
  assert.equal(r.headers.get('ETag'), '"abc"');
  assert.equal(await r.text(), '<h1>oi</h1>');
});
test('304 quando If-None-Match bate (inclui W/ e lista)', async () => {
  for (const inm of ['"abc"', 'W/"abc"', '"x", "abc"', '*']) {
    const r = await responderSnapshot(bucketCom({ body: corpo('x'), httpEtag: '"abc"' }), u('/'), inm);
    assert.equal(r?.status, 304, inm);
    assert.equal(r?.headers.get('X-Laupp-Snapshot'), 'HIT');
  }
  const r = await responderSnapshot(bucketCom({ body: corpo('x'), httpEtag: '"abc"' }), u('/'), '"outro"');
  assert.equal(r?.status, 200);
});
test('erro do R2 (rejeição ou exceção síncrona) = null, sem lançar', async () => {
  assert.equal(await responderSnapshot({ get: async () => { throw new Error('r2 caiu'); } }, u('/')), null);
  assert.equal(await responderSnapshot({ get: () => { throw new Error('sync'); } }, u('/')), null);
});
test('acharBinding ignora candidato que lança ou não é R2', () => {
  const b = { get: async () => null };
  assert.equal(acharBinding(() => { throw new Error('getter'); }, undefined, 5, b), b);
  assert.equal(acharBinding(undefined), undefined);
});
test('pedidoElegivel: só GET, host oficial/pages.dev, sem cookie de sessão', () => {
  assert.equal(pedidoElegivel('GET', 'laupp.com.br', 'laupp.com.br', null), true);
  assert.equal(pedidoElegivel('GET', 'laupp-site-preview.pages.dev', 'laupp.com.br', 'cc_cookie=1'), true);
  assert.equal(pedidoElegivel('POST', 'laupp.com.br', 'laupp.com.br', null), false);
  assert.equal(pedidoElegivel('HEAD', 'laupp.com.br', 'laupp.com.br', null), false);
  assert.equal(pedidoElegivel('GET', 'localhost', 'laupp.com.br', null), false);
  assert.equal(pedidoElegivel('GET', 'laupp.com.br', 'laupp.com.br', 'a=1; laupp_sessao=zzz'), false);
});

test('snapshot com mais de 30 min é ignorado (renderiza ao vivo); recente e sem data seguem valendo', async () => {
  const mk = (uploaded?: Date) => ({ get: async () => ({ body: new Blob(['<h1>x</h1>']).stream(), httpEtag: '"a"', uploaded }) });
  const agora = Date.parse('2026-12-20T12:00:00Z');
  const u = new URL('https://laupp.com.br/imoveis');
  assert.equal(await responderSnapshot(mk(new Date(agora - 31 * 60 * 1000)) as never, u, null, agora), null);
  assert.equal((await responderSnapshot(mk(new Date(agora - 20 * 60 * 1000)) as never, u, null, agora))?.status, 200);
  assert.equal((await responderSnapshot(mk(undefined) as never, u, null, agora))?.status, 200);
});
