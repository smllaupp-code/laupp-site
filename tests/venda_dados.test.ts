// Testes dos números reais da recompensa do fluxo "Venda seu imóvel" (sessão Laupp_Core · 20/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { estatisticasVenda, grupoDaEscolha, grupoDoTipo, mediana, MIN_AMOSTRA } from '../src/lib/venda_dados.ts';

const slug = (n: string): string => n.toLowerCase();
const imovel = (o: Record<string, unknown>) => ({ id: 'x', codigo: 1, slug: 's', titulo: 't', categoria: 'APARTMENT', categoriaRotulo: 'Apartamento', venda: true, aluguel: false, preco: 600000, precoAluguel: null, sobConsulta: false, areaPrivativa: 60, empreendimento: false, naPlanta: false, mobiliado: false, semiMobiliado: false, decorado: false, bairro: 'Guilhermina', ...o }) as never;

test('mediana', () => {
  assert.equal(mediana([]), null);
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([1, 2, 3, 4]), 3);
});

test('grupos de tipo', () => {
  assert.equal(grupoDoTipo('APARTMENT'), 'apartamento');
  assert.equal(grupoDoTipo('HOUSE'), 'casa');
  assert.equal(grupoDoTipo('LAND'), 'outro');
  assert.equal(grupoDaEscolha('cobertura'), 'apartamento');
  assert.equal(grupoDaEscolha('sobrado'), 'casa');
  assert.equal(grupoDaEscolha('terreno'), 'outro');
});

test('amostra pequena não mostra mediana (nunca inventa)', () => {
  const s = estatisticasVenda([imovel({}), imovel({ codigo: 2 })], slug);
  assert.equal(s.bairros['guilhermina'].grupos.apartamento?.n, 2);
  assert.equal(s.bairros['guilhermina'].grupos.apartamento?.m2, null);
  assert.ok(MIN_AMOSTRA >= 3);
});

test('mediana de R$/m² com amostra suficiente; ignora aluguel, planta e valor implausível', () => {
  const lista = [
    imovel({ preco: 600000, areaPrivativa: 60 }), // 10000
    imovel({ preco: 700000, areaPrivativa: 70, codigo: 2 }), // 10000
    imovel({ preco: 900000, areaPrivativa: 60, codigo: 3 }), // 15000
    imovel({ preco: 10, areaPrivativa: 60, codigo: 4 }), // implausível: fora da mediana
    imovel({ venda: false, aluguel: true, codigo: 5 }),
    imovel({ naPlanta: true, codigo: 6 }),
  ];
  const s = estatisticasVenda(lista, slug);
  assert.equal(s.bairros['guilhermina'].grupos.apartamento?.m2, 10000);
  assert.equal(s.bairros['guilhermina'].n, 4);
  assert.equal(s.cidade.n, 4);
});

test('nada de dado individual no resultado', () => {
  const txt = JSON.stringify(estatisticasVenda([imovel({ codigo: 12345 }), imovel({ codigo: 12346 }), imovel({ codigo: 12347 })], slug));
  assert.ok(!txt.includes('12345'));
  assert.ok(!txt.includes('600000'));
});
