// Calculadora da página "Venda seu imóvel" (/vender-imovel-praia-grande): `npm test`.
// Pronto quando (roteiro 10/11): o cálculo confere com a planilha em 5 exemplos.
// Planilha: m² de Praia Grande out/2026 por dormitórios (1D 6.616 · 2D 6.740 · 3D 7.740 · 4D 9.059), faixa ±15%, milhar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faixaValor, elegivelAVista, m2Base, mesPorExtenso } from '../src/lib/avaliacao.ts';

const EXEMPLOS = [
  // tipo, dormitórios, área → central, mínimo, máximo (contas feitas à mão: área × m², ×0,85 e ×1,15, milhar)
  { e: { tipo: 'apartamento', dormitorios: 1, area: 45 }, central: 298000, min: 253000, max: 342000 }, // 45×6616=297.720
  { e: { tipo: 'apartamento', dormitorios: 2, area: 60 }, central: 404000, min: 344000, max: 465000 }, // 60×6740=404.400
  { e: { tipo: 'apartamento', dormitorios: 3, area: 90 }, central: 697000, min: 592000, max: 801000 }, // 90×7740=696.600
  { e: { tipo: 'cobertura', dormitorios: 4, area: 150 }, central: 1359000, min: 1155000, max: 1563000 }, // 150×9059=1.358.850
  { e: { tipo: 'kitnet', dormitorios: 0, area: 32 }, central: 212000, min: 180000, max: 243000 }, // 32×6616=211.712
] as const;

for (const x of EXEMPLOS) {
  test(`faixa ${x.e.tipo} ${x.e.dormitorios}D ${x.e.area} m²`, () => {
    const f = faixaValor(x.e);
    assert.ok(f);
    assert.equal(f.central, x.central);
    assert.equal(f.minimo, x.min);
    assert.equal(f.maximo, x.max);
    assert.equal(f.mes, '2026-10');
  });
}

test('sem cálculo para casa, terreno e comercial (avaliação na visita)', () => {
  for (const tipo of ['casa', 'sobrado', 'terreno', 'comercial'] as const) assert.equal(faixaValor({ tipo, dormitorios: 2, area: 80 }), undefined);
});

test('área fora do razoável não calcula', () => {
  assert.equal(faixaValor({ tipo: 'apartamento', dormitorios: 2, area: 5 }), undefined);
  assert.equal(faixaValor({ tipo: 'apartamento', dormitorios: 2, area: 5000 }), undefined);
  assert.equal(faixaValor({ tipo: 'apartamento', dormitorios: 2, area: Number.NaN }), undefined);
});

test('m² base: kitnet usa 1D; 5+ dormitórios usa 4D', () => {
  assert.equal(m2Base(0), 6616);
  assert.equal(m2Base(7), 9059);
});

test('proposta à vista só para apartamento/cobertura de 1 a 3 dormitórios', () => {
  assert.equal(elegivelAVista({ tipo: 'apartamento', dormitorios: 2 }), true);
  assert.equal(elegivelAVista({ tipo: 'cobertura', dormitorios: 3 }), true);
  assert.equal(elegivelAVista({ tipo: 'apartamento', dormitorios: 4 }), false);
  assert.equal(elegivelAVista({ tipo: 'kitnet', dormitorios: 0 }), false);
  assert.equal(elegivelAVista({ tipo: 'casa', dormitorios: 2 }), false);
});

test('mês por extenso', () => assert.equal(mesPorExtenso('2026-10'), 'outubro de 2026'));
