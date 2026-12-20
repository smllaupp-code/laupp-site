// Testes da seção /lancamentos (node --test tests/lancamentos.test.mjs). Empacota com o esbuild do Vite (sem dependência nova).
// Confere: só lançamento conferido aparece; números da referência batem com a unidade da tabela; imagens existem;
// os scripts do navegador compilam e NÃO levam o JSON dos lançamentos junto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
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

const lanc = await carregar('src/lib/lanc.ts');
const calc = await carregar('src/lib/lanc_calc.ts');
const bruto = JSON.parse(readFileSync(path.join(raiz, 'src', 'data', 'lancamentos.json'), 'utf-8'));

test('só entra no site lançamento com publicar=true; os de revisão têm motivo', () => {
  const pub = new Set(bruto.itens.filter((l) => l.publicar).map((l) => l.slug));
  // 10/11/2026: lista pode ficar vazia (lançamentos passam a vir do ImobDeal; decisão do Samuel).
  assert.equal(lanc.LANCS.length, pub.size);
  for (const l of lanc.LANCS) assert.ok(pub.has(l.slug), l.slug);
  for (const l of bruto.itens.filter((x) => !x.publicar)) {
    assert.ok(l.revisar && l.revisar.length > 10, `${l.slug} sem motivo de revisão`);
    assert.equal(lanc.lancPorSlug(l.slug), undefined, `${l.slug} não pode ter página`);
  }
});

test('card = unidade de referência da tabela, com soma fechando e data válida', () => {
  for (const l of lanc.LANCS) {
    const u = l.unidades.find((x) => x.apto === l.apto);
    assert.ok(u, `${l.slug}: apto ${l.apto} não está nas unidades`);
    assert.equal(u.preco, l.total, `${l.slug}: total`);
    assert.equal(u.entrada, l.entrada, `${l.slug}: entrada`);
    assert.equal(u.somaConfere, true, `${l.slug}: soma`);
    assert.ok(l.entrada > 0 && l.entrada < l.total, `${l.slug}: entrada`);
    assert.match(l.atualizado, /^\d{2}\/\d{2}\/20\d{2}$/, `${l.slug}: data`);
    assert.ok(['tabela', 'recebimento'].includes(l.atualizadoTipo), `${l.slug}: tipo da data`);
    assert.ok(l.unidades.every((x) => typeof x.preco === 'number' && x.preco >= 100000), `${l.slug}: preço de unidade`);
  }
});

test('renda do card segue a regra única do lanc_calc', () => {
  for (const l of lanc.LANCS) {
    const r = calc.cabeNoBolso({ total: l.total, entrada: l.entrada, parcela: l.parcela, mod: l.mod, saldo: l.saldo }, l.entrada, Infinity);
    const esperado = calc.arredondarRenda(calc.rendaNecessaria(r.parcela));
    assert.ok(Math.abs(esperado - l.renda) <= 100, `${l.slug}: renda ${l.renda} ≠ ${esperado}`);
  }
});

test('imagens dos lançamentos publicados existem em public/', () => {
  for (const l of lanc.LANCS) {
    for (const f of [l.img.capa, l.img.thumb, l.img.hero, ...l.img.renders]) {
      assert.ok(existsSync(path.join(raiz, 'public', f.src)), `${l.slug}: falta ${f.src}`);
    }
  }
});

test('WhatsApp cita o lançamento (e o tamanho quando escolhido, nunca o apto)', { skip: lanc.LANCS.length === 0 && 'sem lançamentos no arquivo próprio (10/11: vêm do ImobDeal)' }, () => {
  const l = lanc.LANCS[0];
  const tip = lanc.tipologias(l)[0];
  const u = decodeURIComponent(lanc.zap(lanc.msgLanc(l, tip)).split('text=')[1]);
  assert.ok(u.includes(l.nome) && u.includes('apartamento de') && !/apto/i.test(u));
});

test('scripts do navegador compilam sem levar o JSON dos lançamentos', async () => {
  for (const arq of ['src/scripts/lanc_lista.ts', 'src/scripts/lanc_ficha.ts']) {
    const r = await build({ entryPoints: [path.join(raiz, arq)], bundle: true, format: 'esm', platform: 'browser', write: false, external: ['leaflet', 'leaflet.markercluster'], logLevel: 'error' });
    const js = r.outputFiles[0].text;
    assert.ok(!js.includes('"unidades"') && !js.includes('somaConfere'), `${arq} levou o JSON`);
    assert.ok(js.length < 30000, `${arq}: ${js.length} bytes`);
  }
});

test('sitemap dos lançamentos: /lancamentos + 1 URL por lançamento publicado, lastmod da tabela', async () => {
  const sm = await carregar('src/lib/lanc_sitemap.ts');
  const xml = sm.sitemapLancamentos();
  // 10/11/2026: sem lançamentos, /lancamentos fica noindex e o sitemap sai vazio.
  const esperado = lanc.LANCS.length === 0 ? 0 : lanc.LANCS.length + 1;
  assert.equal((xml.match(/<url>/g) || []).length, esperado);
  if (lanc.LANCS.length > 0) assert.ok(xml.includes('https://laupp.com.br/lancamentos</loc>'));
  for (const l of bruto.itens.filter((x) => !x.publicar)) assert.ok(!xml.includes(`/lancamentos/${l.slug}<`), l.slug);
});
