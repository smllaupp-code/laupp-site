// API de Conversões da Meta (src/lib/meta_capi.ts): testes PUROS, sem rede (node --test tests/meta_capi.test.mjs).
// Criado em 03/12/2026 (Sistemas). O fetch é trocado por um falso e o env vem de globalThis.__LAUPP_ENV; o token abaixo é
// FALSO. Nada aqui chama a Meta nem usa segredo real.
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

const capi = await carregar('src/lib/meta_capi.ts');

const PIXEL = '1234567890123456';
const TOKEN_FALSO = 'TOKEN_FALSO_SO_PARA_TESTE';
const CONSENTE = `laupp_consentimento=${encodeURIComponent(JSON.stringify({ categories: ['necessarios', 'anuncios'] }))}; _fbp=fb.1.111.222; _fbc=fb.1.333.abc`;
const SEM_ANUNCIOS = `laupp_consentimento=${encodeURIComponent(JSON.stringify({ categories: ['necessarios'] }))}; _fbp=fb.1.111.222`;

function lead(extra = {}) {
  return { eventoId: 'abcd1234-ef56-7890-abcd-ef1234567890', urlPagina: 'https://laupp.com.br/imovel/123', ip: '203.0.113.7', navegador: 'Mozilla/5.0 (teste)', cookies: CONSENTE, codigo: 123, contexto: 'imovel:123', ...extra };
}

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
  globalThis.__LAUPP_ENV = { META_PIXEL_ID: PIXEL, META_CAPI_TOKEN: TOKEN_FALSO };
  falsoFetch({ ok: true });
});
afterEach(() => {
  globalThis.fetch = fetchOriginal;
  delete globalThis.__LAUPP_ENV;
});

test('aceitouAnuncios: só com a categoria "anuncios" no cookie de consentimento', () => {
  assert.equal(capi.aceitouAnuncios(CONSENTE), true);
  assert.equal(capi.aceitouAnuncios(SEM_ANUNCIOS), false);
  assert.equal(capi.aceitouAnuncios(''), false);
  assert.equal(capi.aceitouAnuncios('outro=1'), false);
  assert.equal(capi.aceitouAnuncios('laupp_consentimento=%7Bquebrado'), false, 'JSON quebrado não consente');
  assert.equal(capi.aceitouAnuncios(`laupp_consentimento=${encodeURIComponent(JSON.stringify({ categories: 'anuncios' }))}`), false, 'categories tem de ser lista');
});

test('eventoIdValido: aceita uuid/carimbo e recusa o que é estranho', () => {
  assert.equal(capi.eventoIdValido('abcd1234-ef56-7890-abcd-ef1234567890'), 'abcd1234-ef56-7890-abcd-ef1234567890');
  assert.equal(capi.eventoIdValido('1733200000000'), '1733200000000');
  assert.equal(capi.eventoIdValido('curto'), undefined);
  assert.equal(capi.eventoIdValido('com espaco no meio'), undefined);
  assert.equal(capi.eventoIdValido('x'.repeat(65)), undefined);
  assert.equal(capi.eventoIdValido('<script>alert(1)</script>'), undefined);
  assert.equal(capi.eventoIdValido(12345678), undefined);
  assert.equal(capi.eventoIdValido(undefined), undefined);
});

test('corpoEventoLead: evento Lead com o MESMO event_id e SEM dado pessoal', () => {
  const corpo = capi.corpoEventoLead(lead(), 1733200000);
  const ev = corpo.data[0];
  assert.equal(ev.event_name, 'Lead');
  assert.equal(ev.event_id, 'abcd1234-ef56-7890-abcd-ef1234567890');
  assert.equal(ev.event_time, 1733200000);
  assert.equal(ev.action_source, 'website');
  assert.equal(ev.event_source_url, 'https://laupp.com.br/imovel/123');
  assert.deepEqual(Object.keys(ev.user_data).sort(), ['client_ip_address', 'client_user_agent', 'fbc', 'fbp']);
  assert.equal(ev.user_data.fbp, 'fb.1.111.222');
  assert.equal(ev.user_data.fbc, 'fb.1.333.abc');
  assert.deepEqual(ev.custom_data, { content_category: 'imovel', content_ids: ['123'] });
  // O aviso de cookies promete: nunca nome, telefone, e-mail ou endereço.
  const texto = JSON.stringify(corpo);
  for (const proibido of ['"em"', '"ph"', '"fn"', '"ln"', '"ct"', '"zp"', '"external_id"']) assert.ok(!texto.includes(proibido), `não pode ter ${proibido}`);
});

test('corpoEventoLead: sem IP real, sem cookies e sem código, o corpo fica enxuto', () => {
  const ev = capi.corpoEventoLead(lead({ ip: 'desconhecido', cookies: '', codigo: undefined, contexto: '' }), 1).data[0];
  assert.ok(!('client_ip_address' in ev.user_data));
  assert.ok(!('fbp' in ev.user_data) && !('fbc' in ev.user_data));
  assert.deepEqual(ev.custom_data, { content_category: 'contato' });
});

test('corpoEventoLead: o navegador é cortado em 400 caracteres', () => {
  const ev = capi.corpoEventoLead(lead({ navegador: 'N'.repeat(900) }), 1).data[0];
  assert.equal(ev.user_data.client_user_agent.length, 400);
});

test('enviarLeadMeta: sem token, sem pixel ou sem consentimento = false e NÃO chama a rede', async () => {
  globalThis.__LAUPP_ENV = { META_PIXEL_ID: PIXEL };
  assert.equal(await capi.enviarLeadMeta(lead()), false, 'sem token');
  globalThis.__LAUPP_ENV = { META_CAPI_TOKEN: TOKEN_FALSO };
  assert.equal(await capi.enviarLeadMeta(lead()), false, 'sem pixel');
  globalThis.__LAUPP_ENV = { META_PIXEL_ID: 'abc', META_CAPI_TOKEN: TOKEN_FALSO };
  assert.equal(await capi.enviarLeadMeta(lead()), false, 'pixel inválido');
  globalThis.__LAUPP_ENV = { META_PIXEL_ID: PIXEL, META_CAPI_TOKEN: TOKEN_FALSO };
  assert.equal(await capi.enviarLeadMeta(lead({ cookies: SEM_ANUNCIOS })), false, 'sem consentimento de anúncios');
  assert.equal(await capi.enviarLeadMeta(lead({ cookies: '' })), false, 'sem cookie');
  assert.equal(chamadas.length, 0, 'nenhuma chamada de rede nos casos desligados');
});

test('enviarLeadMeta: com tudo, faz 1 POST para a Graph API v21.0 do pixel e devolve true', async () => {
  assert.equal(await capi.enviarLeadMeta(lead()), true);
  assert.equal(chamadas.length, 1);
  const { url, init } = chamadas[0];
  assert.ok(url.startsWith(`https://graph.facebook.com/v21.0/${PIXEL}/events?access_token=`), url);
  assert.equal(init.method, 'POST');
  const corpo = JSON.parse(init.body);
  assert.equal(corpo.data[0].event_name, 'Lead');
  assert.ok(!('test_event_code' in corpo), 'sem META_CAPI_TEST_CODE o evento vai como produção');
});

test('enviarLeadMeta: com META_CAPI_TEST_CODE o corpo leva test_event_code (cai só em "Testar eventos")', async () => {
  globalThis.__LAUPP_ENV = { META_PIXEL_ID: PIXEL, META_CAPI_TOKEN: TOKEN_FALSO, META_CAPI_TEST_CODE: 'TEST00000' };
  assert.equal(await capi.enviarLeadMeta(lead()), true);
  assert.equal(JSON.parse(chamadas[0].init.body).test_event_code, 'TEST00000');
});

test('enviarLeadMeta: erro de rede ou resposta recusada devolve false e NUNCA lança (não derruba o lead)', async () => {
  falsoFetch(new Error('rede fora'));
  assert.equal(await capi.enviarLeadMeta(lead()), false);
  falsoFetch({ ok: false, status: 400 });
  assert.equal(await capi.enviarLeadMeta(lead()), false);
});
