// Sitemaps, llms e feed passam pelo cache de borda com reserva (sessão Laupp_Core · 20/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarManipulador, ROTAS_SWR } from '../scripts/borda_cache.js';

function cacheFalso() {
  const m = new Map();
  return { match: async (r) => { const x = m.get(r.url); return x ? x.clone() : undefined; }, put: async (r, resp) => { m.set(r.url, new Response(await resp.arrayBuffer(), { status: resp.status, headers: resp.headers })); } };
}

test('ROTAS_SWR cobre sitemaps, llms e feed', () => {
  for (const p of ['/sitemap-imoveis.xml', '/sitemap.xml', '/llms.txt', '/llms-full.txt', '/feed.xml']) assert.ok(ROTAS_SWR.test(p), p);
  assert.ok(!ROTAS_SWR.test('/robots.txt'));
});

test('sitemap: 1º pedido gera e guarda; 2º vem do cache; origem em 500 devolve a reserva', async () => {
  let n = 0; let quebrar = false;
  const servidor = { fetch: async () => { n++; return quebrar ? new Response('erro', { status: 500 }) : new Response('<urlset>ok</urlset>', { status: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8' } }); } };
  let t = 1_000_000;
  const f = criarManipulador(servidor, { cache: () => cacheFalso(), agora: () => t });
  // cache único por teste
  const cache = cacheFalso();
  const g = criarManipulador(servidor, { cache: () => cache, agora: () => t });
  const url = 'https://laupp.com.br/sitemap-imoveis.xml';
  const ctx = { waitUntil: (p) => p };
  const a = await g(new Request(url), {}, ctx); assert.equal(await a.text(), '<urlset>ok</urlset>');
  await new Promise((r) => setTimeout(r, 5));
  const b = await g(new Request(url), {}, ctx); assert.equal(b.headers.get('X-Laupp-Cache'), 'HIT'); assert.equal(n, 1);
  t += 3 * 60 * 1000; quebrar = true; // fresca expirou, passou do SWR, origem falha
  await cache.match(new Request(url)); // sanidade
  const c = await g(new Request(url), {}, ctx);
  assert.equal(c.status, 200);
  assert.match(await c.text(), /urlset/);
  void f;
});
