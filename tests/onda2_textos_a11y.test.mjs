// Onda 2 (27/11/2026): correções de texto e acessibilidade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leitura = (rel) => readFileSync(path.join(raiz, rel), 'utf-8');

// Item 1: role="tablist" -> role="group" no carrossel da home
test('Onda2 item1: carrossel usa role="group" e não role="tablist"', () => {
  const idx = leitura('src/pages/index.astro');
  assert.ok(!/role="tablist"/.test(idx), 'index.astro não deve conter role="tablist"');
  assert.ok(/role="group" aria-label="Escolher lançamento"/.test(idx), 'index.astro deve conter role="group" no carrossel');
});

// Item 2: meta de prédios usa apenas indexáveis
test('Onda2 item2: meta de prédios usa PREDIOS_INDEXAVEIS.length', () => {
  const p = leitura('src/pages/predios.astro');
  assert.ok(/PREDIOS_INDEXAVEIS\.length/.test(p), 'predios.astro deve usar PREDIOS_INDEXAVEIS.length');
  assert.ok(!/\$\{PREDIOS\.length\} prédios/.test(p), 'predios.astro não deve usar PREDIOS.length na meta');
});

// Item 3: função tituloAnuncio e uso no H1 (27/11/2026: bairro com noBairro, "na Guilhermina", como o <title>)
test('Onda2 item3: tituloAnuncio retorna os 5 casos esperados', async () => {
  const { tituloAnuncio } = await import('../src/lib/titulo_anuncio.ts');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Apartamento', quartos: 1, frenteMar: true, vistaMar: false, bairro: 'Jardim Real' }), 'Apartamento de 1 quarto, frente mar, no Jardim Real');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Apartamento', quartos: 2, frenteMar: false, vistaMar: true, bairro: 'Guilhermina' }), 'Apartamento de 2 quartos, vista mar, na Guilhermina');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Apartamento', quartos: 2, frenteMar: false, vistaMar: false, bairro: 'Guilhermina' }), 'Apartamento de 2 quartos, na Guilhermina');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Kitnet', bairro: 'Boqueirão' }), 'Kitnet no Boqueirão');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Terreno', bairro: 'Ocian' }), 'Terreno na Ocian');
});

test('Onda2 item3: H1 do imovel/[slug] usa tituloAnuncio', () => {
  const im = leitura('src/pages/imovel/[slug].astro');
  assert.ok(/tituloAnuncio\(/.test(im), 'imovel/[slug].astro deve chamar tituloAnuncio no H1');
});

// Item 4: sobre texto da orla
test('Onda2 item4: sobre tem o novo texto da orla', () => {
  const s = leitura('src/pages/sobre.astro');
  assert.ok(s.includes('O foco são apartamentos na orla, de frente para o mar ou com vista para ele.'));
  assert.ok(!s.includes('O foco são apartamentos frente mar e vista mar, de médio e alto padrão, nos bairros da orla.'));
});

// Item 5: contato texto
test('Onda2 item5: contato tem o novo texto do WhatsApp', () => {
  const c = leitura('src/pages/contato.astro');
  // Revisão da Sistemas: o primeiro contato já diz o que informar; a seleção fica em primeira pessoa (uma voz só).
  assert.ok(c.includes('eu envio as opções com fotos, preço, condomínio e IPTU. Respondo pelo WhatsApp.'));
  assert.ok(!c.includes('o corretor envia as opções'));
  assert.ok(!c.includes('inclusive unidades que ainda não estão anunciadas'));
});

// Item 6: area-do-cliente sem texto interno
test('Onda2 item6: area do cliente não tem texto interno lab3/OK do Samuel', () => {
  const a = leitura('src/pages/area-do-cliente/index.astro');
  assert.ok(!a.includes('lab3'), 'area-do-cliente/index.astro não deve conter lab3');
  assert.ok(!a.includes('OK do Samuel'), 'area-do-cliente/index.astro não deve conter OK do Samuel');
});

// 28/11/2026: frente mar e vista mar juntos não repetem ("frente mar, vista mar"): vale só frente mar (como o slug).
test('Onda2 item3: frente mar e vista mar juntos saem só como frente mar', async () => {
  const { tituloAnuncio } = await import('../src/lib/titulo_anuncio.ts');
  assert.equal(tituloAnuncio({ categoriaRotulo: 'Apartamento', quartos: 1, frenteMar: true, vistaMar: true, bairro: 'Jardim Real' }), 'Apartamento de 1 quarto, frente mar, no Jardim Real');
});
test('Onda2: "médio e alto padrão" não aparece nas metas e no llms.txt', () => {
  assert.ok(!/médio e alto padrão/.test(leitura('src/lib/seo.ts')));
  assert.ok(!/médio e alto padrão/.test(leitura('src/pages/llms.txt.ts')));
});
