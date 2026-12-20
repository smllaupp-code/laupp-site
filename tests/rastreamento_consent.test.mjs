// Consent Mode v2 (padrão negado, leitura da escolha anterior) e origem da visita (limpeza + mapeamento para o CRM). `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });

async function carregar(arquivo) {
  const destino = path.join(saida, `rc_${path.basename(arquivo, '.ts')}.mjs`);
  await build({
    entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error',
    plugins: [{ name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } }],
    define: { 'import.meta.env.DEV': 'false' },
  });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}

const cons = await carregar('src/lib/consentimento.ts');
const ori = await carregar('src/lib/origem.ts');
const lead = await carregar('src/lib/lead.ts');
const entrega = await carregar('src/lib/entrega_lead.ts');

test('consent default: os 4 sinais do Google começam NEGADOS', () => {
  assert.deepEqual({ ...cons.CONSENTIMENTO_PADRAO }, { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
});

test('consent update: categorias aceitas liberam só os sinais certos', () => {
  assert.deepEqual(cons.sinaisPorCategorias(['necessarios', 'medicao', 'anuncios']), { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
  assert.equal(cons.sinaisPorCategorias(['necessarios', 'medicao']).analytics_storage, 'granted');
  assert.equal(cons.sinaisPorCategorias(['necessarios', 'medicao']).ad_storage, 'denied');
  assert.equal(cons.sinaisPorCategorias([]).analytics_storage, 'denied');
});

test('cookie da escolha anterior: lê JSON (com ou sem URL-encode) e nunca lança erro', () => {
  const json = JSON.stringify({ categories: ['necessarios', 'medicao', 'anuncios'], revision: 0 });
  assert.deepEqual(cons.categoriasDoCookie(encodeURIComponent(json)), ['necessarios', 'medicao', 'anuncios']);
  assert.deepEqual(cons.categoriasDoCookie(json), ['necessarios', 'medicao', 'anuncios']);
  for (const ruim of [null, undefined, '', '%E0%A4%A', 'não-é-json', '{"categories":"x"}', '[1,2]']) assert.deepEqual(cons.categoriasDoCookie(ruim), []);
});

test('metricas.ts: gtag default negado vem ANTES de config; Meta só após aceite; barra com botões de mesmo peso', () => {
  const fonte = readFileSync(path.join(raiz, 'src/scripts/metricas.ts'), 'utf-8');
  const iDefault = fonte.indexOf("gtag('consent', 'default'");
  const iConfig = fonte.indexOf("gtag('config', GA4");
  assert.ok(iDefault > 0 && iConfig > iDefault, 'consent default tem de vir antes do config');
  assert.match(fonte, /autoShow: true/);
  assert.match(fonte, /equalWeightButtons: true/);
  assert.match(fonte, /layout: 'bar'/);
  assert.match(fonte, /if \(cc\.acceptedCategory\('anuncios'\)\) ligarMeta\(\)/);
  assert.ok(!/autoShow: false/.test(fonte));
});

test('origem: limpa valor (200 caracteres, só seguros) e ignora lixo', () => {
  assert.equal(ori.limparValorOrigem('<script>alert(1)</script>'), 'scriptalert1/script');
  assert.equal(ori.limparValorOrigem('a'.repeat(500)).length, 200);
  assert.equal(ori.limparValorOrigem('promo_verão-2026 | Praia Grande'), 'promo_verão-2026 | Praia Grande');
  assert.equal(ori.limparValorOrigem({ x: 1 }), '');
  assert.equal(ori.limparValorOrigem('a\u0000b"c\'d;e'), 'abcde');
});

test('origem: lerOrigem do lead aplica lista branca, 200 caracteres e caracteres seguros', () => {
  const o = lead.lerOrigem(JSON.stringify({ utm_source: 'facebook', utm_campaign: `x<b>${'y'.repeat(300)}`, fbclid: 'IwAR123', hack: 'x' }));
  assert.equal(o.utm_source, 'facebook');
  assert.equal(o.fbclid, 'IwAR123');
  assert.ok(o.utm_campaign.length <= 200 && !/[<>]/.test(o.utm_campaign));
  assert.ok(!('hack' in o));
});

test('canal do CRM: Facebook, Instagram, Google e Site/SEO', () => {
  assert.equal(ori.canalOrigem({ fbclid: 'abc' }), 'Facebook Orgânico');
  assert.equal(ori.canalOrigem({ utm_source: 'facebook', utm_medium: 'paid' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'facebook', utm_medium: 'cpc', fbclid: 'abc' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'fb' }), 'Facebook Orgânico');
  assert.equal(ori.canalOrigem({ utm_source: 'instagram', fbclid: 'abc' }), 'Instagram Orgânico');
  assert.equal(ori.canalOrigem({ utm_source: 'ig', utm_medium: 'paid' }), 'Instagram Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'instagram', utm_medium: 'ads' }), 'Instagram Ads');
  assert.equal(ori.canalOrigem({ fbclid: 'abc', referrer: 'l.instagram.com' }), 'Instagram Orgânico');
  assert.equal(ori.canalOrigem({ fbclid: 'abc', referrer: 'https://www.instagram.com/' }), 'Instagram Orgânico');
  assert.equal(ori.canalOrigem({ gclid: 'xyz' }), 'Google Ads');
  assert.equal(ori.canalOrigem({ wbraid: 'xyz', referrer: 'www.google.com' }), 'Google Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'google', utm_medium: 'cpc' }), 'Google Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'google', utm_medium: 'organic' }), 'Google Orgânico');
  assert.equal(ori.canalOrigem({ referrer: 'www.google.com' }), 'Google Orgânico');
  assert.equal(ori.canalOrigem({ referrer: 'https://www.google.com.br/' }), 'Google Orgânico');
  assert.equal(ori.canalOrigem({ utm_source: 'gmb' }), 'Google Meu Negócio');
  assert.equal(ori.canalOrigem({ utm_source: 'GBP', utm_medium: 'organic' }), 'Google Meu Negócio');
  assert.equal(ori.canalOrigem({}), 'Site/SEO');
  assert.equal(ori.canalOrigem({ referrer: 'www.bing.com' }), 'Site/SEO');
  assert.equal(ori.canalOrigem({ referrer: 'notgoogle.example.com' }), 'Site/SEO');
});

test('lead: origem mapeada vai no origem/source do webhook; valores brutos nos campos próprios e na mensagem', () => {
  const v = lead.validarLead({ nome: 'Ana', telefone: '13991234567', t: '1', origem: JSON.stringify({ utm_source: 'facebook', utm_medium: 'paid', utm_campaign: 'verao', utm_content: 'video1', fbclid: 'IwAR1' }) }, Date.now());
  assert.equal(v.ok, true);
  const c = entrega.corpoWebhook(v.lead, undefined, new Date('2026-11-19T12:00:00Z'));
  assert.equal(c.origem, 'Facebook Ads'); assert.equal(c.source, 'Facebook Ads');
  assert.equal(c.utm_campaign, 'verao'); assert.equal(c.utm_content, 'video1'); assert.equal(c.fbclid, 'IwAR1');
  assert.match(c.mensagem, /\[Origem: Facebook Ads · /);
  const m = entrega.corpoImobdeal(v.lead, undefined);
  assert.match(m.message, /\[Origem: Facebook Ads · facebook\/paid/);
  const sem = lead.validarLead({ nome: 'Ana', telefone: '13991234567', t: '1' }, Date.now());
  assert.equal(entrega.corpoWebhook(sem.lead).origem, 'Site/SEO');
});

test('lead "venda seu imóvel" mantém a origem própria', () => {
  const v = lead.validarLead({ nome: 'Ana', telefone: '13991234567', t: '1', contexto: 'captacao:venda', lgpd: 'sim', intencao: 'avista', origem: JSON.stringify({ gclid: 'x' }) }, Date.now());
  assert.equal(v.ok, true);
  assert.match(entrega.corpoWebhook(v.lead).origem, /^site: vender imóvel/);
});

test('laudo 19/11 A3/M3: anúncio da Meta não vira orgânico; referrer social sem fbclid', () => {
  assert.equal(ori.canalOrigem({ utm_source: 'an', utm_medium: 'paid', fbclid: 'x' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'msg', utm_medium: 'paid', fbclid: 'x' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'facebook', utm_medium: 'social_paid' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'facebook', utm_medium: 'cpm' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'ig', utm_medium: 'campanha_nov', fbclid: 'x' }), 'Instagram Ads');
  assert.equal(ori.canalOrigem({ utm_source: 'facebook', utm_medium: 'social', fbclid: 'x' }), 'Facebook Orgânico');
  assert.equal(ori.canalOrigem({ utm_medium: 'paid', fbclid: 'x' }), 'Facebook Ads');
  assert.equal(ori.canalOrigem({ referrer: 'l.instagram.com' }), 'Instagram Orgânico');
  assert.equal(ori.canalOrigem({ referrer: 'android-app://com.instagram.android' }), 'Instagram Orgânico');
  assert.equal(ori.canalOrigem({ referrer: 'android-app://com.instagram.android', fbclid: 'x' }), 'Instagram Orgânico');
  assert.equal(ori.canalOrigem({ referrer: 'l.facebook.com' }), 'Facebook Orgânico');
  assert.equal(ori.canalOrigem({ referrer: 'www.google.com' }), 'Google Orgânico');
  assert.equal(ori.canalOrigem({}), 'Site/SEO');
});
