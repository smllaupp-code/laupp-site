// rev15 (03/12/2026): frescor do detalhe do imóvel no cliente do portal (api.ts).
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

const ID = 'C_kepar';
const D_VELHO = '2026-12-03T14:00:00.000Z';
const D_NOVO = '2026-12-03T18:24:18.258Z';
const det = (updatedAt, descricao) => ({ id: ID, updatedAt, description: descricao });

test('rev15: lista mais nova que o detalhe em memória → rebusca na API e devolve o dado novo (origem api)', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json(det(D_VELHO, 'antiga')), p.json(det(D_NOVO, 'nova')));
    const a = await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_VELHO });
    assert.equal(a.origem, 'api');
    p.avancar(5);
    const b = await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO });
    assert.equal(b.dados.description, 'nova');
    assert.equal(b.origem, 'api');
    assert.equal(p.chamadas.length, 2);
  } finally { p.fim(); }
});

test('rev15: detalhe atual (datas iguais) vem da memória, sem chamar a API de novo', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json(det(D_NOVO, 'nova')));
    await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO });
    p.avancar(30);
    const b = await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO });
    assert.equal(b.origem, 'memoria');
    assert.equal(p.chamadas.length, 1);
  } finally { p.fim(); }
});

test('rev15: rebusca forçada no máximo 1 vez por minuto por imóvel (não martela o ImobDeal)', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json(det(D_VELHO, 'a')), p.json(det(D_VELHO, 'a')), p.json(det(D_VELHO, 'a')));
    await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO }); // 1ª: busca normal
    p.avancar(5);
    await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO }); // velho → rebusca forçada
    assert.equal(p.chamadas.length, 2);
    p.avancar(10);
    const c = await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO }); // dentro de 60 s: não força
    assert.equal(p.chamadas.length, 2);
    assert.equal(c.origem, 'memoria');
    p.avancar(61);
    await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO }); // passou 1 min: pode forçar de novo
    assert.equal(p.chamadas.length, 3);
  } finally { p.fim(); }
});

test('rev15: API falha e a cópia boa está VELHA em relação à lista → não serve cópia velha (erro)', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json(det(D_VELHO, 'antiga')), new Error('timeout'));
    await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_VELHO });
    p.avancar(5);
    await assert.rejects(p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO }));
  } finally { p.fim(); }
});

test('rev15: API falha e a cópia boa está ATUAL (mesma versão da lista) → serve, origem copia-boa, mesmo vencida', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json(det(D_NOVO, 'nova')), new Error('timeout'));
    await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO });
    p.avancar(300); // vence o TTL de 240 s
    const b = await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO });
    assert.equal(b.ok, true);
    assert.equal(b.origem, 'copia-boa');
    assert.equal(b.dados.description, 'nova');
  } finally { p.fim(); }
});

test('rev15: chamada SEM opções (lista, lançamentos) mantém o comportamento antigo: serve qualquer cópia boa', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(p.json(det(D_VELHO, 'antiga')), new Error('timeout'));
    await p.api.lerDetalheBruto(ID);
    p.avancar(300);
    const b = await p.api.lerDetalheBruto(ID);
    assert.equal(b.origem, 'copia-boa');
  } finally { p.fim(); }
});

test('rev15: detalhe 404/403 continua indisponível (sem cópia, sem rebusca)', async () => {
  const p = await apiComFetch('producao');
  try {
    p.respostas.push(new Response('x', { status: 404 }));
    const b = await p.api.lerDetalheBruto(ID, { atualizadoNaLista: D_NOVO });
    assert.equal(b.ok, false);
    assert.equal(b.status, 404);
  } finally { p.fim(); }
});
