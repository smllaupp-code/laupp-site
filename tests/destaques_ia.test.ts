// Testes do contrato dos Destaques por I.A. no site (sessão Laupp_Core · 20/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplicarDestaquesIa, buscarDestaquesIa, lerDestaquesIa } from '../src/lib/destaques_ia.ts';

const im = (codigo: number, o: Record<string, unknown> = {}) => ({ id: `i${codigo}`, codigo, naPlanta: false, foto: `https://imagedelivery.net/x/${codigo}/a`, fotos: [`https://imagedelivery.net/x/${codigo}/a`, `https://imagedelivery.net/x/${codigo}/b`], ...o }) as never;

test('lerDestaquesIa: fonte manual, vazio e lixo viram null; ordena e descarta capa não https', () => {
  assert.equal(lerDestaquesIa({ fonte: 'manual', itens: [] }), null);
  assert.equal(lerDestaquesIa({ fonte: 'ia', itens: [] }), null);
  assert.equal(lerDestaquesIa(null), null);
  assert.equal(lerDestaquesIa({ fonte: 'ia', itens: [{ codigo: 'x', posicao: 1 }] }), null);
  const r = lerDestaquesIa({ fonte: 'ia', itens: [{ codigo: '20', posicao: 2, capaUrl: 'http://x' }, { codigo: 10, posicao: 1, capaUrl: 'https://a/b' }] });
  assert.deepEqual(r?.itens, [{ codigo: 10, posicao: 1, capaUrl: 'https://a/b' }, { codigo: 20, posicao: 2, capaUrl: null }]);
});

test('aplicarDestaquesIa: segue a ordem da I.A., pula código ausente, na planta e repetido; capa só se estiver nas fotos', () => {
  const lista = [im(1), im(2), im(3, { naPlanta: true }), im(4)];
  const escolha = { fonte: 'ia' as const, itens: [
    { codigo: 4, posicao: 1, capaUrl: 'https://imagedelivery.net/x/4/b' },
    { codigo: 99, posicao: 2, capaUrl: null },
    { codigo: 3, posicao: 3, capaUrl: null },
    { codigo: 1, posicao: 4, capaUrl: 'https://outro.com/x.jpg' },
    { codigo: 4, posicao: 5, capaUrl: null },
  ] };
  const r = aplicarDestaquesIa(escolha, lista, 12)!;
  assert.deepEqual(r.map((x) => x.codigo), [4, 1]);
  assert.equal(r[0].foto, 'https://imagedelivery.net/x/4/b');
  assert.equal(r[0].fotos![0], 'https://imagedelivery.net/x/4/b');
  assert.equal(r[1].foto, 'https://imagedelivery.net/x/1/a');
});

test('aplicarDestaquesIa: respeita o limite e devolve null sem imóvel válido', () => {
  const lista = [im(1), im(2), im(3)];
  const escolha = { fonte: 'ia' as const, itens: [1, 2, 3].map((c, n) => ({ codigo: c, posicao: n + 1, capaUrl: null })) };
  assert.equal(aplicarDestaquesIa(escolha, lista, 2)!.length, 2);
  assert.equal(aplicarDestaquesIa({ fonte: 'ia', itens: [{ codigo: 50, posicao: 1, capaUrl: null }] }, lista), null);
  assert.equal(aplicarDestaquesIa(null, lista), null);
});

test('buscarDestaquesIa: erro, 500 e JSON inválido = null sem lançar', async () => {
  assert.equal(await buscarDestaquesIa((async () => { throw new Error('rede'); }) as never), null);
  assert.equal(await buscarDestaquesIa((async () => new Response('x', { status: 500 })) as never), null);
  assert.equal(await buscarDestaquesIa((async () => new Response('nao-json', { status: 200 })) as never), null);
  const ok = await buscarDestaquesIa((async () => new Response(JSON.stringify({ fonte: 'ia', itens: [{ codigo: 1, posicao: 1, capaUrl: null }] }), { status: 200 })) as never);
  assert.equal(ok?.itens.length, 1);
});
