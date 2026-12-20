// REV20 (03/12/2026): paliativo da home estática de emergência. Só lê arquivos locais; nenhuma requisição.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cabecalhosSeguranca } from '../src/lib/seguranca.ts';

const lerP = (f) => readFileSync(new URL(`../paliativo_home/${f}`, import.meta.url), 'utf-8').replace(/\r\n/g, '\n');
const html = lerP('index.html');
const headersTxt = lerP('_headers_home.txt');

test('REV20: snapshot é a home completa (doctype, canonical, título, 3 formulários de busca para /imoveis)', () => {
  assert.match(html, /^<!doctype html>/i);
  assert.ok(html.length > 100_000, 'cópia completa, não página de erro');
  assert.match(html, /<link rel="canonical" href="https:\/\/laupp\.com\.br\/"/);
  assert.match(html, /<title>Imóveis em Praia Grande/);
  const forms = [...html.matchAll(/<form[^>]*action="([^"]*)"/g)].map((m) => m[1]);
  assert.equal(forms.length, 3);
  assert.ok(forms.every((a) => a === '/imoveis'), 'busca continua indo ao Worker (/imoveis)');
  assert.ok(!/1102|error code|Worker exceeded/i.test(html.slice(0, 4000)), 'não é página de erro da Cloudflare');
});

test('REV20: scripts inline executáveis do snapshot estão na CSP por hash (nada bloqueado)', () => {
  const csp = /Content-Security-Policy: (.*)/.exec(headersTxt)?.[1] ?? '';
  const exec = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(
    (m) => !/src=/.test(m[1]) && !/application\/ld\+json/.test(m[1]),
  );
  assert.ok(exec.length >= 2);
  for (const m of exec) {
    const h = createHash('sha256').update(m[2]).digest('base64');
    assert.ok(csp.includes(`'sha256-${h}'`), `hash ausente na CSP: ${h}`);
  }
});

test('REV20: _headers da home repete TODOS os cabeçalhos de segurança do Worker (lib/seguranca.ts), sem relaxar', async () => {
  const esperado = await cabecalhosSeguranca({ ga4: true, meta: true });
  const linhas = Object.fromEntries(
    headersTxt.split('\n').filter((l) => /^ {2}\S/.test(l)).map((l) => { const i = l.indexOf(':'); return [l.slice(2, i), l.slice(i + 1).trim()]; }),
  );
  for (const [k, v] of Object.entries(esperado)) assert.equal(linhas[k], v, k);
  assert.equal(linhas['Cache-Control'], 'public, max-age=0, must-revalidate');
  assert.ok(headersTxt.startsWith('/\n'), 'regra própria só de "/"');
});

test('REV20: o script de publicação só tira "/" da Function quando a pasta paliativo_home existe (e só em produção)', () => {
  const s = readFileSync(new URL('../scripts/publicar_teste.mjs', import.meta.url), 'utf-8');
  assert.match(s, /HOME_ESTATICA = PRODUCAO && existsSync\(path\.join\(PALIATIVO_HOME, 'index\.html'\)\)/);
  assert.match(s, /exclude: \[\.\.\.ESTATICOS, \.\.\.\(HOME_ESTATICA \? \['\/'\] : \[\]\)\]/);
  assert.match(s, /_headers_home\.txt/);
});
