// REV18 (03/12/2026): no miss da cópia fresca (60 s) as rotas pesadas entregam a cópia anterior (até 120 s) NA HORA e renovam em segundo plano,
// para o render completo não cair no caminho do visitante (erro 1102 por limite de CPU). Cache API falsa, relógio injetado, sem rede.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const borda = await import(pathToFileURL(path.join(raiz, 'scripts', 'borda_cache.js')).href);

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
const html = (corpo, status = 200) => new Response(corpo, { status, headers: { 'Content-Type': 'text/html' } });
const pedido = (caminho) => new Request(`https://laupp.com.br${caminho}`);
const ctxFalso = () => { const fila = []; return { fila, waitUntil: (p) => fila.push(p) }; };

function montar(respostas) {
  let t = 1_000_000;
  const relogio = () => t;
  const cache = cacheFalso(relogio);
  const chamadas = [];
  const servidor = { async fetch(req) { chamadas.push(req.url); const r = respostas.shift(); if (r instanceof Error) throw r; return r; } };
  const fetch = borda.criarManipulador(servidor, { cache: () => cache, agora: relogio });
  return { fetch, chamadas, avancar: (s) => { t += s * 1000; } };
}

async function primeira(w, caminho) {
  const ctx = ctxFalso();
  await w.fetch(pedido(caminho), {}, ctx);
  await Promise.all(ctx.fila);
}

test('REV18: home com a fresca expirada e cópia de 90 s → entrega a anterior na hora (STALE-SWR) enquanto o render ainda está pendente, e renova depois', async () => {
  let liberar;
  const lenta = new Promise((ok) => { liberar = () => ok(html('<h1>v2</h1>')); }); // o render novo só termina quando o teste libera
  const w = montar([html('<h1>v1</h1>'), lenta]);
  await primeira(w, '/');
  w.avancar(90);
  const ctx = ctxFalso();
  const r = await w.fetch(pedido('/'), {}, ctx); // se esperasse o render, este await nunca voltaria
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('X-Laupp-Cache'), 'STALE-SWR');
  assert.equal(await r.text(), '<h1>v1</h1>');
  liberar();
  await Promise.all(ctx.fila);
  assert.equal(w.chamadas.length, 2, 'renovou em segundo plano');
  const r2 = await w.fetch(pedido('/'), {}, ctxFalso());
  assert.equal(r2.headers.get('X-Laupp-Cache'), 'HIT');
  assert.equal(await r2.text(), '<h1>v2</h1>');
});

test('REV18: renovação que estoura (1102 simulado) não derruba o visitante; ele recebe a cópia anterior', async () => {
  const w = montar([html('<h1>v1</h1>'), new Error('1102')]);
  await primeira(w, '/contato');
  w.avancar(100);
  const ctx = ctxFalso();
  const r = await w.fetch(pedido('/contato'), {}, ctx);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('X-Laupp-Cache'), 'STALE-SWR');
  await assert.doesNotReject(() => Promise.all(ctx.fila));
});

test('REV18: cópia com mais de 120 s volta ao comportamento antigo (renderiza no caminho e entrega a página nova)', async () => {
  const w = montar([html('<h1>v1</h1>'), html('<h1>v2</h1>')]);
  await primeira(w, '/');
  w.avancar(400);
  const r = await w.fetch(pedido('/'), {}, ctxFalso());
  assert.notEqual(r.headers.get('X-Laupp-Cache'), 'STALE-SWR');
  assert.equal(await r.text(), '<h1>v2</h1>');
});

test('REV18: ficha do imóvel NUNCA usa o SWR (frescura do REV15): renderiza no caminho mesmo com cópia de 90 s', async () => {
  const w = montar([html('<h1>a</h1>'), html('<h1>b</h1>')]);
  await primeira(w, '/imovel/2207-x');
  w.avancar(90);
  const r = await w.fetch(pedido('/imovel/2207-x'), {}, ctxFalso());
  assert.notEqual(r.headers.get('X-Laupp-Cache'), 'STALE-SWR');
  assert.equal(await r.text(), '<h1>b</h1>');
});

test('REV18: sem ctx.waitUntil não há SWR (nada de trabalho solto) e dentro de 60 s continua HIT', async () => {
  const w = montar([html('<h1>v1</h1>'), html('<h1>v2</h1>')]);
  await primeira(w, '/blog');
  w.avancar(30);
  assert.equal((await w.fetch(pedido('/blog'), {}, ctxFalso())).headers.get('X-Laupp-Cache'), 'HIT');
  w.avancar(60);
  const r = await w.fetch(pedido('/blog'), {}, undefined);
  assert.notEqual(r.headers.get('X-Laupp-Cache'), 'STALE-SWR');
});
