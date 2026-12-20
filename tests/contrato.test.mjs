// Contrato de dados v1 (Ajv 8.20.0, SÓ em teste/Node — o Ajv usa new Function, que o Worker bloqueia):
// todo card sanitizado da amostra real precisa caber no esquema (additionalProperties: false = nenhum campo novo
// da API, como rua ou CEP, escapa sem alguém mudar o contrato de propósito).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import Ajv from 'ajv';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destino = path.join(raiz, 'node_modules', '.cache', 'testes', 'sanitizar_contrato.mjs');
await build({ entryPoints: [path.join(raiz, 'src/lib/imobdeal/sanitizar.ts')], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error' });
const san = await import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
const esquema = JSON.parse(readFileSync(path.join(raiz, 'src/lib/imobdeal/contrato_v1.schema.json'), 'utf-8'));
const validar = new Ajv({ allErrors: true }).compile(esquema);
const amostra = path.join(raiz, 'dev-data', 'portal.json');

test('contrato v1: cards sanitizados da amostra real batem com o esquema', { skip: !existsSync(amostra) }, () => {
  const portal = san.sanitizarPortal(JSON.parse(readFileSync(amostra, 'utf-8')), 'teste');
  assert.ok(portal.imoveis.length > 0);
  for (const c of portal.imoveis) assert.ok(validar(c), `${c.codigo}: ${JSON.stringify(validar.errors)}`);
});
