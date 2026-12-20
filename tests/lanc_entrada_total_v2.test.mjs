// Entrada x valor total, v2 (27/11/2026, revisão independente "GO COM CORREÇÕES"): textos REAIS do dump do ImobDeal
// (D:\ProjetosClaude\Imobdeal\dados\lancamentos_dump_parte_*.jsonl, só o parágrafo de preço; sem dado pessoal).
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
async function carregar(arquivo) {
  const destino = path.join(saida, `et2_${path.basename(arquivo, '.ts')}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}
const grupos = await carregar('src/lib/lanc_grupos.ts');
const leitura = (rel) => readFileSync(path.join(raiz, rel), 'utf-8');
const card = (o) => ({ id: String(o.codigo), codigo: o.codigo, naPlanta: true, bairro: 'Canto do Forte', foto: '/f.jpg', quartos: 2, areaPrivativa: 60, ...o });

// ---- Fixtures: parágrafos reais copiados do dump
const PALERMO_REF = 'Pela ficha de 30/10/2026, o valor total da unidade de referência é R$ 480.117. Condições: entrada de R$ 30.000; 30 mensais de R$ 2.367; 2 anuais de R$ 10.000; R$ 23.000 na entrega das chaves; saldo de R$ 336.082 por financiamento bancário, sujeito à aprovação. O valor anunciado é o da entrada.';
const ILHA_MADEIRA_REF = 'Pela tabela de 10/11/2026, o valor total da unidade de referência é R$ 710.700. Condições: entrada (ato) de R$ 106.605; metade do valor pago direto à construtora durante a obra; os outros 50% financiados no banco após o habite-se, sujeito à aprovação de crédito. O valor anunciado é o da entrada.';
const GIARDINO_REF = 'Pela tabela de 10/11/2026, o valor total da unidade de referência é R$ 2.005.544. Condições: entrada de R$ 501.384; 84 mensais de R$ 5.969; 5 anuais de R$ 80.222; R$ 601.664 na entrega das chaves; saldo direto com a construtora. O valor anunciado é o da entrada.';
const MAINA_86 = 'Pela tabela de 9 de novembro, sai por R$ 535 mil: R$ 53.500 de entrada, 18 mensais de R$ 2.972, uma anual de R$ 16.050 e uma parcela única de R$ 21.400 durante a obra. O saldo de R$ 390.550 vai para o financiamento bancário, sujeito à aprovação. As parcelas são reajustadas em 0,7% ao mês.';
const MAINA_46 = 'Pela tabela atual, o valor total é R$ 525.000. Condições: entrada de R$ 52.500 (10%); 18 mensais de R$ 2.917; 1 anual de R$ 15.750; R$ 21.000 nas chaves (parcela única); saldo de R$ 383.250 por financiamento bancário. O valor anunciado é o da entrada.';
const COSTA_VIVA_74 = 'Pela tabela de 16/11/2026, o valor total é R$ 589.338.';
// Marcador espelho que o ImobDeal grava ao regravar o total
const comMarcadorTotal = (t) => t.replace('O valor anunciado é o da entrada.', 'O valor anunciado é o valor total.');

test('ALTO-1: "valor total da unidade de referência é R$ X" é lido (todas as descrições -ref)', () => {
  assert.equal(grupos.extrairValorTotal(PALERMO_REF), 480117);
  assert.equal(grupos.extrairValorTotal(ILHA_MADEIRA_REF), 710700);
  assert.equal(grupos.extrairValorTotal(GIARDINO_REF), 2005544, 'MÉDIO-1: total do giardino');
  assert.equal(grupos.extrairValorTotal(MAINA_46), 525000, 'formato antigo continua');
});

test('ALTO-1: "entrada (ato) de R$ X" e "R$ X de entrada" são lidos', () => {
  assert.equal(grupos.extrairFluxo(ILHA_MADEIRA_REF).entrada, 106605);
  const m = grupos.extrairFluxo(MAINA_86);
  assert.equal(m.entrada, 53500);
  assert.deepEqual(m.mensais, { n: 18, valor: 2972 });
  assert.equal(grupos.extrairFluxo(MAINA_46).entrada, 52500);
  assert.equal(grupos.extrairFluxo(PALERMO_REF).chaves, 23000, '"na entrega das chaves"');
});

test('ALTO-1: unidade regravada com o total, texto real fora do formato antigo: nunca "entrada = total"', () => {
  // ilha-da-madeira-iv regravada (preço = total) mas a descrição ainda diz "o valor anunciado é o da entrada": o número vence
  assert.deepEqual(grupos.decidirValorLanc(710700, ILHA_MADEIRA_REF), { convencaoValor: 'total', entrada: 106605, total: 710700 });
  assert.deepEqual(grupos.decidirValorLanc(710700, comMarcadorTotal(ILHA_MADEIRA_REF)), { convencaoValor: 'total', entrada: 106605, total: 710700 });
  assert.deepEqual(grupos.decidirValorLanc(535000, MAINA_86), { convencaoValor: 'total', entrada: 53500, total: 535000 });
  // hoje (preço = entrada) continua entrada, com o total agora lido
  assert.deepEqual(grupos.decidirValorLanc(106605, ILHA_MADEIRA_REF), { convencaoValor: 'entrada', entrada: 106605, total: 710700 });
  assert.deepEqual(grupos.decidirValorLanc(501384, GIARDINO_REF), { convencaoValor: 'entrada', entrada: 501384, total: 2005544 });
});

test('ALTO-2: marcadores "O valor anunciado é o da entrada" / "é o valor total" / "é o total"', () => {
  assert.equal(grupos.lerMarcador(PALERMO_REF), 'entrada');
  assert.equal(grupos.lerMarcador(comMarcadorTotal(PALERMO_REF)), 'total');
  assert.equal(grupos.lerMarcador('O valor anunciado é o total.'), 'total');
  assert.equal(grupos.lerMarcador('O   valor\nanunciado é o valor total.'), 'total');
  assert.equal(grupos.lerMarcador(COSTA_VIVA_74), undefined);
  // marcador total sem nenhuma frase de valor: o preço é o total
  assert.deepEqual(grupos.decidirValorLanc(600000, 'Ótima planta. O valor anunciado é o valor total.'), { convencaoValor: 'total', entrada: null, total: 600000 });
  // marcador entrada sem frase de entrada: o preço é a entrada
  assert.deepEqual(grupos.decidirValorLanc(52500, 'Ótima planta. O valor anunciado é o da entrada.'), { convencaoValor: 'entrada', entrada: 52500, total: null });
  // marcador total contradito pelos números (preço = entrada da frase): não afirma nada
  assert.equal(grupos.decidirValorLanc(30000, 'Condições: entrada de R$ 30.000. O valor anunciado é o valor total.').convencaoValor, 'desconhecida');
});

test('ALTO-2: sem frase nem marcador = convenção "desconhecida", rótulo neutro "A partir de" (nunca "Entrada a partir de")', () => {
  assert.deepEqual(grupos.decidirValorLanc(70000, 'Ótima planta, perto da praia.'), { convencaoValor: 'desconhecida', entrada: null, total: null });
  const g = grupos.montarGrupo('x', [card({ codigo: 1, preco: 80000 }), card({ codigo: 2, preco: 70000 })], {});
  assert.equal(g.convencaoValor, 'desconhecida');
  assert.equal(g.entradaMin, null);
  assert.equal(g.totalMin, null);
  assert.equal(g.aPartirDe, 70000);
  const r = grupos.rotulosValor('desconhecida');
  assert.equal(r.tipologia, 'A partir de');
  assert.equal(r.unidade, 'Valor');
  assert.ok(g.tipologias.every((t) => t.entradaMin === null && t.totalMin === null && t.precoMin === 70000));
  // revisor: "o valor total é R$ 650.000" e preço 600.000 (tabela desatualizada) = total, não entrada
  assert.deepEqual(grupos.decidirValorLanc(600000, 'o valor total é R$ 650.000.'), { convencaoValor: 'total', entrada: null, total: 650000 });
  // total real (costa-viva): convenção total, entrada desconhecida
  assert.deepEqual(grupos.decidirValorLanc(589338, COSTA_VIVA_74), { convencaoValor: 'total', entrada: null, total: 589338 });
});

test('ALTO-3: unidade já regravada (R$ 470.000) não aparece na coluna Entrada', () => {
  // ref no formato "-ref" (total lido agora)
  const g = grupos.montarGrupo('palermo', [card({ codigo: 1, preco: 30000 }), card({ codigo: 2, preco: 470000, quartos: 3, areaPrivativa: 80 })], { descricao: [PALERMO_REF] });
  assert.equal(g.convencaoValor, 'entrada');
  assert.equal(g.totalMin, 480117);
  assert.equal(grupos.valorUnidade(g, 470000), null);
  assert.equal(g.tipologias.find((t) => t.quartos === 3).entradaMin, null);
  // sem total lido: o teto cai para 5 x a entrada (48.000 -> 240.000)
  const h = grupos.montarGrupo('y', [card({ codigo: 1, preco: 48000 }), card({ codigo: 2, preco: 470000 })], { descricao: ['Condições: entrada de R$ 48.000. O valor anunciado é o da entrada.'] });
  assert.equal(grupos.valorUnidade(h, 470000), null);
  assert.equal(grupos.valorUnidade(h, 48000), 48000);
});

test('MÉDIO-a: empreendimento na convenção total sem frase de entrada continua na home com "A partir de R$ total"', () => {
  const costa = grupos.montarGrupo('costa-viva', [card({ codigo: 1, preco: 589338 }), card({ codigo: 2, preco: 606000 })], { descricao: [COSTA_VIVA_74] });
  assert.deepEqual(grupos.capaValorGrupo(costa), { tipo: 'a_partir', valor: 589338 });
  const maina = grupos.montarGrupo('maina', [card({ codigo: 1, preco: 52500 })], { descricao: [MAINA_46] });
  assert.deepEqual(grupos.capaValorGrupo(maina), { tipo: 'entrada', valor: 52500 });
  const neutro = grupos.montarGrupo('n', [card({ codigo: 1, preco: 70000 })], {});
  assert.deepEqual(grupos.capaValorGrupo(neutro), { tipo: 'a_partir', valor: 70000 });
  const home = leitura('src/pages/index.astro');
  assert.ok(/capaValorGrupo\(/.test(home), 'home usa capaValorGrupo');
  assert.ok(!/\.filter\(\(g\) => g\.entradaMin !== null && g\.foto\)/.test(home), 'home não filtra mais por entradaMin');
});

test('MÉDIO-b: na convenção total, a entrada é só a lida da frase da unidade de referência (nunca inventada)', () => {
  const g = grupos.montarGrupo('m', [card({ codigo: 1, preco: 600000 }), card({ codigo: 2, preco: 535000 })], { descricao: [MAINA_86] });
  assert.equal(g.convencaoValor, 'total');
  assert.equal(g.entradaMin, 53500);
  assert.ok(g.tipologias.every((t) => t.entradaMin === null));
  const sem = grupos.montarGrupo('c', [card({ codigo: 1, preco: 589338 })], { descricao: [COSTA_VIVA_74] });
  assert.equal(sem.entradaMin, null);
});

test('MÉDIO-c: 20 mil espaços seguidos não deixam as regex lentas', () => {
  const t = `${'valor total'}${' '.repeat(20000)}x ${'entrada'}${' '.repeat(20000)}y ${'saldo'}${' '.repeat(20000)}z`;
  const ini = performance.now();
  for (let i = 0; i < 3; i++) { grupos.extrairValorTotal(t); grupos.extrairFluxo(t); grupos.lerMarcador(t); }
  assert.ok(performance.now() - ini < 60, `${(performance.now() - ini).toFixed(1)} ms`);
});

test('ficha e lista: convenção desconhecida mostra "A partir de" neutro', () => {
  const ficha = leitura('src/pages/lancamentos/ficha/[slug].astro');
  assert.ok(/g\.aPartirDe/.test(ficha));
  const lista = leitura('src/pages/lancamentos/index.astro');
  assert.ok(/ · A partir de \$\{brl\(g\.aPartirDe\)\}/.test(lista));
});

test('Onda 2 baixos: tituloAnuncio com "Sala comercial"/"Galpão" sem quartos e "na/no bairro" como o <title>', async () => {
  const { tituloAnuncio } = await import('../src/lib/titulo_anuncio.ts');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Sala comercial', quartos: 2, bairro: 'Guilhermina' }), 'Sala comercial na Guilhermina');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Galpão', quartos: 1, bairro: 'Boqueirão' }), 'Galpão no Boqueirão');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Apartamento', quartos: 2, bairro: 'Guilhermina' }), 'Apartamento de 2 quartos, na Guilhermina');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Casa', quartos: 3, bairro: 'Bairro Desconhecido' }), 'Casa de 3 quartos, em Bairro Desconhecido');
});
