import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naoAceitaFinanciamento } from '../src/lib/financiamento_texto.ts';

test('esconde simulador quando o anúncio diz que não aceita financiamento', () => {
  assert.equal(naoAceitaFinanciamento('Região tranquila. Não aceita financiamento bancário. Agende sua visita.'), true);
  assert.equal(naoAceitaFinanciamento('Venda somente à vista.'), true);
  assert.equal(naoAceitaFinanciamento('Financiamento bancário: não'), true);
});

test('mantém simulador nos demais casos', () => {
  assert.equal(naoAceitaFinanciamento('Aceita financiamento e FGTS.'), false);
  assert.equal(naoAceitaFinanciamento('Apartamento com vista mar, perto da praia.'), false);
  assert.equal(naoAceitaFinanciamento('Só a vista mar já vale a visita.'), false);
  assert.equal(naoAceitaFinanciamento(''), false);
});
