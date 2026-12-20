// Entrada x valor total dos lançamentos do CRM (27/11/2026, Samuel): o ImobDeal vai regravar o campo valor das unidades
// de ENTRADA (convenção antiga) para o VALOR TOTAL (convenção nova); a entrada continua na frase "Condições: entrada de R$ ...".
// O site decide sozinho, por empreendimento (unidade de referência = menor preço), em qual convenção está e rotula certo.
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
  const destino = path.join(saida, `et_${path.basename(arquivo, '.ts')}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}
const grupos = await carregar('src/lib/lanc_grupos.ts');
const fcrm = await carregar('src/lib/lanc_ficha_crm.ts');
const leitura = (rel) => readFileSync(path.join(raiz, rel), 'utf-8');

const card = (o) => ({ id: String(o.codigo), codigo: o.codigo, naPlanta: true, bairro: 'Canto do Forte', foto: '/f.jpg', quartos: 2, areaPrivativa: 60, ...o });
const COND_ANTIGA = ['Condições: entrada de R$ 52.500; 18 mensais de R$ 2.917; R$ 21.000 nas chaves; saldo bancário R$ 383.250. O valor total é R$ 525.000.'];
const COND_NOVA = ['Condições: entrada de R$ 29.900; 36 mensais de R$ 1.500; saldo de R$ 600.000. O valor total é R$ 876.128.'];

test('(1) convenção antiga COM frase (preço == entrada): entrada = preço, total da frase, rótulo "Entrada a partir de"', () => {
  const d = grupos.decidirValorLanc(52500, COND_ANTIGA.join(' '));
  assert.deepEqual(d, { convencaoValor: 'entrada', entrada: 52500, total: 525000 });
  const g = grupos.montarGrupo('maina', [card({ codigo: 1, preco: 52500 }), card({ codigo: 2, preco: 58500, quartos: 3, areaPrivativa: 80 })], { descricao: COND_ANTIGA });
  assert.equal(g.convencaoValor, 'entrada');
  assert.equal(g.entradaMin, 52500);
  assert.equal(g.totalMin, 525000);
  assert.equal(grupos.rotulosValor(g.convencaoValor).tipologia, 'Entrada a partir de');
  assert.deepEqual(g.tipologias.map((t) => t.entradaMin), [52500, 58500]);
});

test('(2) convenção antiga SEM frase de valor, com o marcador "O valor anunciado é o da entrada": entrada = preço, total null (nunca inventa)', () => {
  // v2 (revisão 27/11): sem frase E sem marcador = 'desconhecida' (ver lanc_entrada_total_v2.test.mjs)
  assert.deepEqual(grupos.decidirValorLanc(70000, 'Ótima planta, perto da praia. O valor anunciado é o da entrada.'), { convencaoValor: 'entrada', entrada: 70000, total: null });
  assert.deepEqual(grupos.decidirValorLanc(70000, undefined), { convencaoValor: 'desconhecida', entrada: null, total: null });
  const g = grupos.montarGrupo('aurora', [card({ codigo: 1, preco: 80000 }), card({ codigo: 2, preco: 70000 })], { descricao: ['O valor anunciado é o da entrada.'] });
  assert.equal(g.convencaoValor, 'entrada');
  assert.equal(g.entradaMin, 70000);
  assert.equal(g.totalMin, null);
});

test('(3) convenção nova (preço 876.128 > entrada 29.900): entrada da frase, total da frase, tipologias "A partir de" com total', () => {
  assert.deepEqual(grupos.decidirValorLanc(876128, COND_NOVA.join(' ')), { convencaoValor: 'total', entrada: 29900, total: 876128 });
  const g = grupos.montarGrupo('novo', [
    card({ codigo: 1, preco: 876128, quartos: 2, areaPrivativa: 60 }),
    card({ codigo: 2, preco: 990000, quartos: 3, areaPrivativa: 85 }),
  ], { descricao: COND_NOVA });
  assert.equal(g.convencaoValor, 'total');
  assert.equal(g.entradaMin, 29900);
  assert.equal(g.totalMin, 876128);
  const r = grupos.rotulosValor('total');
  assert.equal(r.tipologia, 'A partir de');
  assert.equal(r.unidade, 'Valor total');
  assert.deepEqual(g.tipologias.map((t) => [t.totalMin, t.entradaMin]), [[876128, null], [990000, null]], 'entrada por tipologia não é conhecida');
  assert.deepEqual(g.tipologias.map((t) => t.precoMin), [876128, 990000]);
});

test('(4) convenção nova sem a frase de total, só "Condições: entrada de R$ …": total = preço do CRM', () => {
  assert.deepEqual(grupos.decidirValorLanc(450000, 'Condições: entrada de R$ 30.000; 60 mensais de R$ 1.000.'), { convencaoValor: 'total', entrada: 30000, total: 450000 });
});

test('(5) frase malformada ou valor fora de 50 mil a 50 milhões = descartado', () => {
  // total implausível na frase: convenção antiga continua sem total
  assert.deepEqual(grupos.decidirValorLanc(52500, 'Condições: entrada de R$ 52.500. O valor total é R$ 120.'), { convencaoValor: 'entrada', entrada: 52500, total: null });
  // total implausível na frase, convenção nova: cai no preço do CRM (que é o total)
  assert.deepEqual(grupos.decidirValorLanc(600000, 'Condições: entrada de R$ 40.000. O valor total é R$ 99.999.999.999.'), { convencaoValor: 'total', entrada: 40000, total: 600000 });
  // preço do CRM implausível como total na convenção nova: total some, nunca inventa
  assert.deepEqual(grupos.decidirValorLanc(90000000, 'Condições: entrada de R$ 40.000.'), { convencaoValor: 'total', entrada: 40000, total: null });
  // entrada malformada (sem número) = sem frase; sem marcador: v2 = 'desconhecida' (neutro)
  assert.deepEqual(grupos.decidirValorLanc(70000, 'Condições: entrada de R$ a combinar.'), { convencaoValor: 'desconhecida', entrada: null, total: null });
  // sem preço e sem frase
  assert.deepEqual(grupos.decidirValorLanc(null, ''), { convencaoValor: 'desconhecida', entrada: null, total: null });
  // diferença pequena (preço até 1,5 x entrada) = convenção antiga
  assert.equal(grupos.decidirValorLanc(60000, 'Condições: entrada de R$ 52.500.').convencaoValor, 'entrada');
  assert.equal(grupos.decidirValorLanc(60000, 'Condições: entrada de R$ 52.500.').entrada, 52500);
});

test('(5b) sem a frase de entrada, mas preço do CRM igual ao total da descrição = convenção nova; entrada desconhecida (null)', () => {
  assert.deepEqual(grupos.decidirValorLanc(876128, 'O valor total é R$ 876.128.'), { convencaoValor: 'total', entrada: null, total: 876128 });
});

test('(6) grupo misto: só a unidade de referência (menor preço) define a convenção', () => {
  // referência ainda na convenção antiga (52.500 = entrada da frase); outra unidade já regravada com o total (980.000)
  const g = grupos.montarGrupo('misto', [
    card({ codigo: 1, preco: 980000, quartos: 3, areaPrivativa: 90 }),
    card({ codigo: 2, preco: 52500, quartos: 2, areaPrivativa: 65 }),
    card({ codigo: 3, preco: 61000, quartos: 2, areaPrivativa: 65 }),
  ], { descricao: COND_ANTIGA });
  assert.equal(g.convencaoValor, 'entrada');
  assert.equal(g.entradaMin, 52500);
  assert.equal(g.totalMin, 525000);
  // a unidade regravada (980 mil) não pode aparecer como "Entrada": é implausível como entrada (>= 60% do total)
  const t3 = g.tipologias.find((t) => t.quartos === 3);
  assert.equal(t3.entradaMin, null);
  assert.equal(grupos.valorUnidade(g, 980000), null);
  assert.equal(grupos.valorUnidade(g, 61000), 61000);
  // referência já regravada (todas regravadas): convenção nova
  const n = grupos.montarGrupo('misto2', [card({ codigo: 1, preco: 980000 }), card({ codigo: 2, preco: 876128 })], { descricao: COND_NOVA });
  assert.equal(n.convencaoValor, 'total');
  assert.equal(grupos.valorUnidade(n, 980000), 980000);
});

test('ordem da lista continua pela menor ENTRADA real (a da regra), nas duas convenções', () => {
  const nova = grupos.montarGrupo('nova', [card({ codigo: 1, preco: 876128 })], { riLancamento: '1.111', descricao: COND_NOVA });
  const antiga = grupos.montarGrupo('antiga', [card({ codigo: 2, preco: 52500 })], { riLancamento: '2.222', descricao: COND_ANTIGA });
  assert.deepEqual(grupos.filtrarGrupos([antiga, nova], []).map((g) => g.slug), ['nova', 'antiga'], '29.900 antes de 52.500');
});

test('FAQ e schema: "menor entrada" só na convenção entrada; na total fala em "menor valor"', () => {
  const nova = { ...grupos.montarGrupo('nova', [card({ codigo: 1, preco: 876128 })], { empreendimentoNome: 'Novo', riLancamento: '1.111', descricao: COND_NOVA }), slugPublico: 'nova' };
  const faq = fcrm.faqGrupo(nova).map((p) => p.r).join(' ');
  assert.ok(faq.includes('A entrada começa em R$'), faq);
  assert.ok(!/menor entrada/.test(faq), faq);
  const s = fcrm.schemaGrupo(nova, { descricao: 'd' });
  const of = s['@graph'].find((x) => x['@type'] === 'AggregateOffer');
  assert.equal(of.lowPrice, 876128);
  assert.ok(of.additionalProperty.some((p) => p.name === 'Entrada a partir de' && p.value === 29900));
  assert.ok(!/menor entrada/.test(JSON.stringify(s)));
});

test('(7) contrato: nenhum "Entrada a partir de" fixo junto de valor que pode ser total', () => {
  const ficha = leitura('src/pages/lancamentos/ficha/[slug].astro');
  // tabela de tipologias e de apartamentos usam o rótulo da convenção, nunca o texto fixo
  assert.ok(/rotulosValor\(g\.convencaoValor\)/.test(ficha));
  assert.ok(!/<th scope="col">Entrada a partir de<\/th>/.test(ficha), 'cabeçalho da tipologia não pode ser fixo');
  assert.ok(!/<th scope="col">Entrada<\/th>/.test(ficha), 'cabeçalho da unidade não pode ser fixo');
  assert.ok(!/brl\(u\.preco\)/.test(ficha), 'preço da unidade passa por valorUnidade');
  assert.ok(!/t\.entradaMin !== null \? brl\(t\.entradaMin\)/.test(ficha), 'tipologia mostra o valor da convenção');
  // onde aparece "Entrada a partir de", o valor ao lado é a entrada da regra (g.entradaMin), nunca total/preço
  for (const rel of ['src/pages/lancamentos/ficha/[slug].astro', 'src/pages/lancamentos/index.astro', 'src/pages/index.astro', 'src/lib/lanc_ficha_crm.ts']) {
    for (const m of leitura(rel).matchAll(/ntrada a partir de[^\n]{0,80}?brl\(([^)]*)\)/g)) {
      assert.ok(!/total|preco/i.test(m[1]), `${rel}: ${m[0]}`);
    }
  }
  // na convenção total, nenhuma tipologia carrega entrada e o rótulo nunca é o de entrada
  const g = grupos.montarGrupo('novo', [card({ codigo: 1, preco: 876128 }), card({ codigo: 2, preco: 990000, quartos: 3 })], { descricao: COND_NOVA });
  assert.ok(g.tipologias.every((t) => t.entradaMin === null));
  assert.notEqual(grupos.rotulosValor(g.convencaoValor).tipologia, 'Entrada a partir de');
  assert.notEqual(grupos.rotulosValor(g.convencaoValor).unidade, 'Entrada');
});

// Revisão independente (28/11/2026): a entrada real de R$ 335.300 (panorama-21: total R$ 459.000) não pode virar "—":
// o teto da coluna Entrada é max(0,6 x total, 2 x entrada); a unidade já regravada com o total (R$ 470.000 contra entrada de 29.900) continua escondida.
test('teto da entrada: entrada alta real aparece; total regravado continua escondido', () => {
  const alta = 'Condições: entrada de R$ 335.300; 100 mensais de R$ 1.000,00. O valor anunciado é o da entrada. O valor total é R$ 459.000.';
  const g1 = grupos.montarGrupo('panorama', [card({ codigo: 1, preco: 335300 }), card({ codigo: 2, preco: 340000, quartos: 3 })], { descricao: [alta] });
  assert.equal(g1.convencaoValor, 'entrada');
  assert.equal(g1.entradaMin, 335300);
  assert.ok(g1.tipologias.every((t) => t.entradaMin !== null), 'nenhuma entrada real some');
  const baixa = 'Condições: entrada de R$ 29.900; 180 mensais de R$ 2.000,00. O valor anunciado é o da entrada. O valor total é R$ 600.000.';
  const g2 = grupos.montarGrupo('misto', [card({ codigo: 1, preco: 29900 }), card({ codigo: 2, preco: 470000, quartos: 3 })], { descricao: [baixa] });
  const t3 = g2.tipologias.find((t) => t.quartos === 3);
  assert.equal(t3?.entradaMin ?? null, null, 'total regravado (470.000) não aparece como entrada');
});
