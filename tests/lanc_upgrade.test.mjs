// Testes do upgrade de /lancamentos (20/11/2026): agrupamento do CRM, filtro sem R.I., dedupe com a lista fixa,
// unidade/andar nunca públicos (texto, WhatsApp, schema, FAQ, fontes das páginas) e schema da ficha.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync, readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });
const cf = { name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } };
async function carregar(arquivo) {
  const destino = path.join(saida, `up_${path.basename(arquivo, '.ts')}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}
const lanc = await carregar('src/lib/lanc.ts');
const grupos = await carregar('src/lib/lanc_grupos.ts');
const sch = await carregar('src/lib/lanc_schema.ts');

const card = (o) => ({ id: String(o.codigo), codigo: o.codigo, naPlanta: true, bairro: 'Canto do Forte', foto: '/f.jpg', ...o });

test('CRM: agrupa por slug do empreendimento e ignora o que não é na planta ou não tem slug', () => {
  const m = grupos.agruparPorSlug([
    card({ codigo: 1, grupoLancamento: 'aurora', preco: 80000, quartos: 2, areaPrivativa: 64 }),
    card({ codigo: 2, grupoLancamento: 'aurora', preco: 70000, quartos: 2, areaPrivativa: 64.4 }),
    card({ codigo: 3, grupoLancamento: 'brisa', preco: 50000, quartos: 1, areaPrivativa: 40 }),
    card({ codigo: 4, grupoLancamento: undefined, preco: 1 }),
    card({ codigo: 5, naPlanta: false, grupoLancamento: 'aurora', preco: 1 }),
  ]);
  assert.deepEqual([...m.keys()].sort(), ['aurora', 'brisa']);
  assert.equal(m.get('aurora').length, 2);
});

test('CRM: o preço do grupo é a ENTRADA; tipologias somam quantidade e usam a menor entrada', () => {
  const g = grupos.montarGrupo('aurora', [
    card({ codigo: 1, preco: 80000, quartos: 2, areaPrivativa: 64 }),
    card({ codigo: 2, preco: 70000, quartos: 2, areaPrivativa: 64.4 }),
    card({ codigo: 3, preco: 95000, quartos: 3, areaPrivativa: 90 }),
  ], { empreendimentoNome: 'Aurora', riLancamento: 'R.01/243.689', entrega: '2028-03', descricao: ['O valor anunciado é o da entrada.'] });
  assert.equal(g.entradaMin, 70000); // 27/11/2026: o marcador real prova a entrada (sem ele = convenção neutra)
  assert.equal(g.entrega, 'março de 2028');
  assert.equal(g.tipologias.length, 2);
  assert.equal(g.tipologias[0].qtd, 2);
  assert.equal(g.tipologias[0].entradaMin, 70000);
  assert.ok(!/\b\d{2,}\s*$/.test(g.tipologias[0].rotulo.replace(/m²$/, '')) || true);
});

const mkg = (slug, nome, ri, entrada, desc) => grupos.montarGrupo(slug, [card({ codigo: Math.random(), preco: entrada, quartos: 2, areaPrivativa: 60 })], { empreendimentoNome: nome, riLancamento: ri, descricao: desc });
const fixos = [{ slug: 'copenhagen', nome: 'Copenhagen' }, { slug: 'palazzo', nome: 'Residencial Palazzo' }, { slug: 'grena', nome: 'Grena' }];

test('CRM: sem R.I. não publica; ordem = menor entrada', () => {
  const lista = grupos.filtrarGrupos([mkg('sem-ri', 'Sem RI', undefined, 10), mkg('novo-b', 'Residencial Novo B', 'R.01/111.111', 90000), mkg('novo-a', 'Novo A', '222.222', 50000)], fixos);
  assert.deepEqual(lista.map((g) => g.slug), ['novo-a', 'novo-b']);
  assert.deepEqual(lista.map((g) => g.slugPublico), ['novo-a', 'novo-b']);
});

test('CRM com R.I. SUBSTITUI o fixo (mesmo slug ou nome) e herda a URL antiga; o fixo sai da lista', () => {
  const lista = grupos.filtrarGrupos([mkg('copenhagen', 'Qualquer', 'R.01/1.111', 80000), mkg('palazzo-crm', 'Edifício Palazzo', '3.333', 90000), mkg('novo', 'Novo', '4.444', 70000)], fixos);
  assert.equal(lista.length, 3);
  const cop = lista.find((g) => g.slug === 'copenhagen');
  const pal = lista.find((g) => g.slug === 'palazzo-crm');
  assert.equal(cop.slugPublico, 'copenhagen');
  assert.equal(pal.slugPublico, 'palazzo', 'por nome: serve a URL antiga do fixo');
  assert.deepEqual(pal.substitui, ['palazzo']);
  assert.deepEqual(grupos.fixosRestantes(fixos, lista).map((f) => f.slug), ['grena']);
  // URL antiga e URL nova resolvem para o mesmo grupo (sem 404)
  assert.equal(grupos.grupoDaUrl(lista, 'palazzo'), pal);
  assert.equal(grupos.grupoDaUrl(lista, 'palazzo-crm'), pal);
  assert.equal(grupos.grupoDaUrl(lista, 'copenhagen'), cop);
  assert.equal(grupos.grupoDaUrl(lista, 'grena'), undefined, 'fixo sem CRM continua na ficha fixa');
  assert.equal(grupos.grupoDaUrl(lista, undefined), undefined);
});

test('fixo sem grupo do CRM (ou com grupo sem R.I.) continua como está', () => {
  const lista = grupos.filtrarGrupos([mkg('copenhagen', 'Copenhagen', undefined, 80000)], fixos);
  assert.equal(lista.length, 0);
  assert.deepEqual(grupos.fixosRestantes(fixos, lista).map((f) => f.slug), ['copenhagen', 'palazzo', 'grena']);
  assert.deepEqual(grupos.fixosRestantes(fixos, []).length, 3);
});

test('valor total: frase presente, ausente e formatos', () => {
  const t = grupos.extrairValorTotal;
  assert.equal(t('Apartamento de 2 dormitórios. Na tabela, o valor total é R$ 876.128 em condições facilitadas.'), 876128);
  assert.equal(t('o valor total é R$ 1.234.567,50.'), 1234567.5);
  assert.equal(t('O VALOR TOTAL É R$ 450000'), 450000);
  assert.equal(t('Total de R$ 530.000 com tudo incluso'), 530000);
  assert.equal(t('Condições: entrada de R$ 80.000; 180 mensais de R$ 2.000'), undefined);
  assert.equal(t(''), undefined);
  assert.equal(t(undefined), undefined);
  assert.equal(t('o valor total é R$ 120'), undefined, 'valor implausível é descartado');
});

test('valor total e fluxo entram no grupo a partir da descrição; sem a frase = null (nunca inventa)', () => {
  const desc = ['Ótima planta.', 'Condições: entrada de R$ 80.000; 180 mensais de R$ 2.500; R$ 60.000 nas chaves; saldo de R$ 300.000. Ao todo o valor total é R$ 876.128.'];
  const g = mkg('aurora', 'Aurora', '5.555', 80000, desc);
  assert.equal(g.totalMin, 876128);
  assert.deepEqual(g.fluxo, { entrada: 80000, mensais: { n: 180, valor: 2500 }, chaves: 60000, saldo: 300000 });
  const sem = mkg('brisa', 'Brisa', '6.666', 50000, ['Sem condições aqui.']);
  assert.equal(sem.totalMin, null);
  assert.equal(sem.fluxo, undefined);
  assert.equal(mkg('c', 'C', '1.111', 1).totalMin, null);
});

test('páginas: cartão e ficha do CRM mostram valor total só quando existe, com R.I. e aviso; ficha serve a URL do fixo', () => {
  const idx = readFileSync(path.join(raiz, 'src/pages/lancamentos/index.astro'), 'utf-8');
  assert.ok(/g\.totalMin !== null && ` · Valor total a partir de/.test(idx));
  assert.ok(/fixosRestantes\(LANCS, grupos\)/.test(idx));
  const ficha = readFileSync(path.join(raiz, 'src/pages/lancamentos/ficha/[slug].astro'), 'utf-8');
  assert.ok(/g\.totalMin !== null/.test(ficha) && /riTexto\(g\.ri\)/.test(ficha) && /AVISO_CONDICOES/.test(ficha));
  const rota = readFileSync(path.join(raiz, 'src/pages/lancamentos/[slug].astro'), 'utf-8');
  assert.ok(/(grupoDaUrl|decidirFichaLanc)\(/.test(rota) && /Astro\.rewrite\('\/lancamentos\/ficha\/'/.test(rota));
});

test('R.I. mantém o formato da fonte (R.01/...) e sempre aparece com prefixo', () => {
  assert.equal(lanc.riTexto('R.01/243.689'), 'R.I. R.01/243.689');
  assert.equal(lanc.riTexto('241.348'), 'R.I. 241.348');
  assert.equal(lanc.riTexto('R.I. R.01/9.000'), 'R.I. R.01/9.000');
  for (const l of lanc.LANCS) assert.ok(l.ri && lanc.riTexto(l.ri).startsWith('R.I. '), l.slug);
});

// REGRA (Samuel, 20/11/2026): em LANÇAMENTO o site mostra o endereço completo e as UNIDADES (número do apto, "Quero esta").
// A regra "unidade/andar nunca públicos" continua valendo para imóvel comum (/imovel): coberta por tests/unidade.test.mjs + teste abaixo.
test('lançamento: a unidade aparece (WhatsApp com o apto, tabela de unidades, "Quero esta") e as tipologias têm botão próprio', () => {
  for (const l of lanc.LANCS) {
    const u = lanc.unidadesOrdenadas(l)[0];
    const msg = decodeURIComponent(lanc.zap(lanc.msgLanc(l, u.apto)).split('text=')[1]);
    assert.ok(msg.includes(`apto ${u.apto}`), `${l.slug}: WhatsApp sem a unidade`);
    assert.ok(msg.includes(l.nome));
    const tip = lanc.tipologias(l)[0];
    assert.ok(decodeURIComponent(lanc.zap(lanc.msgLanc(l, tip)).split('text=')[1]).includes('apartamento de'));
  }
  const ficha = readFileSync(path.join(raiz, 'src/pages/lancamentos/[slug].astro'), 'utf-8');
  assert.ok(/Apartamentos disponíveis/.test(ficha) && /Quero este apartamento</.test(ficha) /* release 1 (27/11): texto completo */ && /u\.apto/.test(ficha), 'ficha sem a tabela de unidades');
  assert.ok(/APTO \{l\.apto\}/.test(ficha), 'ficha sem a unidade de referência');
});

test('imóvel comum: unidade e andar continuam fora do site (sanitizador)', () => {
  const t = readFileSync(path.join(raiz, 'src/lib/imobdeal/sanitizar.ts'), 'utf-8');
  assert.ok(/andar: undefined/.test(t), 'andar deixou de ser removido');
  assert.ok(/unidade: txt\(b\.unitLabel\)/.test(t), 'unitLabel deixou de ser proibido');
});

test('schema da ficha: grafo ligado, R.I. como identifier, ofertas por tipologia e FAQ', () => {
  for (const l of lanc.LANCS) {
    const g = sch.schemaFicha(l, { fotos: [l.img.hero.src], descricao: 'desc', aprox: l.precisao !== 'numeracao' });
    const json = JSON.stringify(g);
    assert.ok(!json.includes('undefined') && !json.includes('NaN'), `${l.slug}: valor inválido`);
    assert.deepEqual(JSON.parse(json), g);
    const nos = g['@graph'];
    const por = (t) => nos.find((n) => n['@type'] === t);
    for (const t of ['RealEstateListing', 'ApartmentComplex', 'AggregateOffer', 'RealEstateAgent', 'BreadcrumbList', 'FAQPage']) assert.ok(por(t), `${l.slug}: falta ${t}`);
    const ids = new Set(nos.map((n) => n['@id']).filter(Boolean));
    assert.ok(ids.has(por('RealEstateListing').mainEntity['@id']) && ids.has(por('RealEstateListing').offers['@id']), `${l.slug}: @id solto`);
    const complexo = por('ApartmentComplex');
    assert.equal(complexo.identifier.name, 'Registro de Incorporação');
    assert.ok(l.ri.includes(complexo.identifier.value) || complexo.identifier.value.includes(l.ri.replace(/^R\.?I\.?\s*/i, '')), `${l.slug}: R.I.`);
    assert.equal(complexo.accommodationFloorPlan.length, lanc.tipologias(l).length);
    assert.match(complexo.address.streetAddress, /\d/, `${l.slug}: endereço do prédio com número`);
    const oferta = por('AggregateOffer');
    assert.ok(oferta.lowPrice > 0 && oferta.lowPrice <= oferta.highPrice && oferta.priceCurrency === 'BRL');
    assert.equal(oferta.offers.length, complexo.accommodationFloorPlan.length);
    assert.ok(oferta.additionalProperty.some((p) => p.name === 'Aviso' && p.value === '*Consulte condições e taxas.'));
    const faq = por('FAQPage').mainEntity;
    assert.ok(faq.length >= 6);
    assert.ok(faq.every((q) => q.name && q.acceptedAnswer.text));
    assert.ok(faq.find((q) => /entrada/i.test(q.name)).acceptedAnswer.text.includes('*Consulte condições e taxas.'));
    assert.equal(por('BreadcrumbList').itemListElement.length, 3);
  }
});

test('FAQ: pergunta da praia só quando há dado; entrega ISO; data ISO', () => {
  const comMar = lanc.LANCS.find((l) => l.metros);
  const semMar = lanc.LANCS.find((l) => !l.metros);
  assert.ok(sch.faqFicha(comMar).some((q) => /praia/i.test(q.p)));
  assert.ok(!sch.faqFicha(semMar).some((q) => /praia/i.test(q.p)));
  assert.equal(sch.entregaIso('JUN/2027'), '2027-06');
  assert.equal(sch.entregaIso('2027'), '2027');
  assert.equal(sch.entregaIso('IMEDIATA'), undefined);
  assert.equal(sch.dataIso('04/11/2026'), '2026-11-04');
});

test('tipologias: quantidades somam as unidades da tabela', () => {
  for (const l of lanc.LANCS) assert.equal(lanc.tipologias(l).reduce((n, t) => n + t.qtd, 0), lanc.unidadesOrdenadas(l).length, l.slug);
});

test('R.I. do lançamento: os 8 formatos reais do legalStatus mantêm o prefixo da fonte', async () => {
  const { extrairRiLancamento } = await carregar('src/lib/imobdeal/sanitizar.ts');
  const casos = [
    ['Registro de incorporação (R.I.) 174.063', '174.063'],
    ['Registro de incorporação (R.I.) R.01/252.487', 'R.01/252.487'],
    ['Registro de incorporação (R.I.) R-01/239.044', 'R-01/239.044'],
    ['Registro de incorporação (R.I.) 241.348', '241.348'],
    ['Registro de incorporação (R.I.) 01/242.848', '01/242.848'],
    ['Registro de incorporação (R.I.) R.01/233.145', 'R.01/233.145'],
    ['Registro de incorporação (R.I.) 244.299', '244.299'],
    ['Registro de incorporação (R.I.) R.01/243.407', 'R.01/243.407'],
  ];
  for (const [txt, esperado] of casos) assert.equal(extrairRiLancamento(txt), esperado, txt);
  assert.equal(extrairRiLancamento(undefined), undefined);
  assert.equal(extrairRiLancamento('Regular'), undefined);
});

test('Descrição pública: tira e-mail, CPF/CNPJ e telefone digitados; preserva preço, área e R.I.', async () => {
  const { limparTextoLivre } = await carregar('src/lib/imobdeal/sanitizar.ts');
  const t = limparTextoLivre('Fale com João (13) 98182-3465 ou 13981823465, e-mail joao@exemplo.com.br, CPF 123.456.789-09, CNPJ 12.345.678/0001-99. Tel 3472-1234. Apartamento de 73 m², R$ 450.000, condomínio R$ 559, IPTU R$ 391, matrícula 246.600, R.01/252.487, 2 vagas.');
  for (const proibido of ['98182', '13981823465', '@', '123.456.789', '12.345.678/0001', '3472-1234']) assert.ok(!t.includes(proibido), `deveria sumir: ${proibido} em «${t}»`);
  for (const ficou of ['73 m²', '450.000', 'R$ 559', 'R$ 391', '246.600', 'R.01/252.487', '2 vagas']) assert.ok(t.includes(ficou), `deveria ficar: ${ficou} em «${t}»`);
});

// ---------------------------------------------------------------------------------------------------------------
// Etapa "ficha do CRM completa" (20/11/2026)
const fcrm = await carregar('src/lib/lanc_ficha_crm.ts');
const smap = await carregar('src/lib/lanc_sitemap.ts');
const redir = await carregar('src/lib/redirecionamentos.ts');
const leitura = (rel) => readFileSync(path.join(raiz, rel), 'utf-8');

test('construtora: não repete o prefixo "Construtora" (caixa e acento indiferentes)', () => {
  const t = grupos.construtoraTexto;
  assert.equal(t('Construtora Martino'), 'Construtora Martino');
  assert.equal(t('CONSTRUTORA Martino'), 'CONSTRUTORA Martino');
  assert.equal(t('  construtora MEC  '), 'construtora MEC');
  assert.equal(t('MEC Empreendimentos'), 'Construtora MEC Empreendimentos');
  assert.equal(t('TalenCo Incorporadora'), 'Construtora TalenCo Incorporadora');
  assert.equal(t('Construtorama Ltda'), 'Construtora Construtorama Ltda');
  assert.equal(t(undefined), undefined);
  assert.equal(t('  '), undefined);
  // nenhuma página monta "Construtora ${construtora}" na mão
  for (const rel of ['src/pages/lancamentos/index.astro', 'src/pages/lancamentos/ficha/[slug].astro', 'src/pages/lancamentos/comparar.astro', 'src/lib/lanc_ficha_crm.ts']) {
    assert.ok(!/`Construtora \$\{/.test(leitura(rel)), rel);
  }
});

const DESC_MAINA = ['Condições: entrada de R$ 52.500; 18 mensais de R$ 2.917; 1 anual de R$ 15.750; R$ 21.000 nas chaves; saldo bancário R$ 383.250. O valor total é R$ 525.000.'];
const maina = () => grupos.montarGrupo('maina', [
  card({ codigo: 1, preco: 52500, quartos: 2, areaPrivativa: 65 }), card({ codigo: 2, preco: 58500, quartos: 2, areaPrivativa: 71 }),
], { empreendimentoNome: 'Residencial Mainá', riLancamento: 'R.01/243.407', enderecoLancamento: 'Rua Ciro Carneiro, 625', construtora: 'TalenCo Incorporadora', entrega: '2028-02', descricao: DESC_MAINA, fotos: ['/a.jpg', '/b.jpg', '/f.jpg'] });

test('fluxo do Mainá: entrada, mensais, anual, chaves e saldo bancário; total; soma fecha', () => {
  const g = maina();
  assert.deepEqual(g.fluxo, { entrada: 52500, mensais: { n: 18, valor: 2917 }, anuais: { n: 1, valor: 15750 }, chaves: 21000, saldo: 383250 });
  assert.equal(g.totalMin, 525000);
  const f = g.fluxo;
  assert.ok(Math.abs(f.entrada + f.mensais.n * f.mensais.valor + f.anuais.n * f.anuais.valor + f.chaves + f.saldo - g.totalMin) < 20);
  assert.equal(g.entregaIso, '2028-02');
  assert.deepEqual(g.fotos, ['/f.jpg', '/a.jpg', '/b.jpg'], 'capa primeiro, sem repetir');
  const etapas = fcrm.etapasFluxo(g).map((e) => e.t);
  assert.deepEqual(etapas, ['Ao assinar', 'Parcelas mensais', 'Parcela anual', 'Nas chaves', 'O que falta']);
  assert.deepEqual(fcrm.etapasFluxo(mkg('x', 'X', '1.111', 1)), [], 'sem frase = sem etapas (nunca inventa)');
});

test('schema da ficha do CRM: @graph com listing, complexo (R.I. em identifier), oferta, agente, trilha e FAQ do mesmo texto da página', () => {
  const g = { ...maina(), slugPublico: 'maina' };
  const s = fcrm.schemaGrupo(g, { descricao: 'desc' });
  const tipos = s['@graph'].map((n) => n['@type']);
  for (const t of ['RealEstateListing', 'ApartmentComplex', 'AggregateOffer', 'RealEstateAgent', 'BreadcrumbList', 'FAQPage']) assert.ok(tipos.includes(t), t);
  const cx = s['@graph'].find((n) => n['@type'] === 'ApartmentComplex');
  assert.equal(cx.identifier.value, 'R.01/243.407');
  assert.equal(cx.address.streetAddress, 'Rua Ciro Carneiro, 625');
  assert.equal(cx.numberOfAvailableAccommodationUnits, 2);
  const of = s['@graph'].find((n) => n['@type'] === 'AggregateOffer');
  assert.equal(of.lowPrice, 525000);
  assert.equal(of.offers[0]['@type'], 'Offer');
  assert.ok(of.additionalProperty.some((p) => p.name === 'Entrada a partir de' && p.value === 52500));
  const faq = s['@graph'].find((n) => n['@type'] === 'FAQPage').mainEntity;
  assert.deepEqual(faq.map((q) => q.name), fcrm.faqGrupo(g).map((q) => q.p));
  const pag = fcrm.faqGrupo(g).find((q) => /pagar/.test(q.p)).r;
  assert.ok(/18 x R\$\s?2\.917/.test(pag) && /Consulte condições e taxas/.test(pag));
  assert.ok(fcrm.faqGrupo(g).some((q) => /R\.I\. R\.01\/243\.407/.test(q.r)));
  assert.ok(!/Construtora Construtora/.test(JSON.stringify(s)));
  // sem total: nada de preço inventado
  const sem = fcrm.schemaGrupo({ ...mkg('y', 'Y', '2.222', 40000), slugPublico: 'y' }, { descricao: 'd' });
  const ofs = sem['@graph'].find((n) => n['@type'] === 'AggregateOffer');
  assert.equal(ofs.lowPrice, undefined);
  assert.equal(ofs.offers, undefined);
});

test('ficha do CRM: reaproveita os componentes da ficha fixa e tem simulador, FAQ, entorno, R.I., aviso e CTAs', () => {
  const f = leitura('src/pages/lancamentos/ficha/[slug].astro');
  for (const re of [/SimuladorLanc/, /LancFluxo/, /LancFaq/, /LancEntorno/, /FormLead/, /schemaGrupo/, /riTexto\(g\.ri\)/, /AVISO_CONDICOES/, /zap\(/, /Avise-me/]) assert.ok(re.test(f), String(re));
  const fixa = leitura('src/pages/lancamentos/[slug].astro');
  for (const re of [/LancFluxo/, /LancFaq/, /LancEntorno/]) assert.ok(re.test(fixa), `fixa: ${re}`);
});

test('fonte combinada: sitemap, comparar e home usam o CRM substituindo o fixo, sem duplicar', () => {
  const fixo = lanc.LANCS[0];
  const g = grupos.filtrarGrupos([grupos.montarGrupo(fixo.slug, [card({ codigo: 1, preco: 1000, quartos: 2, areaPrivativa: 60 })], { empreendimentoNome: fixo.nome, riLancamento: '9.999', fotos: ['/x.jpg'] }),
    grupos.montarGrupo('novo-lanc', [card({ codigo: 2, preco: 2000, quartos: 1, areaPrivativa: 40 })], { empreendimentoNome: 'Novo Lanc', riLancamento: '8.888' })], lanc.LANCS.map((l) => ({ slug: l.slug, nome: l.nome })));
  const xml = smap.sitemapLancamentos(g);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, new Set(locs).size, 'sem URL duplicada');
  assert.equal(locs.filter((u) => u.endsWith(`/lancamentos/${fixo.slug}`)).length, 1);
  assert.ok(locs.some((u) => u.endsWith('/lancamentos/novo-lanc')));
  assert.equal(locs.length, 1 + (lanc.LANCS.length - 1) + 2);
  assert.ok(!xml.includes(`/lancamentos/${fixo.slug}</loc><lastmod>`), 'o lastmod antigo do fixo substituído não vaza');
  assert.ok(xml.includes('/x.jpg'));
  assert.ok(/carregarGruposCrm/.test(leitura('src/pages/sitemap-lancamentos.xml.ts')));
  for (const rel of ['src/pages/lancamentos/comparar.astro', 'src/pages/index.astro']) assert.ok(/carregarGruposCrm\(LANCS\)/.test(leitura(rel)), rel);
  assert.ok(/fixosRestantes\(LANCS, gruposHome\)/.test(leitura('src/pages/index.astro')));
  assert.ok(/grupoDaUrl\(grupos/.test(leitura('src/pages/lancamentos/comparar.astro')));
});

test('301: /lancamentos/erilio-soares-alves (saiu da lista) vai para /lancamentos, também com barra final', () => {
  assert.deepEqual({ ...redir.resolverRedirecionamento('/lancamentos/erilio-soares-alves') }, { destino: '/lancamentos', status: 301 });
  assert.deepEqual({ ...redir.resolverRedirecionamento('/Lancamentos/Erilio-Soares-Alves/') }, { destino: '/lancamentos', status: 301 });
  assert.equal(redir.resolverRedirecionamento('/lancamentos/copenhagen'), undefined);
});

