// 16/12/2026 (Laupp_Core, pedido da Imob8): o 1210 / MI5716 (Ed. Caravelas, captação direta do Samuel) é o ÚNICO MI
// aprovado na curadoria. Lê o mi_aprovados.json REAL (ou o de MI_APROVADOS_ARQ) e prova que só ele volta ao site.
// node --test tests/mi_aprovado_1210.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = process.env.SITE_APP ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// esbuild do próprio app (o teste pode rodar de fora dele, com SITE_APP).
const { build } = await import(pathToFileURL(createRequire(path.join(raiz, 'package.json')).resolve('esbuild')).href);
const arqAprovados = process.env.MI_APROVADOS_ARQ ?? path.join(raiz, 'src', 'lib', 'mi_aprovados.json');
const aprovados = JSON.parse(readFileSync(arqAprovados, 'utf-8'));
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });

async function carregar() {
  const plugin = { name: 'aprovados', setup(b) {
    b.onResolve({ filter: /mi_aprovados\.json$/ }, () => ({ path: 'aprovados', namespace: 'mi' }));
    b.onLoad({ filter: /.*/, namespace: 'mi' }, () => ({ contents: JSON.stringify(aprovados), loader: 'json' }));
  } };
  const arq = path.join(saida, 'mi_aprovado_1210.mjs');
  await build({ entryPoints: [path.join(raiz, 'src/lib/imobdeal/sanitizar.ts')], bundle: true, format: 'esm', platform: 'node', outfile: arq, plugins: [plugin], logLevel: 'silent' });
  return import(pathToFileURL(arq).href + '?v=' + Date.now());
}

const predio = (code, ext, id) => ({ id, code, externalCode: ext, status: 'AVAILABLE', category: 'APARTMENT', neighborhood: 'Vila Caiçara', city: 'Praia Grande', state: 'SP', forSale: true, value: 320000, bedrooms: 1, propertyName: 'Apartamento' });
const portal = { buildings: [predio(1210, 'MI5716', 'zbSmvbb'), predio(1632, 'MI893', 'a1'), predio(1728, 'MI562', 'a2'), predio(1701, undefined, 'a5')], realtors: [], ownersInfo: [] };

test('lista de aprovados tem só o MI5716', () => {
  assert.deepEqual(aprovados.map((x) => String(x).toUpperCase()), ['MI5716']);
});

test('1210 / MI5716 aparece no site; os outros MI continuam fora', async () => {
  const m = await carregar();
  const cods = m.sanitizarPortal(portal, 'teste').imoveis.map((i) => i.codigo).sort((a, b) => a - b);
  assert.deepEqual(cods, [1210, 1701]);
});
