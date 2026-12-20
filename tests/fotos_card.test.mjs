// Contagem de fotos do cartao (lista) igual a da ficha: fotos[1] so e descartada quando ha mais de 2 fotos (19/12/2026, rodada 3 visual).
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
const destino = path.join(saida, 'fotos_card_apoio.mjs');
await build({ entryPoints: [path.join(raiz, 'src/lib/apoio.ts')], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], loader: { '.json': 'json' }, define: { 'import.meta.env.DEV': 'false' } });
const { fotosDoCard, totalFotosCard } = await import(`${pathToFileURL(destino).href}?t=${Date.now()}`);

const u = (id) => `https://cdn.exemplo/x/${id}/foto.jpg`;
const base = { codigo: 999999 };

test('imovel com 2 fotos: as duas aparecem (nao descarta fotos[1])', () => {
  assert.equal(fotosDoCard({ ...base, foto: u('aaa'), fotos: [u('aaa'), u('bbb')] }).length, 2);
});
test('imovel com 5 fotos: descarta fotos[1] (repete a capa) e respeita o maximo', () => {
  const fotos = ['aaa', 'bbb', 'ccc', 'ddd', 'eee'].map(u);
  const r = fotosDoCard({ ...base, foto: fotos[0], fotos }, 5);
  assert.ok(!r.includes(fotos[1]));
  assert.ok(r.length >= 4 && r.length <= 5);
});
test('sem foto: lista vazia', () => {
  assert.deepEqual(fotosDoCard({ ...base, foto: undefined, fotos: [] }), []);
});

test('totalFotosCard: imovel com 23 fotos validas -> 23 (alinhado com a ficha)', () => {
  // 24 brutas onde fotos[1] repete a capa (criterio da ficha): 23 validas.
  const validas = Array.from({ length: 23 }, (_, k) => u(`f${String(k).padStart(2, '0')}`));
  const fotos = [validas[0], u('dup1'), ...validas.slice(1)];
  assert.equal(fotosDoCard({ ...base, foto: validas[0], fotos }, 5).length, 5);
  assert.equal(totalFotosCard({ ...base, foto: validas[0], fotos }, 5), 23);
});
test('totalFotosCard: imovel com 2 fotos -> 2', () => {
  assert.equal(totalFotosCard({ ...base, foto: u('aaa'), fotos: [u('aaa'), u('bbb')] }), 2);
});
test('totalFotosCard: sem fotos[] mas com capa -> 1', () => {
  assert.equal(totalFotosCard({ ...base, foto: u('aaa'), fotos: undefined }), 1);
  assert.equal(totalFotosCard({ ...base, foto: u('aaa'), fotos: [] }), 1);
});
test('totalFotosCard: sem nada -> 0', () => {
  assert.equal(totalFotosCard({ ...base, foto: undefined, fotos: [] }), 0);
});

test('contrato de fonte: CardImovel.astro e cards.ts usam data-total, data-card-mais e fotos', () => {
  const card = readFileSync(path.join(raiz, 'src/components/CardImovel.astro'), 'utf8');
  const script = readFileSync(path.join(raiz, 'src/scripts/cards.ts'), 'utf8');
  assert.ok(card.includes('data-total='), 'CardImovel.astro deve expor data-total');
  assert.ok(card.includes('data-card-mais'), 'CardImovel.astro deve renderizar data-card-mais');
  assert.ok(card.includes('#fotos') && card.includes('fotos'), 'CardImovel.astro deve apontar para #fotos e exibir "fotos"');
  assert.ok(script.includes('dataset.total'), 'cards.ts deve ler dataset.total');
  assert.ok(script.includes('data-card-mais'), 'cards.ts deve alternar [data-card-mais]');
});

test('totalFotosCard: usa o mesmo criterio da ficha (tira fotos[1] repetida): 6 brutas com repetida -> 5', () => {
  const fotos = ['aaa', 'bbb', 'ccc', 'ddd', 'eee', 'fff'].map(u);
  fotos[1] = `https://cdn.exemplo/x/aaa/outra.jpg`; // mesmo id da capa, outro arquivo
  assert.equal(totalFotosCard({ ...base, foto: fotos[0], fotos }, 5), 5);
});
