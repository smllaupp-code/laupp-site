// Testes dos cálculos de lançamentos: `npm test` (node:test, sem dependência extra; Node 22.18+/24 roda .ts direto).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TAXA_ANO, PRAZO_MAX_MESES, MODO_RENDA, taxaMensal, parcelaSAC, parcelaPrice, parcelaBanco,
  rendaNecessaria, arredondarRenda, cabeNoBolso, ehDireto, precoM2,
} from '../src/lib/lanc_calc.ts';

const perto = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (±${tol})`);

test('padrões: 11,5% a.a., 420 meses, SAC', () => {
  assert.equal(TAXA_ANO, 0.115);
  assert.equal(PRAZO_MAX_MESES, 420);
  assert.equal(MODO_RENDA, 'SAC');
});

test('taxa mensal equivalente: 11,5% a.a. ≈ 0,9112% a.m.; aceita 11,5 ou 0,115', () => {
  perto(taxaMensal(0.115) * 100, 0.9112, 0.0001);
  perto(taxaMensal(11.5), taxaMensal(0.115), 1e-12);
  assert.equal(taxaMensal(-1), 0);
});

test('SAC: 1ª parcela = amortização + juros do 1º mês', () => {
  const i = taxaMensal(0.115);
  perto(parcelaSAC(587700, 420, 0.115), 587700 / 420 + 587700 * i);
  // mesmo número do card do Bella Collina: renda 22.600
  assert.equal(arredondarRenda(rendaNecessaria(parcelaSAC(587700))), 22600);
});

test('Price: parcela fixa conhecida (1% a.m., 12x de 100 mil = 8.884,88)', () => {
  const taxaAno = Math.pow(1.01, 12) - 1;
  perto(parcelaPrice(100000, 12, taxaAno), 8884.88, 0.01);
  perto(parcelaPrice(120000, 12, 0), 10000);
});

test('Price < SAC na 1ª parcela (mesmo saldo e prazo)', () => {
  assert.ok(parcelaPrice(500000) < parcelaSAC(500000));
  assert.equal(parcelaBanco(500000), parcelaSAC(500000));
});

test('entradas inválidas não quebram: saldo 0/negativo/NaN → 0', () => {
  assert.equal(parcelaSAC(0), 0);
  assert.equal(parcelaSAC(-10), 0);
  assert.equal(parcelaPrice(Number.NaN), 0);
  assert.equal(parcelaSAC(1000, 0), 0);
  assert.equal(rendaNecessaria(0), 0);
  assert.equal(arredondarRenda(Number.NaN), 0);
});

test('renda necessária = parcela ÷ 30%, arredondada para cima em R$ 100', () => {
  perto(rendaNecessaria(3000), 10000);
  assert.equal(arredondarRenda(10001), 10100);
});

const direto = { total: 420000, entrada: 84000, parcela: 3600, mod: 'direto', saldo: { valor: 276000, tipo: 'Direto com a construtora' } };
const banco = { total: 653000, entrada: 32650, parcela: null, mod: 'bancario', saldo: { valor: 587700, tipo: 'Bancário (Caixa)' } };

test('cabeNoBolso direto: parcela da tabela, renda = parcela/0,30', () => {
  const r = cabeNoBolso(direto, 90000, 12000);
  assert.equal(r.base, 'direto');
  assert.equal(r.parcela, 3600);
  assert.equal(r.faltaEntrada, 0);
  assert.equal(r.cabe, true);
  assert.equal(cabeNoBolso(direto, 90000, 11999).cabe, false);
});

test('cabeNoBolso: falta de entrada impede, e informa quanto falta', () => {
  const r = cabeNoBolso(direto, 50000, 100000);
  assert.equal(r.cabe, false);
  assert.equal(r.faltaEntrada, 34000);
});

test('cabeNoBolso bancário: 1ª SAC do saldo; entrada extra abate do saldo', () => {
  const r0 = cabeNoBolso(banco, 32650, Number.POSITIVE_INFINITY);
  assert.equal(r0.base, 'banco');
  perto(r0.parcela, parcelaSAC(587700));
  assert.equal(r0.cabe, true); // renda não informada (Infinity) passa
  const r1 = cabeNoBolso(banco, 132650, 1);
  perto(r1.parcela, parcelaSAC(487700));
  assert.equal(r1.cabe, false);
});

test('ehDireto reconhece pelo mod ou pelo tipo do saldo', () => {
  assert.equal(ehDireto({ mod: 'ambos', saldo: { valor: 1, tipo: 'Direto com o proprietário' } }), true);
  assert.equal(ehDireto({ mod: 'ambos', saldo: { valor: 1, tipo: 'Bancário ou direto' } }), false);
});

test('preço por m²', () => {
  perto(precoM2(653000, 80.51) as number, 8110.79, 0.01);
  assert.equal(precoM2(653000, 0), null);
});
