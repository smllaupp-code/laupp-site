// Testes do filtro dos imóveis MI (Market Imóvel) em sanitizarPortal (node --test tests/mi_curadoria.test.mjs).
// Empacota sanitizar.ts com o esbuild; a lista de aprovados é trocada por um plugin para provar o "volta".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });

async function carregar(nome, aprovados) {
  const plugin = { name: 'aprovados', setup(b) {
    b.onResolve({ filter: /mi_aprovados\.json$/ }, () => ({ path: 'aprovados', namespace: 'mi' }));
    b.onLoad({ filter: /.*/, namespace: 'mi' }, () => ({ contents: JSON.stringify(aprovados), loader: 'json' }));
  } };
  const arq = path.join(saida, `mi_${nome}.mjs`);
  await build({ entryPoints: [path.join(raiz, 'src/lib/imobdeal/sanitizar.ts')], bundle: true, format: 'esm', platform: 'node', outfile: arq, plugins: [plugin], logLevel: 'silent' });
  return import(pathToFileURL(arq).href + '?v=' + Date.now());
}

const predio = (code, ext, id) => ({ id, code, externalCode: ext, status: 'AVAILABLE', category: 'APARTMENT', neighborhood: 'Guilhermina', city: 'Praia Grande', state: 'SP', forSale: true, value: 500000, bedrooms: 2, propertyName: 'Apartamento' });
const portal = { buildings: [predio(1632, 'MI893', 'a1'), predio(1728, 'MI562', 'a2'), predio(1065, 'EMI30-35ebeb58', 'a3'), predio(1700, 'LANC-xixova-1', 'a4'), predio(1701, undefined, 'a5')], realtors: [], ownersInfo: [] };
const codigos = (p) => p.imoveis.map((i) => i.codigo).sort((a, b) => a - b);

test('lista de aprovados vazia: MI some, não-MI continua', async () => {
  const m = await carregar('vazia', []);
  assert.deepEqual(codigos(m.sanitizarPortal(portal, 'teste')), [1065, 1700, 1701]);
});
test('MI aprovado pelo externalCode volta', async () => {
  const m = await carregar('ext', ['MI893']);
  assert.deepEqual(codigos(m.sanitizarPortal(portal, 'teste')), [1065, 1632, 1700, 1701]);
});
test('MI aprovado pelo código do CRM volta (e minúsculas valem)', async () => {
  const m = await carregar('crm', [1728, 'mi893']);
  assert.deepEqual(codigos(m.sanitizarPortal(portal, 'teste')), [1065, 1632, 1700, 1701, 1728].sort((a, b) => a - b));
});
test('EMI30 e LANC- não são MI', async () => {
  const m = await carregar('emi', []);
  const cods = codigos(m.sanitizarPortal(portal, 'teste'));
  assert.ok(cods.includes(1065) && cods.includes(1700));
});
