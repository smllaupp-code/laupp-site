import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atendidoPelaSamy, dentroDaPraia, linkSamy, praiaTxt, SAMY_PRECO_MAX_PADRAO, SAMY_WHATSAPP } from '../src/lib/contato.ts';

const venda = (preco: number | null, extra = {}) => ({ venda: true, preco, sobConsulta: false, codigo: 1, ...extra });

test('Samy: venda abaixo de R$ 350 mil com a regra ligada', () => {
  assert.equal(atendidoPelaSamy(venda(349_999), true), true);
  assert.equal(atendidoPelaSamy(venda(180_000), true, SAMY_PRECO_MAX_PADRAO), true);
});
test('Samy: igual ou acima do limite, locação, sob consulta e sem preço ficam com o Samuel', () => {
  assert.equal(atendidoPelaSamy(venda(350_000), true), false);
  assert.equal(atendidoPelaSamy(venda(530_000), true), false);
  assert.equal(atendidoPelaSamy({ venda: false, preco: null, sobConsulta: false }, true), false);
  assert.equal(atendidoPelaSamy({ venda: false, preco: 200_000 }, true), false);
  assert.equal(atendidoPelaSamy(venda(200_000, { sobConsulta: true }), true), false);
  assert.equal(atendidoPelaSamy(venda(null), true), false);
});
test('Samy: desligada por SAMY_ATIVA=0 ou limite 0', () => {
  assert.equal(atendidoPelaSamy(venda(200_000), false), false);
  assert.equal(atendidoPelaSamy(venda(200_000), true, 0), false);
});
test('Samy: o link abre o número dela com o código do imóvel', () => {
  const l = linkSamy({ codigo: 1918, titulo: 'Apartamento 3 quartos' });
  assert.ok(l.startsWith(`https://wa.me/${SAMY_WHATSAPP}?text=`));
  assert.ok(decodeURIComponent(l).includes('código 1918'));
  assert.equal(SAMY_WHATSAPP, '5511973190071');
});
test('praia: só mostra distância real, arredondada', () => {
  assert.equal(praiaTxt(undefined), undefined);
  assert.equal(praiaTxt(1), undefined);
  assert.equal(praiaTxt(300), '~300 m da praia');
  assert.equal(praiaTxt(945), '~950 m da praia');
  assert.equal(praiaTxt(1200), '~1,2 km da praia');
});
test('praia: só entra no filtro quem tem distância real dentro do limite', () => {
  assert.equal(dentroDaPraia(400, 500), true);
  assert.equal(dentroDaPraia(500, 500), true);
  assert.equal(dentroDaPraia(1800, 500), false);
  assert.equal(dentroDaPraia(undefined, 2000), false);
  assert.equal(dentroDaPraia(1, 2000), false);
});
