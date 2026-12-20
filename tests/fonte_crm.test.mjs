// FONTE_IMOVEIS=crm: adaptador do CRM Imob8 (sem rede: fetch falso). Roda: node --test tests/fonte_crm.test.mjs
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
async function carregar(arquivo, nome) {
  const destino = path.join(saida, `${nome}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}
const m = await carregar('src/lib/crm_imob8.ts', 'fonte_crm_adaptador');
const fixture = JSON.parse(readFileSync(path.join(raiz, 'tests', 'fixtures', 'crm_imob8_lista.json'), 'utf-8'));
const resp = (status, corpo) => ({ ok: status >= 200 && status < 300, status, json: async () => corpo });

function falso(rotas) {
  const chamadas = [];
  m._teste.fetch(async (url) => { chamadas.push(String(url)); return rotas(String(url)); });
  return chamadas;
}
const detalhe = { imovel: { code: 101, descricaoParagrafos: ['Ótimo apto. Ligue (13) 99999-1234.', 'Segundo parágrafo.'], fotosDetalhe: [{ url: 'https://imagedelivery.net/x/a1/public' }, { url: 'https://imagedelivery.net/x/a3/public' }],
  caracteristicas: ['Piscina', 'Piscina', 'Churrasqueira'], plantas: [], video: 'http://inseguro', iptuAnual: 1200, valorCondominio: 600, areaConstruida: 80, unidades: [], valorVenda: 440000 } };

test('lista: converte, tira vendido, carrega destaque e carac válida', async () => {
  m._teste.reiniciar();
  falso(() => resp(200, fixture));
  const p = await m.obterPortalCrm();
  assert.equal(p.imoveis.length, 2); // 103 está SOLD
  const a = p.imoveis.find((i) => i.codigo === 101);
  assert.equal(a.preco, 450000); assert.equal(a.quartos, 2); assert.equal(a.areaPrivativa, 70);
  assert.equal(a.sobConsulta, false); assert.equal(a.vistaMar, true); assert.equal(a.iptu, 100); assert.equal(a.condominio, 600);
  assert.deepEqual(a.carac, ['piscina']); assert.equal(a.corretor.nome, 'Maria Silva'); assert.equal(a.origemCrm, true);
  assert.match(a.slug, /guilhermina$/);
  const b = p.imoveis.find((i) => i.codigo === 102);
  assert.equal(b.sobConsulta, true); assert.equal(b.preco, null); assert.equal(b.foto, undefined);
  assert.deepEqual(p.destaquesIds, ['101']);
});

test('lista: busca todas as páginas; página falhando invalida tudo (nunca lista parcial)', async () => {
  m._teste.reiniciar();
  const mk = (n) => ({ code: n, name: `Imóvel ${n}`, categoria: 'CASA', status: 'AVAILABLE', paraVenda: true, valorVenda: 1000 });
  const chamadas = falso((url) => {
    const pg = Number(/page=(\d+)/.exec(url)[1]);
    return resp(200, { total: 3, page: pg, pageSize: 2, imoveis: pg === 1 ? [mk(1), mk(2)] : [mk(3)] });
  });
  const p = await m.obterPortalCrm();
  assert.equal(p.imoveis.length, 3); assert.equal(chamadas.length, 2);
  assert.match(chamadas[0], /pageSize=100/);

  m._teste.reiniciar();
  falso((url) => (url.includes('page=2') ? resp(500, {}) : resp(200, { total: 3, imoveis: [mk(1), mk(2)] })));
  assert.equal(await m.obterPortalCrm(), undefined);
});

test('lista: cache de 60 s, depois rebusca; falha usa a última cópia boa; nunca lança', async () => {
  m._teste.reiniciar();
  let t = 1_000_000; m._teste.relogio(() => t);
  const chamadas = falso(() => resp(200, fixture));
  await m.obterPortalCrm(); await m.obterPortalCrm();
  assert.equal(chamadas.length, 1);
  t += 61_000;
  m._teste.fetch(async () => { throw new Error('rede caiu'); });
  const p = await m.obterPortalCrm();
  assert.equal(p.origem, 'copia-boa'); assert.equal(p.imoveis.length, 2);
  m._teste.reiniciar();
  m._teste.fetch(async () => { throw new Error('rede caiu'); });
  assert.equal(await m.obterPortalCrm(), undefined);
  m._teste.fetch(async () => resp(200, { lixo: true }));
  assert.equal(await m.obterPortalCrm(), undefined);
});

test('detalhe: converte, limpa telefone, ignora vídeo http; 404 = nao_encontrado; erro = erro (com cópia boa serve)', async () => {
  m._teste.reiniciar();
  falso((u) => (u.endsWith('/imoveis') || u.includes('?page') ? resp(200, fixture) : resp(200, detalhe)));
  const p = await m.obterPortalCrm();
  const card = p.imoveis.find((i) => i.codigo === 101);
  const r = await m.obterDetalheCrm(card);
  assert.equal(r.ok, true);
  assert.equal(r.imovel.descricao.length, 2);
  assert.ok(!/99999/.test(r.imovel.descricao[0]));
  assert.deepEqual(r.imovel.caracteristicas, ['Piscina', 'Churrasqueira']);
  assert.equal(r.imovel.video, undefined); assert.equal(r.imovel.iptuMensal, 100); assert.equal(r.imovel.fotos.length, 2);
  assert.equal(r.imovel.preco, 440000);
  // rede cai: serve a cópia boa
  m._teste.relogio(() => Date.now() + 10 * 60_000);
  m._teste.fetch(async () => resp(503, {}));
  assert.equal((await m.obterDetalheCrm(card)).origem, 'copia-boa');
  // 404 do CRM
  m._teste.fetch(async () => resp(404, { error: 'nao_encontrado' }));
  assert.deepEqual(await m.obterDetalheCrm({ ...card, id: '999' }), { ok: false, motivo: 'nao_encontrado' });
  // erro sem cópia
  m._teste.fetch(async () => resp(503, {}));
  assert.deepEqual(await m.obterDetalheCrm({ ...card, id: '998' }), { ok: false, motivo: 'erro' });
  // id estranho nem sai para a rede
  assert.deepEqual(await m.obterDetalheCrm({ ...card, id: '../x' }), { ok: false, motivo: 'nao_encontrado' });
});

test('contrato: padrão continua o portal atual; ficha vira 404 só com crm', () => {
  const cfg = readFileSync(path.join(raiz, 'src/lib/config.ts'), 'utf-8');
  assert.match(cfg, /texto\('FONTE_IMOVEIS', 'imobdeal'\)\.toLowerCase\(\) === 'crm' \? 'crm' : 'imobdeal'/);
  const pg = readFileSync(path.join(raiz, 'src/pages/imovel/[slug].astro'), 'utf-8');
  assert.match(pg, /fonteImoveis === 'crm' \? 404 : 410/);
  const dados = readFileSync(path.join(raiz, 'src/lib/dados.ts'), 'utf-8');
  assert.match(dados, /fonteImoveis === 'crm'/);
});
