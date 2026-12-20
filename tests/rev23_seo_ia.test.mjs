// REV23 (04/12/2026): origem por assistente de IA, 2 telefones no schema, resumo do lead. `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });
const arq = path.join(saida, 'rev23_seo_ia.mjs');
await build({
  stdin: {
    contents: "export * from './src/lib/origem'; export { resumoOrigem } from './src/lib/lead'; export { schemaImobiliaria } from './src/lib/seo'; export { MARCA } from './src/lib/config';",
    resolveDir: raiz,
    loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: arq, logLevel: 'silent',
  plugins: [{
    name: 'stub-cloudflare',
    setup(b) {
      b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const env = {};', loader: 'js' }));
    },
  }],
});
const { origemIA, canalOrigem, resumoOrigem, schemaImobiliaria, MARCA } = await import(pathToFileURL(arq).href + `?t=${Date.now()}`);

test('origemIA reconhece os 5 assistentes pelo referrer e pelo utm_source', () => {
  assert.equal(origemIA({ referrer: 'chatgpt.com' }), 'ChatGPT');
  assert.equal(origemIA({ referrer: 'www.chatgpt.com' }), 'ChatGPT');
  assert.equal(origemIA({ utm_source: 'chatgpt.com' }), 'ChatGPT');
  assert.equal(origemIA({ referrer: 'gemini.google.com' }), 'Gemini');
  assert.equal(origemIA({ referrer: 'claude.ai' }), 'Claude');
  assert.equal(origemIA({ referrer: 'www.perplexity.ai' }), 'Perplexity');
  assert.equal(origemIA({ referrer: 'copilot.microsoft.com' }), 'Copilot');
  assert.equal(origemIA({ utm_source: 'google', referrer: 'chat.openai.com' }), 'ChatGPT');
});

test('origemIA não confunde outros sites e vazio devolve undefined', () => {
  assert.equal(origemIA({}), undefined);
  assert.equal(origemIA({ referrer: 'google.com' }), undefined);
  assert.equal(origemIA({ referrer: 'instagram.com' }), undefined);
  assert.equal(origemIA({ referrer: 'notchatgpt.com' }), undefined);
  assert.equal(origemIA({ referrer: 'chatgpt.com.falso.net' }), undefined);
  assert.equal(origemIA({ utm_source: 'claude.ai.outro.com' }), undefined);
});

test('origem IA não muda o canal do CRM', () => {
  assert.equal(canalOrigem({ utm_source: 'chatgpt.com', referrer: 'chatgpt.com' }), 'Site/SEO');
});

test('resumo do lead traz a origem IA, com ou sem utm', () => {
  assert.match(resumoOrigem({ referrer: 'perplexity.ai' }), /origem IA Perplexity/);
  assert.match(resumoOrigem({ utm_source: 'chatgpt.com', utm_medium: 'referral' }), /origem IA ChatGPT/);
  assert.doesNotMatch(resumoOrigem({ referrer: 'google.com' }), /origem IA/);
});

test('schema da imobiliária publica os dois telefones, sem endereço de rua', () => {
  const s = schemaImobiliaria();
  assert.equal(s.telephone, '+55 13 98182-3465');
  assert.deepEqual(s.contactPoint.map((c) => c.telephone), ['+55 13 98182-3465', '+55 13 99673-4672']);
  assert.equal(MARCA.telefone2Link, 'tel:+5513996734672');
  assert.equal('streetAddress' in s.address, false);
});
