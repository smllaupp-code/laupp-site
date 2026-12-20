import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detalheEstaVelho, copiaBoaServivel, atualizadoDoBruto, caracteristicasExtrasDoCrm, IDADE_MAX_COPIA_DETALHE_MS } from '../src/lib/frescor.ts';

const novo = '2026-12-03T18:24:18.258Z';
const velho = '2026-12-03T14:00:00.000Z';

test('detalhe velho: lista mais nova que o detalhe', () => assert.equal(detalheEstaVelho(novo, velho), true));
test('detalhe atual: datas iguais', () => assert.equal(detalheEstaVelho(novo, novo), false));
test('detalhe atual: detalhe mais novo que a lista (lista com cache)', () => assert.equal(detalheEstaVelho(velho, novo), false));
test('sem data não afirma que está velho', () => {
  assert.equal(detalheEstaVelho(undefined, velho), false);
  assert.equal(detalheEstaVelho(novo, undefined), false);
  assert.equal(detalheEstaVelho('lixo', velho), false);
});
test('atualizadoDoBruto lê updatedAt e ignora lixo', () => {
  assert.equal(atualizadoDoBruto({ updatedAt: novo }), novo);
  assert.equal(atualizadoDoBruto(null), undefined);
  assert.equal(atualizadoDoBruto({ updatedAt: 5 }), undefined);
});

const t0 = Date.parse(novo);
test('cópia boa com versão igual ou mais nova vale, mesmo velha de dias', () => {
  assert.equal(copiaBoaServivel({ atualizadoNaLista: novo, atualizadoNaCopia: novo, obtidoEm: t0 - 7 * 86400e3, agora: t0 }), true);
});
test('cópia boa comprovadamente velha não vale, mesmo recente', () => {
  assert.equal(copiaBoaServivel({ atualizadoNaLista: novo, atualizadoNaCopia: velho, obtidoEm: t0 - 1000, agora: t0 }), false);
});
test('sem como comparar: vale só se recente', () => {
  assert.equal(copiaBoaServivel({ obtidoEm: t0 - 10 * 60e3, agora: t0 }), true);
  assert.equal(copiaBoaServivel({ obtidoEm: t0 - IDADE_MAX_COPIA_DETALHE_MS - 1, agora: t0 }), false);
  assert.equal(copiaBoaServivel({ agora: t0 }), false);
});

test('características do CRM: o que a Vitrine não cobre entra, sem repetir', () => {
  const vit = ['Mobiliado', 'Sacada/varanda', 'Área de serviço'];
  const crm = ['Mobiliado', 'Sacada', 'Aceita pet', 'aceita pet', 'Área de Serviço', 'Ventilador de teto'];
  assert.deepEqual(caracteristicasExtrasDoCrm(crm, vit), ['Aceita pet', 'Ventilador de teto']);
});
test('características: sem acento e caixa; vazio não quebra', () => {
  assert.deepEqual(caracteristicasExtrasDoCrm(['SUÍTE'], ['Suite']), []);
  assert.deepEqual(caracteristicasExtrasDoCrm([], ['x']), []);
  assert.deepEqual(caracteristicasExtrasDoCrm(['', '  '], []), []);
});
