// Testes de unidade (node --test). Empacota os módulos TS com o esbuild que já vem com o Vite (sem dependência nova).
// Rodar: npm test   (precisa de dev-data/portal.json e dev-data/detalhes.json — baixados por dev-data/baixar_amostra.py)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });

async function carregar(arquivo) {
  const destino = path.join(saida, `${path.basename(arquivo, '.ts')}.mjs`);
  await build({
    entryPoints: [path.join(raiz, arquivo)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: destino,
    logLevel: 'error',
    // config.ts importa 'cloudflare:workers' (só existe no runtime da Cloudflare): substitui por um env vazio.
    plugins: [{ name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } }],
    define: { 'import.meta.env.DEV': 'false' },
  });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}

const san = await carregar('src/lib/imobdeal/sanitizar.ts');
const filtros = await carregar('src/lib/filtros.ts');
const lead = await carregar('src/lib/lead.ts');

const temAmostra = existsSync(path.join(raiz, 'dev-data', 'detalhes.json'));
const portal = temAmostra ? JSON.parse(readFileSync(path.join(raiz, 'dev-data', 'portal.json'), 'utf-8')) : null;
const detalhes = temAmostra ? JSON.parse(readFileSync(path.join(raiz, 'dev-data', 'detalhes.json'), 'utf-8')) : null;

const CAMPOS_PROIBIDOS = ['street', 'streetNumber', 'zipCode', 'latitude', 'longitude', 'unitLabel', 'complement', 'address', 'addressLink', 'captorPhone', 'captorName', 'ownerOrigin', 'externalCode', 'captor', 'responsible', 'creator', 'sharedLink'];

function chaves(o, acc = new Set()) {
  if (Array.isArray(o)) o.forEach((x) => chaves(x, acc));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { acc.add(k); chaves(v, acc); }
  return acc;
}

test('limparTextoLivre remove rua citada na descrição e mantém bairro', () => {
  const t = san.limparTextoLivre('Apartamento no Edifício X, na Rua Chile, na Guilhermina, em Praia Grande.', { rua: 'Rua Chile', numero: '437' });
  assert.equal(t, 'Apartamento no Edifício X, na Guilhermina, em Praia Grande.');
});

test('limparTextoLivre remove avenida com número, CEP, unidade e "nº"', () => {
  const t = san.limparTextoLivre('Fica na Avenida Presidente Castelo Branco, 4304, Apto 308, CEP 11702-705, nº 12, na Aviação.');
  for (const proibido of ['Castelo', '4304', 'Apto 308', '11702', 'nº 12']) assert.ok(!t.includes(proibido), `${proibido} em: ${t}`);
  assert.ok(t.includes('Aviação'));
});

test('limparTextoLivre não estraga título legítimo', () => {
  assert.equal(san.limparTextoLivre('Casa 3 dormitórios com piscina, Canto do Forte'), 'Casa 3 dormitórios com piscina, Canto do Forte');
  assert.equal(san.limparTextoLivre('Apartamento 2 quartos, a 80 metros da praia'), 'Apartamento 2 quartos, a 80 metros da praia');
});

test('card: lista de permitidos (sem unitLabel/externalCode) e corretor = realtors[realtorIndex]', () => {
  const p = san.sanitizarPortal(
    {
      buildings: [{ id: 'a1', code: 10, propertyName: 'Apto teste', unitLabel: 'Apto 99', externalCode: 'X', realtorIndex: 1, value: '100000', forSale: true }],
      realtors: [{ name: 'Primeiro' }, { name: 'Segundo', whatsappNumber: '5513999990000' }],
      ownersInfo: [{ name: 'Dono' }],
    },
    'teste',
  );
  assert.equal(p.imoveis[0].corretor.nome, 'Segundo');
  assert.equal(p.imoveis[0].corretor.whatsapp, '5513999990000');
  const ks = chaves(p);
  for (const c of CAMPOS_PROIBIDOS) assert.ok(!ks.has(c), `campo ${c} vazou`);
});

test('hidePriceOnSite / priceOnRequest → sob consulta, sem preço', () => {
  const p = san.sanitizarPortal({ buildings: [{ id: 'b', code: 2, forSale: true, hidePriceOnSite: true, value: null, priceOnRequest: true }] }, 't');
  assert.equal(p.imoveis[0].preco, null);
  assert.equal(p.imoveis[0].sobConsulta, true);
});

test('tolera campos omitidos e branding/locations/emphasis ausentes', () => {
  const p = san.sanitizarPortal({ buildings: [{ id: 'c', code: 3 }] }, 't');
  assert.equal(p.imoveis.length, 1);
  assert.deepEqual(p.destaquesIds, []);
  assert.deepEqual(p.bairros, []);
  assert.equal(p.imoveis[0].corretor.nome, 'Samuel Laupp');
  assert.equal(san.sanitizarPortal(null, 't').imoveis.length, 0);
});

test('urlSegura bloqueia javascript: e http:', () => {
  assert.equal(san.urlSegura('javascript:alert(1)'), undefined);
  assert.equal(san.urlSegura('http://x.com/a.jpg'), undefined);
  assert.ok(san.urlSegura('https://imagedelivery.net/a/b/public'));
});

test('AMOSTRA REAL: os 8 detalhes sanitizados não têm campo nem texto de endereço', { skip: !temAmostra }, () => {
  const p = san.sanitizarPortal(portal, 'local');
  assert.equal(p.imoveis.length, 8);
  for (const card of p.imoveis) {
    const bruto = detalhes[card.id];
    const d = san.sanitizarDetalhe(bruto, card);
    const ks = chaves(d);
    for (const c of CAMPOS_PROIBIDOS) assert.ok(!ks.has(c), `${card.codigo}: campo ${c} vazou`);
    const json = JSON.stringify(d);
    const rua = String(bruto.street ?? '').replace(/^(Rua|Avenida)\s+(dos\s+)?/i, '');
    assert.ok(!json.includes(rua), `${card.codigo}: rua "${rua}" vazou`);
    assert.ok(!json.includes(String(bruto.zipCode)), `${card.codigo}: CEP vazou`);
    assert.ok(!json.includes(String(bruto.unitLabel)), `${card.codigo}: unidade vazou`);
    assert.ok(!new RegExp(`\\b${bruto.streetNumber}\\b`).test(d.descricao.join(' ')), `${card.codigo}: número vazou`);
  }
});

test('filtros: query string validada e filtro em memória', () => {
  const f = filtros.lerFiltros(new URLSearchParams('tipo=Kitnet&quartos=9&max=300.000&mar=xx&pagina=-3&ordem=hack'));
  assert.equal(f.tipo, 'kitnet');
  assert.equal(f.quartos, 5);
  assert.equal(f.max, 300000);
  assert.equal(f.mar, '');
  assert.equal(f.pagina, 1);
  assert.equal(f.ordem, 'recentes');
  const imoveis = [
    { codigo: 1, titulo: 'A', categoriaRotulo: 'Kitnet', bairro: 'Boqueirão', quartos: 1, venda: true, aluguel: false, preco: 280000, precoAluguel: null, vistaMar: false, frenteMar: false },
    { codigo: 2, titulo: 'B', categoriaRotulo: 'Apartamento', bairro: 'Aviação', quartos: 2, venda: true, aluguel: false, preco: 390000, precoAluguel: null, vistaMar: true, frenteMar: true },
    { codigo: 3, titulo: 'C', categoriaRotulo: 'Apartamento', bairro: 'Aviação', quartos: 2, venda: true, aluguel: false, preco: null, precoAluguel: null, vistaMar: true, frenteMar: false, sobConsulta: true },
  ];
  assert.deepEqual(filtros.aplicarFiltros(imoveis, filtros.lerFiltros(new URLSearchParams('mar=frente'))).map((i) => i.codigo), [2]);
  assert.deepEqual(filtros.aplicarFiltros(imoveis, filtros.lerFiltros(new URLSearchParams('bairro=aviacao&max=500000'))).map((i) => i.codigo), [2]);
  // 10/11/2026: lançamento na planta só aparece com o filtro "Na planta" (não polui a lista dos prontos).
  const comPlanta = [...imoveis, { codigo: 4, titulo: 'D', categoriaRotulo: 'Apartamento', bairro: 'Guilhermina', quartos: 2, venda: true, aluguel: false, preco: 525000, precoAluguel: null, vistaMar: false, frenteMar: false, naPlanta: true }];
  assert.ok(!filtros.aplicarFiltros(comPlanta, filtros.lerFiltros(new URLSearchParams(''))).some((i) => i.codigo === 4));
  assert.deepEqual(filtros.aplicarFiltros(comPlanta, filtros.lerFiltros(new URLSearchParams('caract=na-planta'))).map((i) => i.codigo), [4]);
  assert.equal(filtros.contarCaracteristicas(comPlanta, filtros.lerFiltros(new URLSearchParams(''))).get('na-planta'), 1);
  assert.equal(filtros.paginar([...Array(45).keys()], 3).itens.length, 5); // 11/11: 20 por página
});

test('lead: valida telefone, isca e tempo mínimo', () => {
  const agora = 1_000_000_000_000;
  const base = { nome: 'Maria Silva', telefone: '(13) 99123-4567', codigo: '1058', t: String(agora - 10_000) };
  const ok = lead.validarLead(base, agora);
  assert.equal(ok.ok, true);
  assert.equal(ok.lead.telefone, '5513991234567');
  assert.equal(lead.validarLead({ ...base, telefone: '123' }, agora).ok, false);
  assert.equal(lead.validarLead({ ...base, site: 'http://spam' }, agora).robo, true);
  assert.equal(lead.validarLead({ ...base, t: String(agora - 500) }, agora).robo, true);
  assert.equal(lead.validarLead({ ...base, email: 'x@' }, agora).ok, false);
});

// ---------------------------------------------------------------- integração 06/11
const redir = await carregar('src/lib/redirecionamentos.ts');
const seo = await carregar('src/lib/seo.ts');
const entrega = await carregar('src/lib/entrega_lead.ts');

test('BUG 1067: remover "Rua Íris" não apaga "Edifício Iris"', () => {
  const t = 'Apartamento com vista para o mar no Edifício Iris, na Rua Íris, na Vila Balneária, a 200 m da praia.';
  const r = san.limparTextoLivre(t, { rua: 'Rua Íris' });
  assert.ok(r.includes('Edifício Iris'), r);
  assert.ok(!/Rua\s+[IÍ]ris/i.test(r), r);
  assert.ok(r.includes('na Vila Balneária'), r);
});

test('Edifício Brisamar continua; "na Rua Chile" sai', () => {
  const t = 'Lindo apartamento no Edifício Brisamar, na Rua Chile, na Guilhermina.';
  const r = san.limparTextoLivre(t, { rua: 'Rua Chile' });
  assert.equal(r, 'Lindo apartamento no Edifício Brisamar, na Guilhermina.');
});

test('rua citada só com preposição + número também sai ("na Chile, 120")', () => {
  const r = san.limparTextoLivre('Prédio na Chile, 120, perto da praia.', { rua: 'Rua Chile' });
  assert.ok(!/Chile/.test(r) && !/120/.test(r), r);
});

test('lead: código opcional, origem só com chaves permitidas', () => {
  const agora = 1_000_000_000_000;
  const v = lead.validarLead({ nome: 'Ana', telefone: '13991234567', t: String(agora - 10_000), contexto: 'bairro:guilhermina', origem: JSON.stringify({ utm_source: 'google', utm_medium: 'cpc', gclid: 'abc', hack: '<script>' }) }, agora);
  assert.equal(v.ok, true);
  assert.equal(v.lead.codigo, undefined);
  assert.equal(v.lead.contexto, 'bairro:guilhermina');
  assert.deepEqual(v.lead.origem, { utm_source: 'google', utm_medium: 'cpc', gclid: 'abc' });
  assert.match(lead.resumoOrigem(v.lead.origem), /google\/cpc · gclid abc/);
  assert.equal(lead.validarLead({ nome: 'Ana', telefone: '13991234567', codigo: 'x' }, agora).ok, false);
});

test('e-mail do lead escapa HTML e corpo do ImobDeal leva origem na mensagem', () => {
  const l = { nome: 'Zé <b>', telefone: '5513991234567', mensagem: 'Oi <script>', contexto: 'imovel', origem: { utm_source: 'ig' } };
  const im = { id: 'abc', codigo: 1066, titulo: 'Apto', url: 'https://laupp.com.br/imovel/1066-apto' };
  const e = entrega.montarEmail(l, im, true);
  assert.ok(e.assunto.startsWith('[TESTE]'));
  assert.ok(!e.html.includes('<script>') && !e.html.includes('Zé <b>'));
  const c = entrega.corpoImobdeal(l, im);
  assert.equal(c.buildingId, 'abc');
  assert.match(c.message, /\[Origem: Instagram Orgânico · ig\/\?/);
});

test('301: tabela do Tecimob e padrões, sempre 1 salto', () => {
  assert.equal(redir.resolverRedirecionamento('/o-que-fazer-guilhermina-praia-grande').destino, '/blog/morar-na-guilhermina-em-praia-grande');
  assert.equal(redir.resolverRedirecionamento('/imovel/apartamento-a-venda-no-bairro-tupi-em-praia-grande-sp/99999').destino, '/bairro/vila-tupi');
  assert.equal(redir.resolverRedirecionamento('/imovel/casa-a-venda-no-bairro-centro-em-guarulhos-sp/1').destino, '/imoveis');
  // Blog publicado (Integrador 2): post antigo sem equivalente → 301 para /blog (nunca 302 para a home).
  assert.deepEqual(redir.resolverRedirecionamento('/postagem/qualquer'), { destino: '/blog', status: 301 });
  assert.deepEqual(redir.resolverRedirecionamento('/postagem/guia-itbi-praia-grande-quanto-custa'), { destino: '/blog/itbi-praia-grande', status: 301 });
  assert.deepEqual(redir.resolverRedirecionamento('/itbi-praia-grande-quanto-custa'), { destino: '/blog/itbi-praia-grande', status: 301 });
  assert.deepEqual(redir.resolverRedirecionamento('/residencial-riviera-palace-maracana-praia-grande'), { destino: '/predio/residencial-riviera-palace-maracana', status: 301 });
  assert.equal(redir.resolverRedirecionamento('/imovel/1066-apartamento'), undefined); // URL do site novo
  assert.equal(redir.resolverRedirecionamento('/bairro/guilhermina'), undefined);
});

test('301 bloco 1 SEO (404 do Search Console): bairro sem "em-", link curto, laboratório = 410, nunca a home', () => {
  const r = (c) => redir.resolverRedirecionamento(c);
  assert.equal(r('/imovel/apartamento-a-venda-no-bairro-boqueirao-praia-grande-sp/123').destino, '/bairro/boqueirao');
  assert.equal(r('/imovel/sobrado-a-venda-no-bairro-balneario-maracana-em-praia-grande-sp/9').destino, '/bairro/maracana');
  assert.equal(r('/imovel/apartamento-a-venda-no-bairro-vila-guilhermina-em-praia-grande-sp/9').destino, '/bairro/guilhermina');
  assert.equal(r('/imovel/apartamento-a-venda-no-bairro-vila-caicara-em-praia-grande-sp').destino, '/bairro/vila-caicara'); // sem código
  assert.equal(r('/imovel/apartamento-para-alugar-em-praia-grande-sp/999999999').destino, '/imoveis/aluguel');
  assert.equal(r('/imovel/apartamento-a-venda-em-praia-grande-sp/999999999').destino, '/imoveis/apartamento');
  assert.equal(r('/imovel/a/999999999').destino, '/imoveis'); // ref desconhecido
  assert.equal(r('/imovel/').destino, '/imoveis');
  assert.deepEqual(r('/laboratorio-hotsite-total-a'), { destino: '', status: 410 });
  assert.deepEqual(r('/laboratorio-hotsite-'), { destino: '', status: 410 });
  assert.equal(r('/rest/v1/leads_hotsite').status, 410);
  assert.equal(r('/condominio-vila-paraiso.-vila-caicara-praia-grande').destino, '/bairro/vila-caicara');
  assert.equal(r('/condominio-ed.verde-mar-canto-do-forte-praia-grande').destino, '/bairro/canto-do-forte');
  assert.equal(r('/condominio-sem-bairro-praia-grande').destino, '/predios');
  assert.equal(r('/aboutUs').destino, '/sobre');
  assert.equal(r('/contactUs').destino, '/contato');
  assert.equal(r('/comprar/imoveis/praia-grande-sp+praia-grande-sp-aviacao').destino, '/bairro/aviacao');
  for (const c of ['/imovel/a/1', '/condominio-x-praia-grande', '/imovel/casa-a-venda-em-praia-grande-sp/1']) assert.notEqual(r(c).destino, '/');
});

test('título do imóvel termina no bairro + Praia Grande e cabe em 60', () => {
  const t = seo.tituloImovel({ categoriaRotulo: 'Apartamento', quartos: 2, frenteMar: true, vistaMar: true, mobiliado: true, bairro: 'Canto do Forte', cidade: 'Praia Grande', codigo: 1068 });
  assert.ok(t.length <= 60, t);
  assert.match(t, /no Canto do Forte, Praia Grande/);
});

test('webhook da roleta: chaves PT/EN, building_id, origem e sem IP/CPF', () => {
  const l = { nome: 'Ana', telefone: '5513990000001', mensagem: 'Oi', contexto: 'imovel', origem: { utm_source: 'google', utm_medium: 'organic', entrada: '/imovel/1066-x' } };
  const im = { id: '1E7ZkY1', codigo: 1066, titulo: 'Apto', url: 'https://laupp.com.br/imovel/1066-x' };
  const c = entrega.corpoWebhook(l, im, new Date('2026-11-06T13:00:00Z'));
  assert.equal(c.nome, 'Ana'); assert.equal(c.name, 'Ana'); assert.equal(c.phone, '13990000001'); assert.equal(c.telefone, '13990000001');
  assert.equal(c.building_id, '1E7ZkY1'); assert.equal(c.utm_source, 'google'); assert.equal(c.formulario, 'imovel');
  assert.equal(c.source, 'Google Orgânico'); assert.equal(c.data_envio, '2026-11-06T13:00:00.000Z');
  assert.ok(!('ip' in c) && !('cpf' in c) && !('email' in c));
});

const slugMod = await carregar('src/lib/slug_imovel.ts');
const predMod = await carregar('src/lib/predios.ts');
const bairrosMod = await carregar('src/lib/bairros.ts');

test('slug do imóvel: até 8 palavras e sempre termina no bairro (B4)', () => {
  const a = slugMod.slugImovel({ categoriaRotulo: 'Apartamento', quartos: 2, frenteMar: true, vistaMar: true, mobiliado: true, bairro: 'Canto do Forte' });
  assert.equal(a, 'apartamento-2-quartos-frente-mar-canto-do-forte');
  assert.ok(a.split('-').length <= 8);
  const k = slugMod.slugImovel({ categoriaRotulo: 'Kitnet', quartos: 1, bairro: 'Vila Caiçara' });
  assert.equal(k, 'kitnet-vila-caicara');
  assert.match(slugMod.slugImovel({ categoriaRotulo: 'Casa em condomínio', quartos: 3, vistaMar: true, bairro: 'Jardim Imperador' }), /jardim-imperador$/);
  assert.equal(slugMod.slugImovel({ categoriaRotulo: 'Apartamento', quartos: 2 }), 'apartamento-2-quartos-praia-grande');
});

test('descrição do imóvel por campos: 140–160 e sem reticências (B11)', () => {
  const d = seo.descricaoImovel({ categoriaRotulo: 'Apartamento', quartos: 2, suites: 1, vagas: 1, areaPrivativa: 67, frenteMar: false, vistaMar: true, mobiliado: true, bairro: 'Aviação', cidade: 'Praia Grande', codigo: 1061, venda: true }, 'R$ 485.000');
  assert.ok(d.length >= 140 && d.length <= 160, `${d.length}: ${d}`);
  assert.ok(!d.includes('…'));
});

test('prédios: 30 do site antigo + 3 hotsites + 4 dos hotsites Tecimob (10/11), só nome e bairro (sem rua/número) e casamento pelo nome', () => {
  assert.equal(predMod.PREDIOS.length, 45);
  assert.equal(predMod.PREDIOS.filter((p) => p.hotsite).length, 3);
  for (const p of predMod.PREDIOS) {
    assert.ok(bairrosMod.bairroFixo(p.bairro), `bairro desconhecido: ${p.slug}`);
    assert.ok(!/\b(rua|avenida|av\.?)\b|\d{3,}/i.test(`${p.nome} ${p.slug}`), `endereço no prédio: ${p.slug}`);
    assert.ok(p.bairroConfirmadoEm || p.slug.endsWith(p.bairro.split('-').pop()), `slug sem bairro: ${p.slug}`);
  }
  const riviera = predMod.predioPorSlug('residencial-riviera-palace-maracana');
  assert.ok(predMod.citaPredio('Apartamento no Residencial Riviera Palace, Maracanã', riviera));
  assert.ok(!predMod.citaPredio('Apartamento com vista para a Riviera', riviera));
});

test('bairro sem imóvel: indexável se tiver texto próprio (orla); sem texto e sem imóvel = noindex (B3, auditoria 09/11)', () => {
  assert.equal(bairrosMod.bairroIndexavel(bairrosMod.bairroFixo('vila-tupi'), 0), true);
  assert.equal(bairrosMod.bairroIndexavel(bairrosMod.bairroFixo('vila-tupi'), 1), true);
  assert.equal(bairrosMod.bairroIndexavel(bairrosMod.bairroFixo('vila-assuncao'), 0), false);
});

test('limparTextoLivre não deixa "Fica e tem" depois de tirar a rua (auditoria 09/11, item Q)', () => {
  assert.equal(san.limparTextoLivre('Pertinho da praia. Fica na Rua Chile, 437, e tem 53 m² de área útil.', { rua: 'Rua Chile' }), 'Pertinho da praia. Tem 53 m² de área útil.');
  assert.ok(!/Fica\s*[.,e]/.test(san.limparTextoLivre('Bom. Fica na Rua Chile.', { rua: 'Rua Chile' })));
});

test('título com marca: post/prédio não recebe "fotos e preços"', () => {
  assert.ok(!seo.tituloComMarca('ITBI em Praia Grande: alíquota e guia').includes('fotos'));
  assert.ok(seo.tituloComMarca('Imóveis em Praia Grande').includes('fotos e preços'));
});

test('limparTextoLivre remove avenidas citadas no plural e em minúscula (1066, 06/11) sem apagar "rua interna"', () => {
  const t = san.limparTextoLivre('Perto de tudo, com acesso fácil às avenidas Kennedy e Castelo Branco. O condomínio tem rua interna.');
  assert.ok(!/Castelo|Kennedy/.test(t), t);
  assert.ok(t.includes('rua interna'), t);
});

// ---------- robots.txt v5: validador mínimo no padrão do Google (grupo do robô mais específico; regra mais longa vence; empate = Allow)
const robots = await carregar('src/pages/robots.txt.ts');
function permitido(txt, agente, caminho) {
  const grupos = [];
  let atual = null;
  for (const l of txt.split('\n').map((x) => x.trim())) {
    const m = /^(user-agent|allow|disallow):\s*(.*)$/i.exec(l);
    if (!m) { if (l === '') atual = atual && atual.regras.length ? null : atual; continue; }
    const [, campo, valor] = m;
    if (campo.toLowerCase() === 'user-agent') { if (!atual || atual.regras.length) { atual = { agentes: [], regras: [] }; grupos.push(atual); } atual.agentes.push(valor.toLowerCase()); }
    else if (atual) atual.regras.push({ tipo: campo.toLowerCase(), padrao: valor });
  }
  const g = grupos.find((x) => x.agentes.includes(agente.toLowerCase())) ?? grupos.find((x) => x.agentes.includes('*'));
  if (!g) return true;
  const casa = (padrao) => { const fim = padrao.endsWith('$'); const partes = (fim ? padrao.slice(0, -1) : padrao).split('*'); let pos = 0; for (let k = 0; k < partes.length; k++) { const p = partes[k]; if (k === 0) { if (!caminho.startsWith(p)) return false; pos = p.length; } else { const ix = caminho.indexOf(p, pos); if (ix < 0) return false; pos = ix + p.length; } } return !fim || pos === caminho.length; };
  let melhor = null;
  for (const r of g.regras) if (r.padrao && casa(r.padrao) && (!melhor || r.padrao.length > melhor.padrao.length || (r.padrao.length === melhor.padrao.length && r.tipo === 'allow'))) melhor = r;
  return !melhor || melhor.tipo === 'allow';
}
test('robots v5: Google e buscadores de IA liberados; treino, API, área do cliente e parâmetros bloqueados', () => {
  const t = robots.montarRobots({ extendidos: true, bloquearTreino: true });
  for (const [a, c, esperado] of [
    ['Googlebot', '/imovel/1067-apartamento', true], ['Googlebot', '/imoveis?pagina=2', true], ['Googlebot', '/imoveis?ordem=menor-preco', false],
    ['Googlebot', '/api/lead', false], ['Googlebot', '/area-do-cliente', false], ['Googlebot', '/_astro/x.css', true], ['Googlebot', '/?utm_source=x', false],
    ['OAI-SearchBot', '/bairro/aviacao', true], ['PerplexityBot', '/blog/itbi', true], ['Google-Extended', '/', true],
    ['GPTBot', '/', false], ['CCBot', '/imoveis', false], ['MJ12bot', '/', false], ['Bingbot', '/favoritos', false],
  ]) assert.equal(permitido(t, a, c), esperado, `${a} ${c}`);
  assert.match(t, /Sitemap: https:\/\/laupp\.com\.br\/sitemap\.xml/);
  const semTreino = robots.montarRobots({ extendidos: false, bloquearTreino: false });
  assert.equal(permitido(semTreino, 'GPTBot', '/imoveis'), true);
  assert.equal(permitido(semTreino, 'Google-Extended', '/'), false);
});

const indexnow = await carregar('src/lib/indexnow.ts');
test('IndexNow: avisa imóvel novo, removido e com preço alterado (e as listas do bairro)', () => {
  const antes = { 1: { p: 100, u: 'https://laupp.com.br/imovel/1', b: 'aviacao' }, 2: { p: 200, u: 'https://laupp.com.br/imovel/2', b: '' } };
  const agora = { 1: { p: 90, u: 'https://laupp.com.br/imovel/1', b: 'aviacao' }, 3: { p: 300, u: 'https://laupp.com.br/imovel/3', b: '' } };
  const urls = indexnow.diferencas(antes, agora);
  for (const u of ['https://laupp.com.br/imovel/1', 'https://laupp.com.br/imovel/2', 'https://laupp.com.br/imovel/3', 'https://laupp.com.br/bairro/aviacao', 'https://laupp.com.br/imoveis']) assert.ok(urls.includes(u), u);
  assert.deepEqual(indexnow.diferencas(antes, antes), []);
});

test('prédio raso (menos de 3 fatos, sem hotsite) = noindex e fora do sitemap; fatos sem endereço', async () => {
  const { PREDIOS, PREDIOS_INDEXAVEIS, predioIndexavel } = predMod;
  for (const p of PREDIOS) {
    const esperado = p.hotsite ? p.hotsite.noindex !== true : (p.fatos?.length ?? 0) >= 3;
    assert.equal(predioIndexavel(p), esperado, p.slug);
    for (const f of p.fatos ?? []) assert.doesNotMatch(f, /\b(rua|avenida|av\.|cep)\b|\d{5}-?\d{3}|n[ºo°]\s*\d/i, `${p.slug}: ${f}`);
    assert.match(p.atualizado ?? '', /^\d{4}-\d{2}-\d{2}$/, `${p.slug} sem data de atualização`);
  }
  const sm = (await carregar('src/lib/sitemaps.ts')).sitemapPredios();
  assert.equal((sm.match(/<url>/g) ?? []).length, PREDIOS_INDEXAVEIS.length);
  assert.equal((sm.match(/<lastmod>/g) ?? []).length, PREDIOS_INDEXAVEIS.length);
  for (const p of PREDIOS.filter((x) => !predioIndexavel(x))) assert.ok(!sm.includes(`/predio/${p.slug}<`), p.slug);
});

test('título do imóvel não repete o de outro publicado (1064 × 1068): área, senão código', () => {
  const a = { categoriaRotulo: 'Apartamento', quartos: 2, frenteMar: false, vistaMar: false, mobiliado: true, bairro: 'Canto do Forte', cidade: 'Praia Grande', codigo: 1064, areaPrivativa: 68 };
  const b = { ...a, codigo: 1068, areaPrivativa: 75 };
  const ta = seo.tituloImovelUnico(a, [a, b]);
  const tb = seo.tituloImovelUnico(b, [a, b]);
  assert.notEqual(ta, tb);
  assert.ok(ta.length <= 60 && tb.length <= 60, `${ta} | ${tb}`);
  const c = { ...a, codigo: 1070, areaPrivativa: 68 };
  assert.match(seo.tituloImovelUnico(c, [a, c]), /Cód\. 1070/);
  assert.equal(seo.tituloImovelUnico(a, [a]), seo.tituloImovel(a)); // sem colisão, nada muda
});

test('trava do site: imóvel Vendido ou Indisponível no ImobDeal não aparece, nem como destaque', () => {
  const p = san.sanitizarPortal(
    {
      buildings: [
        { id: 'disp', code: 10, status: 'AVAILABLE', forSale: true, value: 500000 },
        { id: 'res', code: 11, status: 'RESERVED', forSale: true, value: 500000 },
        { id: 'vend', code: 12, status: 'SOLD', forSale: true, value: 500000 },
        { id: 'indisp', code: 13, status: 'unavailable', forSale: true, value: 500000 },
        { id: 'pt', code: 14, status: 'Vendido', forSale: true, value: 500000 },
        { id: 'sem', code: 15, forSale: true, value: 500000 },
      ],
      buildingsEmphasis: ['vend', 'disp'],
    },
    't',
  );
  assert.deepEqual(p.imoveis.map((i) => i.id).sort(), ['disp', 'res', 'sem']);
  assert.deepEqual(p.destaquesIds, ['disp']);
});

// 09/11: bug "Condomínio de $ 380" (R\. sem barra dupla apagava "R$ 654") e regra absoluta: andar nunca no site.
test('limparTextoLivre mantém valores em reais (R$ não é "R." de rua)', () => {
  const t = san.limparTextoLivre('Condomínio de R$ 654 e IPTU de R$ 380 por mês.');
  assert.match(t, /Condomínio de R\$ 654/);
  assert.match(t, /IPTU de R\$ 380/);
  assert.equal(san.limparTextoLivre('Fica na R. Chile, 437, na Guilhermina.').includes('Chile'), false);
});

test('limparTextoLivre remove o andar (regra absoluta: nunca mostrar andar)', () => {
  for (const frase of ['Apartamento no 8º andar, vista mar.', 'Unidade no 3° andar com sacada.', 'Fica no andar 7.', 'Lindo, no sétimo andar.', 'No 12 pavimento.']) {
    const t = san.limparTextoLivre(frase);
    assert.equal(/andar|pavimento/i.test(t), false, `sobrou andar em: ${t}`);
  }
  assert.equal(san.limparTextoLivre('Vista mar, frente para a praia.'), 'Vista mar, frente para a praia.');
});

test('características: "piscina" e "Piscina" viram uma só, com o nome oficial (maiúscula)', () => {
  assert.deepEqual(
    san.caracteristicasUnicas(['piscina', 'Elevador', 'Piscina', 'salão de festas', 'Salao de Festas', 'wifi']),
    ['Piscina', 'Elevador', 'Salao de Festas', 'wifi'],
  );
});

test('características: acento e espaço extra não criam duplicado', () => {
  assert.deepEqual(san.caracteristicasUnicas(['área gourmet', ' Área  Gourmet ', 'Área Gourmet']), ['Área Gourmet']);
});

// ---------- SEO local (agente SEO local, 09/11/2026)
const colecoesMod = await carregar('src/lib/colecoes.ts');
const arredoresMod = await carregar('src/lib/arredores.ts');

test('SEO local: coleção do bairro igual ao bairro inteiro aponta canonical para /bairro/x e sai das únicas', () => {
  const doBairro = [
    { id: 'a', codigo: 1, titulo: 'A', categoriaRotulo: 'Apartamento', categoria: 'APARTMENT', bairro: 'Boqueirão', quartos: 2, venda: true, aluguel: false, preco: 400000, precoAluguel: null, vistaMar: false, frenteMar: false },
    { id: 'b', codigo: 2, titulo: 'B', categoriaRotulo: 'Apartamento', categoria: 'APARTMENT', bairro: 'Boqueirão', quartos: 2, venda: true, aluguel: false, preco: 450000, precoAluguel: null, vistaMar: true, frenteMar: false },
    { id: 'c', codigo: 3, titulo: 'C', categoriaRotulo: 'Apartamento', categoria: 'APARTMENT', bairro: 'Boqueirão', quartos: 3, venda: true, aluguel: false, preco: 500000, precoAluguel: null, vistaMar: true, frenteMar: true },
  ];
  const ap = colecoesMod.colecaoPorSlug('apartamento');
  const total = filtros.aplicarFiltros(doBairro, { ...filtros.lerFiltros(new URLSearchParams()), ...ap.filtro }).length;
  if (total === doBairro.length) assert.equal(colecoesMod.canonicaNoBairro(ap, doBairro, 'boqueirao'), '/bairro/boqueirao');
  const unicas = colecoesMod.colecoesUnicasDoBairro(doBairro, 'boqueirao', 1).map((x) => x.colecao.slug);
  for (const s of unicas) assert.equal(colecoesMod.canonicaNoBairro(colecoesMod.colecaoPorSlug(s), doBairro, 'boqueirao'), undefined, s);
});

test('SEO local: arredores pré-calculados com fonte OSM, sem coordenada de lugar e distâncias plausíveis', () => {
  const todos = arredoresMod.todosArredores();
  assert.ok(todos.length >= 1, 'arredores_bairros.json vazio');
  for (const a of todos) {
    assert.ok(bairrosMod.bairroFixo(a.slug)?.orla, `bairro fora da orla: ${a.slug}`);
    assert.ok(a.distancia_orla_m >= 0 && a.distancia_orla_m < 3000, `${a.slug}: ${a.distancia_orla_m}`);
    for (const c of Object.values(a.categorias)) {
      for (const i of c.itens) {
        assert.ok(i.nome && i.distancia_m <= c.raio_m, `${a.slug}: ${i.nome}`);
        assert.equal('lat' in i || 'lon' in i, false);
      }
    }
  }
  assert.equal(arredoresMod.distanciaTexto(250), '250 m');
  assert.equal(arredoresMod.distanciaTexto(1240), '1,2 km');
  assert.match(arredoresMod.FONTE_OSM, /OpenStreetMap \(ODbL\)/);
});

test('SEO local: os 12 bairros da orla (inclusive os 7 do menu que estavam com noindex) são indexáveis e vão ao sitemap', async () => {
  const sm = (await carregar('src/lib/sitemaps.ts'));
  const xml = sm.sitemapBairros({ imoveis: [], bairros: [], corretoresDaImobiliaria: [] });
  for (const s of ['boqueirao', 'vila-tupi', 'cidade-ocian', 'vila-mirim', 'jardim-real', 'florida', 'solemar']) {
    assert.equal(bairrosMod.bairroIndexavel(bairrosMod.bairroFixo(s), 0), true, s);
    assert.match(xml, new RegExp(`/bairro/${s}<`), s);
  }
  assert.match(sm.sitemapPaginas({ imoveis: [], bairros: [], corretoresDaImobiliaria: [] }), /\/mapa-de-praia-grande</);
});

test('limparTextoLivre tira o nome do prédio (complemento) junto com a preposição, sem deixar "no," solto', () => {
  const t = san.limparTextoLivre('Apartamento no Edifício Mar Azul, no bairro Guilhermina, em Praia Grande.', { complemento: 'Edifício Mar Azul' });
  assert.equal(t.includes('Mar Azul'), false);
  assert.match(t, /^Apartamento, no bairro Guilhermina, em Praia Grande\./);
  const u = san.limparTextoLivre('Cobertura no Mar Azul com vista.', { complemento: 'Mar Azul' });
  assert.equal(u, 'Cobertura com vista.');
});
