// Lead direto ao Imob8 (flag LEAD_IMOB8): testes PUROS, sem rede (node --test tests/lead_imob8.test.mjs).
// Segue o padrão de tests/meta_capi.test.mjs: bundle com esbuild, plugin cf para cloudflare:workers, fetch falso
// e env vindo de globalThis.__LAUPP_ENV. Nada aqui chama o Imob8 nem usa segredo real.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });
const cf = { name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } };

async function carregar(arquivo) {
  const destino = path.join(saida, `${path.basename(arquivo, '.ts')}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}

const entrega = await carregar('src/lib/entrega_lead.ts');
const cfgMod = await carregar('src/lib/config.ts');

const URL_IMOB8 = 'https://imob8.exemplo.com/p/api/site/laupp/interesse';

function lead(extra = {}) {
  return {
    nome: 'Maria Teste',
    telefone: '5513999990000',
    email: 'maria.teste@exemplo.com',
    mensagem: 'Quero visitar este imóvel.',
    codigo: 123,
    contexto: 'imovel',
    origem: {
      utm_source: 'instagram',
      utm_medium: 'paid',
      utm_campaign: 'pg-verao',
      utm_term: 'apto praia',
      utm_content: 'video1',
      gclid: 'gclid-teste',
      fbclid: 'fbclid-teste',
      referrer: 'https://www.instagram.com/',
      entrada: '/imovel/123',
    },
    ...extra,
  };
}

const imovel = { id: 'id-teste', codigo: 123, titulo: 'Apto Teste', url: 'https://laupp.com.br/imovel/123', bairro: 'Guilhermina' };

const fetchOriginal = globalThis.fetch;
let chamadas;
function falsoFetch(resposta) {
  chamadas = [];
  globalThis.fetch = async (url, init) => {
    chamadas.push({ url: String(url), init });
    if (resposta instanceof Error) throw resposta;
    return resposta;
  };
}

beforeEach(() => {
  chamadas = [];
  globalThis.__LAUPP_ENV = {};
  falsoFetch({ ok: true, status: 201 });
});
afterEach(() => {
  globalThis.fetch = fetchOriginal;
  delete globalThis.__LAUPP_ENV;
});

test('config: sem as variáveis, leadImob8 é falso, leadDryRun é verdadeiro e imob8LeadUrl é vazio', () => {
  const c = cfgMod.config();
  assert.equal(c.leadImob8, false);
  assert.equal(c.leadDryRun, true);
  assert.equal(c.imob8LeadUrl, '');
  globalThis.__LAUPP_ENV = { LEAD_IMOB8: '1', IMOB8_LEAD_URL: URL_IMOB8 };
  const c2 = cfgMod.config();
  assert.equal(c2.leadImob8, true);
  assert.equal(c2.imob8LeadUrl, URL_IMOB8);
});

test('corpoImob8: mapeia nome, telefone nacional, e-mail, código, origem, formulário, página e UTMs', () => {
  const corpo = entrega.corpoImob8(lead(), imovel);
  assert.equal(corpo.name, 'Maria Teste');
  assert.equal(corpo.phone, '13999990000'); // nacional, sem o 55
  assert.equal(corpo.email, 'maria.teste@exemplo.com');
  assert.equal(corpo.propertyCode, '123');
  assert.equal(corpo.origem, 'site');
  assert.equal(corpo.formulario, 'imovel');
  assert.equal(corpo.pagina, 'https://laupp.com.br/imovel/123');
  assert.equal(corpo.utm_source, 'instagram');
  assert.equal(corpo.utm_medium, 'paid');
  assert.equal(corpo.utm_campaign, 'pg-verao');
  assert.equal(corpo.utm_term, 'apto praia');
  assert.equal(corpo.utm_content, 'video1');
  assert.equal(corpo.gclid, 'gclid-teste');
  assert.equal(corpo.fbclid, 'fbclid-teste');
  assert.equal(corpo.referrer, 'https://www.instagram.com/');
  assert.ok(corpo.message.startsWith('Quero visitar este imóvel.'));
  assert.ok(corpo.message.includes('[Site laupp.com.br · https://laupp.com.br/imovel/123]'));
  assert.ok(corpo.message.includes('[Origem:'));
});

test('corpoImob8: sem e-mail e sem imóvel, omite os campos e usa a página de entrada', () => {
  const corpo = entrega.corpoImob8(lead({ email: undefined }), undefined);
  assert.ok(!('email' in corpo));
  assert.ok(!('propertyCode' in corpo));
  assert.equal(corpo.pagina, 'https://laupp.com.br/imovel/123'); // entrada da origem
});

test('corpoImob8: com captação, leva os campos dela e a observação legível', () => {
  const corpo = entrega.corpoImob8(
    lead({ contexto: 'captacao:venda', captacao: { tipo_imovel: 'apartamento', quartos: '2', bairro_interesse: 'Guilhermina' } }),
    undefined,
  );
  assert.equal(corpo.tipo_imovel, 'apartamento');
  assert.equal(corpo.quartos, '2');
  assert.equal(corpo.bairro_interesse, 'Guilhermina');
  assert.ok(String(corpo.observacao).includes('apartamento'));
});

test('chaveIdempotenciaImob8: estável no mesmo dia/telefone/imóvel e diferente noutro telefone', async () => {
  const manha = new Date('2026-12-15T08:00:00Z');
  const noite = new Date('2026-12-15T23:59:59Z');
  const a = await entrega.chaveIdempotenciaImob8(lead(), imovel, manha);
  const b = await entrega.chaveIdempotenciaImob8(lead(), imovel, noite);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(a, b);
  const outroTel = await entrega.chaveIdempotenciaImob8(lead({ telefone: '5513988880000' }), imovel, manha);
  assert.notEqual(a, outroTel);
  const outroDia = await entrega.chaveIdempotenciaImob8(lead(), imovel, new Date('2026-12-16T08:00:00Z'));
  assert.notEqual(a, outroDia);
  const semImovel = await entrega.chaveIdempotenciaImob8(lead({ contexto: 'contato' }), undefined, manha);
  const semImovel2 = await entrega.chaveIdempotenciaImob8(lead({ contexto: 'contato' }), undefined, noite);
  assert.equal(semImovel, semImovel2);
});

test('enviarAoImob8: com a flag desligada devolve false e NÃO chama a rede', async () => {
  globalThis.__LAUPP_ENV = { IMOB8_LEAD_URL: URL_IMOB8 };
  assert.equal(await entrega.enviarAoImob8(lead(), imovel), false);
  assert.equal(chamadas.length, 0);
});

test('enviarAoImob8: com URL inválida devolve false e NÃO chama a rede', async () => {
  for (const urlInvalida of ['', 'http://imob8.exemplo.com/p/api/site/laupp/interesse', 'https://imob8.exemplo.com/outro/caminho', 'lixo']) {
    globalThis.__LAUPP_ENV = { LEAD_IMOB8: '1', IMOB8_LEAD_URL: urlInvalida };
    assert.equal(await entrega.enviarAoImob8(lead(), imovel), false, `URL: ${urlInvalida}`);
  }
  assert.equal(chamadas.length, 0);
});

test('enviarAoImob8: com flag e URL válidas faz 1 POST com Idempotency-Key e devolve true (201)', async () => {
  globalThis.__LAUPP_ENV = { LEAD_IMOB8: '1', IMOB8_LEAD_URL: URL_IMOB8 };
  assert.equal(await entrega.enviarAoImob8(lead(), imovel), true);
  assert.equal(chamadas.length, 1);
  const { url, init } = chamadas[0];
  assert.equal(url, URL_IMOB8);
  assert.equal(init.method, 'POST');
  assert.match(init.headers['Idempotency-Key'], /^[0-9a-f]{32}$/);
  const corpo = JSON.parse(init.body);
  assert.equal(corpo.propertyCode, '123');
  assert.equal(corpo.phone, '13999990000');
});

test('enviarAoImob8: erro de rede devolve false e NUNCA lança (não derruba o lead)', async () => {
  globalThis.__LAUPP_ENV = { LEAD_IMOB8: '1', IMOB8_LEAD_URL: URL_IMOB8 };
  falsoFetch(new Error('rede fora'));
  assert.equal(await entrega.enviarAoImob8(lead(), imovel), false);
});
