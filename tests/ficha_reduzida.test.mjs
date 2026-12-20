// Testes da ficha reduzida (04/12/2026). `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });
const arq = path.join(saida, 'ficha_reduzida.mjs');

await build({
  stdin: {
    contents: "export { dadosFichaReduzida } from './src/lib/ficha_reduzida'; export { MARCA } from './src/lib/config';",
    resolveDir: raiz,
    loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: arq, logLevel: 'silent',
  plugins: [{
    name: 'stub-cloudflare',
    setup(b) {
      b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const env = {};', loader: 'js' }));
    },
  }],
});

const { dadosFichaReduzida, MARCA } = await import(pathToFileURL(arq).href + `?t=${Date.now()}`);

// Helper para criar cartão mínimo
function cardMinimo(overrides = {}) {
  return {
    id: '123',
    codigo: 12345,
    slug: 'imovel-teste',
    titulo: 'Apartamento Teste',
    categoria: 'APARTMENT',
    categoriaRotulo: 'Apartamento',
    venda: true,
    aluguel: false,
    preco: 450000,
    precoAluguel: null,
    sobConsulta: false,
    empreendimento: false,
    naPlanta: false,
    ...overrides,
  };
}

test('preco de venda com valor', () => {
  const card = cardMinimo({ venda: true, preco: 450000 });
  const result = dadosFichaReduzida(card);
  assert.equal(result.preco, 'R$ 450.000');
});

test('preco de aluguel com /mês', () => {
  const card = cardMinimo({ venda: false, aluguel: true, precoAluguel: 2500 });
  const result = dadosFichaReduzida(card);
  assert.equal(result.preco, 'R$ 2.500/mês');
});

test('preco sob consulta', () => {
  const card = cardMinimo({ sobConsulta: true });
  const result = dadosFichaReduzida(card);
  assert.equal(result.preco, 'Preço sob consulta');
});

test('preco sob consulta quando preco e precoAluguel sao null', () => {
  const card = cardMinimo({ venda: false, sobConsulta: false, preco: null, precoAluguel: null });
  const result = dadosFichaReduzida(card);
  assert.equal(result.preco, 'Preço sob consulta');
});

test('singular quarto', () => {
  const card = cardMinimo({ quartos: 1 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['1 quarto']);
});

test('plural quartos', () => {
  const card = cardMinimo({ quartos: 2 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['2 quartos']);
});

test('vaga singular', () => {
  const card = cardMinimo({ quartos: 1, vagas: 1 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['1 quarto', '1 vaga']);
});

test('bairro sem cidade', () => {
  const card = cardMinimo({ bairro: 'Jardim Primavera' });
  const result = dadosFichaReduzida(card);
  assert.equal(result.local, 'Jardim Primavera');
});

test('cidade sem bairro', () => {
  const card = cardMinimo({ cidade: 'Praia Grande' });
  const result = dadosFichaReduzida(card);
  assert.equal(result.local, 'Praia Grande');
});

test('bairro e cidade juntos', () => {
  const card = cardMinimo({ bairro: 'Jardim Primavera', cidade: 'Praia Grande' });
  const result = dadosFichaReduzida(card);
  assert.equal(result.local, 'Jardim Primavera, Praia Grande');
});

test('zapHref contem codigo e titulo codificados', () => {
  const card = cardMinimo({ codigo: 12345, titulo: 'Apartamento Teste' });
  const result = dadosFichaReduzida(card);
  assert.ok(result.zapHref.includes('5513981823465'), 'contem o whatsappPadrao');
  assert.ok(result.zapHref.includes('codigo%2012345'), 'codigo esta codificado');
  assert.ok(result.zapHref.includes('Apartamento%20Teste'), 'titulo esta codificado');
  assert.ok(result.zapHref.includes(MARCA.corretor), 'contem nome do corretor');
});

test('cartao minimo so com campos obrigatorios nao quebra', () => {
  const card = cardMinimo();
  const result = dadosFichaReduzida(card);
  assert.equal(result.titulo, 'Apartamento Teste');
  assert.equal(result.preco, 'R$ 450.000');
  assert.equal(result.local, '');
  assert.deepEqual(result.caracteristicas, []);
  assert.ok(result.zapHref.includes('5513981823465'));
});

test('suites no singular', () => {
  const card = cardMinimo({ suites: 1 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['suíte']);
});

test('suites no plural', () => {
  const card = cardMinimo({ suites: 2 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['2 suítes']);
});

test('banheiro no singular', () => {
  const card = cardMinimo({ banheiros: 1 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['1 banheiro']);
});

test('area privativa incluida', () => {
  const card = cardMinimo({ areaPrivativa: 120 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, ['120 m²']);
});

test('nao inclui caracteristicas com valor zero', () => {
  const card = cardMinimo({ quartos: 0, vagas: 0, banheiros: 0 });
  const result = dadosFichaReduzida(card);
  assert.deepEqual(result.caracteristicas, []);
});