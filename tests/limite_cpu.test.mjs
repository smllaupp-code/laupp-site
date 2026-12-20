// REV21 (03/12/2026): limite de CPU por pedido, desligado por padrão. Só lógica local, nenhuma requisição.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { limitesCpu } from '../scripts/limite_cpu.mjs';

test('REV21: sem a variável (ou vazia) o limite fica DESLIGADO: nada entra no wrangler', () => {
  for (const v of [undefined, null, '', '   ']) assert.deepEqual(limitesCpu(v), {});
});
test('REV21: com valor válido gera limits.cpu_ms inteiro', () => {
  assert.deepEqual(limitesCpu('30000'), { limits: { cpu_ms: 30000 } });
  assert.deepEqual(limitesCpu(50), { limits: { cpu_ms: 50 } });
  assert.deepEqual(limitesCpu('300000'), { limits: { cpu_ms: 300000 } });
});
test('REV21: valor inválido falha ALTO (não publica com limite errado em silêncio)', () => {
  for (const v of ['abc', '10.5', '49', '300001', '-1', '0', '1e3x']) assert.throws(() => limitesCpu(v), /LAUPP_CPU_MS invalido/);
});
test('REV21: o publicar só aplica o limite em PRODUÇÃO e lê LAUPP_CPU_MS', () => {
  const s = readFileSync(new URL('../scripts/publicar_teste.mjs', import.meta.url), 'utf-8');
  assert.match(s, /import \{ limitesCpu \} from '\.\/limite_cpu\.mjs'/);
  assert.match(s, /\.\.\.\(PRODUCAO \? limitesCpu\(process\.env\.LAUPP_CPU_MS\) : \{\}\)/);
});
