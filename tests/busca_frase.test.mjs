// Busca por frase sem I.A. (auditoria 09/11, item V) e texto do aviso "sem resultado" (item U).
// Rodar: npm test. Mesmo empacotamento do unidade.test.mjs (esbuild que já vem com o Vite).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });

async function carregar(arquivo) {
  const destino = path.join(saida, `frase_${path.basename(arquivo, '.ts')}.mjs`);
  await build({
    entryPoints: [path.join(raiz, arquivo)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: destino,
    logLevel: 'error',
    plugins: [{ name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } }],
    define: { 'import.meta.env.DEV': 'false' },
  });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}

const bf = await carregar('src/lib/busca_frase.ts');
const filtros = await carregar('src/lib/filtros.ts');
const lead = await carregar('src/lib/lead.ts');
const entrega = await carregar('src/lib/entrega_lead.ts');

const F = (texto) => bf.interpretarFrase(texto).filtros;

// [frase, filtros esperados (deepEqual)]
const CASOS = [
  ['apto 2 dorm frente mar até 500 mil no Forte', { tipo: 'apartamento', quartos: 2, mar: 'frente', max: 500000, bairro: 'canto-do-forte' }],
  ['Apartamento 2 quartos frente mar até 500 mil no Canto do Forte', { tipo: 'apartamento', quartos: 2, mar: 'frente', max: 500000, bairro: 'canto-do-forte' }],
  ['APTO 3 DORMITÓRIOS VISTA MAR', { tipo: 'apartamento', quartos: 3, mar: 'vista' }],
  ['kitnet até 200k', { tipo: 'kitnet', max: 200000 }],
  ['kitnet na Guilhermina até R$ 250.000', { tipo: 'kitnet', bairro: 'guilhermina', max: 250000 }],
  ['apartamento ate meio milhão', { tipo: 'apartamento', max: 500000 }],
  ['casa acima de 1 milhão', { tipo: 'casa', min: 1000000 }],
  ['cobertura até 1,5 mi', { tipo: 'cobertura', max: 1500000 }],
  ['cobertura até um milhão e meio', { tipo: 'cobertura', max: 1500000 }],
  ['apto entre 300 e 450 mil', { tipo: 'apartamento', min: 300000, max: 450000 }],
  ['de 300 mil a 450 mil na Ocian', { min: 300000, max: 450000, bairro: 'cidade-ocian' }],
  ['entre 800 mil e 1,2 milhão', { min: 800000, max: 1200000 }],
  ['entre 800 e 1,2 milhão', { min: 800000, max: 1200000 }],
  ['300-450 mil boqueirão', { min: 300000, max: 450000, bairro: 'boqueirao' }],
  ['a partir de 400 mil', { min: 400000 }],
  ['apartamento 400 mil aviação', { tipo: 'apartamento', max: 400000, bairro: 'aviacao' }],
  ['dois quartos na Tupi', { quartos: 2, bairro: 'vila-tupi' }],
  ['2q vila mirim', { quartos: 2, bairro: 'vila-mirim' }],
  ['nova mirim 2 quartos', { quartos: 2, bairro: 'nova-mirim' }],
  ['caiçara frente mar', { mar: 'frente', bairro: 'vila-caicara' }],
  ['Maracanã ou Real', { bairro: 'maracana,jardim-real' }],
  ['solemar ou flórida até 300 mil', { bairro: 'solemar,florida', max: 300000 }],
  ['3 quartos 2 suítes 2 vagas', { quartos: 3, suites: 2, vagas: 2 }],
  ['apto com suíte e vaga', { tipo: 'apartamento', vagas: 1, caract: 'suite' }],
  ['com piscina e varanda gourmet', { caract: 'varanda-gourmet,piscina' }],
  ['sacada gourmet guilhermina', { bairro: 'guilhermina', caract: 'varanda-gourmet' }],
  ['mobiliado frente mar', { mar: 'frente', caract: 'mobiliado' }],
  ['semi-mobiliado', { caract: 'semi-mobiliado' }],
  ['prédio com elevador e piscina', { caract: 'piscina,elevador' }],
  ['sem elevador', {}],
  ['aceita pet', { caract: 'pet' }],
  ['aceita permuta e financiamento', { caract: 'permuta,financiamento' }],
  ['não aceita pet', {}],
  ['aluguel até 3 mil', { negocio: 'alugar', max: 3000 }],
  ['alugar apto 2 quartos até 2500', { negocio: 'alugar', tipo: 'apartamento', quartos: 2, max: 2500 }],
  ['comprar kitnet vista mar', { negocio: 'comprar', tipo: 'kitnet', mar: 'vista' }],
  ['quadra da praia 1 dormitório', { quartos: 1, caract: 'quadra-mar' }],
  ['apto 2 dorm a 80 metros da praia', { tipo: 'apartamento', quartos: 2 }],
  ['acima de 70m²', { amin: 70 }],
  ['apartamento 60 m2', { tipo: 'apartamento', amin: 60 }],
  ['pé na areia', { mar: 'frente' }],
  ['frente para o mar com churrasqueira', { mar: 'frente', caract: 'churrasqueira' }],
  ['casa com piscina em Praia Grande', { tipo: 'casa', caract: 'piscina' }],
  ['apto ou kitnet frente mar', { tipo: 'apartamento,kitnet', mar: 'frente' }],
  ['Sítio do Campo', { bairro: 'sitio-do-campo' }],
  ['casa em condomínio', { tipo: 'casa-em-condominio' }],
  ['academia salão de festas playground', { caract: 'salao-festas,academia,playground' }],
  ['na planta', { caract: 'na-planta' }],
  ['quarto e sala no boqueirão', { quartos: 1, bairro: 'boqueirao' }],
  ['4 ou mais quartos', { quartos: 4 }],
  ['R$ 350.000', { max: 350000 }],
];

// Frases que NÃO devem virar filtro (continuam como busca por texto).
const SEM_FILTRO = ['oi', 'quero falar com o corretor', 'edifício atlântico', 'imóveis', 'Praia Grande', 'perto da praia', 'barato', 'asdf qwerty', '', '   ', 'até 2', 'melhor oportunidade'];

for (const [frase, esperado] of CASOS) {
  test(`frase: "${frase}"`, () => {
    assert.deepEqual(F(frase), esperado);
  });
}

test('frases sem nada reconhecível não geram filtro', () => {
  for (const frase of SEM_FILTRO) assert.deepEqual(F(frase), {}, frase);
});

test('Entendi: rótulos legíveis na ordem certa', () => {
  const r = bf.interpretarFrase('apto 2 dorm frente mar até 500 mil no Forte');
  assert.deepEqual(r.entendi, ['Apartamento', '2+ quartos', 'frente mar', 'até R$ 500 mil', 'Canto do Forte']);
  assert.deepEqual(bf.interpretarFrase('entre 800 mil e 1,2 milhão').entendi, ['R$ 800 mil a R$ 1,2 mi']);
  assert.deepEqual(bf.interpretarFrase('aluguel até 2500').entendi, ['para alugar', 'até R$ 2.500']);
});

test('código do imóvel não é frase', () => {
  for (const q of ['1068', 'cód 1068', 'Código: 1068', '#1068', 'ref 1068']) assert.equal(bf.codigoDaBusca(q), 1068, q);
  assert.equal(bf.codigoDaBusca('2 quartos'), undefined);
  const f = filtros.lerFiltros(new URLSearchParams('q=1068'));
  assert.equal(bf.aplicarFrase(f).frase, undefined);
  assert.equal(bf.aplicarFrase(f).filtros.q, '1068');
});

test('aplicarFrase junta com os filtros da URL e limpa o q', () => {
  const f = filtros.lerFiltros(new URLSearchParams('q=2 quartos frente mar no forte&bairro=guilhermina&caract=piscina&quartos=1'));
  const { filtros: g, frase } = bf.aplicarFrase(f);
  assert.ok(frase);
  assert.equal(g.q, '');
  assert.equal(g.quartos, 2); // a frase vence o número
  assert.equal(g.mar, 'frente');
  assert.equal(g.bairro, 'guilhermina,canto-do-forte'); // listas somam (OU)
  assert.equal(g.caract, 'piscina');
  // frase sem nada reconhecível: mantém busca por texto
  const t = filtros.lerFiltros(new URLSearchParams('q=edificio atlantico'));
  assert.equal(bf.aplicarFrase(t).filtros.q, 'edificio atlantico');
});

test('aplicarFrase + aplicarFiltros filtra de verdade', () => {
  const base = { titulo: 'x', categoriaRotulo: 'Apartamento', venda: true, aluguel: false, frenteMar: false, vistaMar: false, quadraMar: false, mobiliado: false, semiMobiliado: false, decorado: false, naPlanta: false, aceitaPermuta: false, aceitaFinanciamento: false, aceitaParcelamento: false, aceitaPet: false, criadoEm: '2026-01-01' };
  const imoveis = [
    { ...base, codigo: 1, bairro: 'Canto do Forte', quartos: 2, preco: 480000, frenteMar: true, vistaMar: true },
    { ...base, codigo: 2, bairro: 'Canto do Forte', quartos: 2, preco: 650000, frenteMar: true, vistaMar: true },
    { ...base, codigo: 3, bairro: 'Guilhermina', quartos: 2, preco: 400000, frenteMar: true },
    { ...base, codigo: 4, bairro: 'Canto do Forte', quartos: 1, preco: 300000, frenteMar: true, categoriaRotulo: 'Kitnet' },
  ];
  const f = filtros.lerFiltros(new URLSearchParams('q=apto 2 dorm frente mar até 500 mil no Forte'));
  assert.deepEqual(filtros.aplicarFiltros(imoveis, bf.aplicarFrase(f).filtros).map((i) => i.codigo), [1]);
});

test('removerItem tira só aquele item', () => {
  const f = filtros.lerFiltros(new URLSearchParams('tipo=apartamento,kitnet&bairro=guilhermina&min=1&max=500000&quartos=2&mar=frente&caract=piscina,elevador'));
  assert.deepEqual(bf.removerItem(f, { campo: 'tipo', valor: 'kitnet', rotulo: 'Kitnet' }), { tipo: 'apartamento' });
  assert.deepEqual(bf.removerItem(f, { campo: 'caract', valor: 'piscina', rotulo: 'Piscina' }), { caract: 'elevador' });
  assert.deepEqual(bf.removerItem(f, { campo: 'preco', rotulo: '' }), { min: 0, max: 0 });
  assert.deepEqual(bf.removerItem(f, { campo: 'quartos', rotulo: '' }), { quartos: 0 });
  assert.deepEqual(bf.removerItem(f, { campo: 'mar', rotulo: '' }), { mar: '' });
});

test('aviso sem resultado: descrição legível e mensagem pronta (U)', () => {
  const f = filtros.lerFiltros(new URLSearchParams('tipo=apartamento&quartos=2&mar=frente&max=500000&bairro=solemar&caract=piscina'));
  const d = bf.descreverFiltros(f);
  assert.deepEqual(d, ['Apartamento', '2+ quartos', 'frente mar', 'até R$ 500 mil', 'Solemar', 'Piscina']);
  assert.match(bf.mensagemAvisoBusca(d), /ainda não tem: Apartamento · 2\+ quartos · frente mar · até R\$ 500 mil · Solemar · Piscina\. Me avise/);
  assert.match(bf.mensagemAvisoBusca([]), /Me avise quando entrar/);
});

test('lead "aviso-busca" leva a busca até o e-mail e o ImobDeal', () => {
  const v = lead.validarLead({ nome: 'Ana Teste', telefone: '(13) 99876-5432', contexto: 'aviso-busca', busca: 'Apartamento · 2+ quartos · <b>frente mar</b>', mensagem: '', t: '1' }, 10_000);
  assert.equal(v.ok, true);
  assert.equal(v.lead.contexto, 'aviso-busca');
  assert.equal(v.lead.busca, 'Apartamento · 2+ quartos · bfrente mar/b');
  const corpo = entrega.corpoWebhook(v.lead, undefined, new Date('2026-11-09T12:00:00Z'));
  assert.match(corpo.mensagem, /\[Busca sem resultado: Apartamento · 2\+ quartos/);
  assert.equal(corpo.busca, v.lead.busca);
  assert.match(entrega.corpoImobdeal(v.lead, undefined).message, /Busca sem resultado/);
  assert.match(entrega.montarEmail(v.lead, undefined, false).texto, /Busca sem resultado: Apartamento/);
  // outro formulário não carrega o campo
  const outro = lead.validarLead({ nome: 'Ana Teste', telefone: '(13) 99876-5432', contexto: 'contato', busca: 'x', t: '1' }, 10_000);
  assert.equal(outro.lead.busca, undefined);
});
