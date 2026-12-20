// Mini CRM de links curtos (/w/<codigo>): lógica pura + banco (SQLite do Node no lugar do D1). `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { destinoValido, gerarCodigo, codigoValido, ehPrevia, aparelhoDe, validarLote, tokenConfere } from '../src/lib/links_curtos.ts';
import { publicarLote, buscarPorCodigo, registrarClique, consultar, purgarAntigos } from '../src/lib/links_dados.ts';

function novoBanco() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../scripts/d1_links_schema.sql', import.meta.url), 'utf-8'));
  // Adaptador mínimo com a mesma forma do D1: prepare(sql).bind(...).run()/first()/all()
  return {
    prepare(sql: string) {
      const st = sqlite.prepare(sql);
      return {
        bind: (...a: unknown[]) => ({
          run: async () => {
            const r = st.run(...(a as never[]));
            return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
          },
          first: async () => (st.get(...(a as never[])) as unknown) ?? null,
          all: async () => ({ results: st.all(...(a as never[])) as unknown[] }),
        }),
      };
    },
  };
}

const WA = 'https://wa.me/5511944772289?text=Oi%20Luciana%2C%20aqui%20%C3%A9%20a%20Helena';

test('destino: só https://wa.me/<número>, sem mais nada', () => {
  assert.equal(destinoValido(WA), WA);
  assert.equal(destinoValido('https://wa.me/5511944772289'), 'https://wa.me/5511944772289');
  for (const ruim of [
    'http://wa.me/5511944772289',
    'https://wa.me.evil.com/5511944772289',
    'https://evil.com/?u=https://wa.me/5511944772289',
    'https://user:senha@wa.me/5511944772289',
    'https://wa.me:444/5511944772289',
    'https://wa.me/abc',
    'https://wa.me/123',
    'https://api.whatsapp.com/send?phone=5511944772289',
    'javascript:alert(1)',
    '',
    'https://wa.me/5511944772289?text=' + 'a'.repeat(2100),
  ]) assert.equal(destinoValido(ruim), null, ruim.slice(0, 60));
});

test('código: 6 caracteres sem letras confusas, aleatório e válido', () => {
  const vistos = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const c = gerarCodigo();
    assert.match(c, /^[abcdefghjkmnpqrstuvwxyz23456789]{6}$/);
    assert.ok(codigoValido(c));
    vistos.add(c);
  }
  assert.ok(vistos.size > 495);
  for (const ruim of ['', 'abc', 'ABCDEF', 'abcde1', 'abcdefg', '../etc', 'a b c d']) assert.equal(codigoValido(ruim), false, ruim);
});

test('prévia de link e aparelho', () => {
  assert.equal(ehPrevia('WhatsApp/2.23.20.0 A'), true);
  assert.equal(ehPrevia('facebookexternalhit/1.1'), true);
  assert.equal(ehPrevia('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(ehPrevia(''), true);
  assert.equal(ehPrevia('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'), false);
  assert.equal(ehPrevia('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36'), false);
  assert.equal(aparelhoDe('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'iPhone');
  assert.equal(aparelhoDe('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile'), 'Android');
  assert.equal(aparelhoDe('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126'), 'Windows');
  assert.equal(aparelhoDe('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'Mac');
  assert.equal(aparelhoDe('algo'), 'Outro');
});

test('token: comparação igual só com o mesmo valor, nunca vazio', () => {
  assert.equal(tokenConfere('Bearer segredo-longo-123', 'segredo-longo-123'), true);
  assert.equal(tokenConfere('Bearer outro', 'segredo-longo-123'), false);
  assert.equal(tokenConfere('segredo-longo-123', 'segredo-longo-123'), false);
  assert.equal(tokenConfere(null, 'segredo-longo-123'), false);
  assert.equal(tokenConfere('Bearer ', ''), false);
  assert.equal(tokenConfere('Bearer x', ''), false);
});

test('lote: valida parceira, lead, opção, destino e tamanho', () => {
  const ok = validarLote({ parceira: 'corretora-x', itens: [{ lead: 'L001', opcao: 1, destino: WA }] });
  assert.equal(ok.erro, undefined);
  assert.equal(ok.itens?.length, 1);
  assert.ok(validarLote({ parceira: 'X Y', itens: [] }).erro);
  assert.ok(validarLote({ parceira: 'ab', itens: [] }).erro);
  assert.ok(validarLote({ parceira: 'corretora-x', itens: [{ lead: 'L001', opcao: 4, destino: WA }] }).erro);
  assert.ok(validarLote({ parceira: 'corretora-x', itens: [{ lead: 'L001', opcao: 1, destino: 'https://evil.com' }] }).erro);
  assert.ok(validarLote({ parceira: 'corretora-x', itens: [{ lead: '', opcao: 1, destino: WA }] }).erro);
  assert.ok(validarLote({ parceira: 'corretora-x', itens: Array.from({ length: 201 }, (_, i) => ({ lead: `L${i}`, opcao: 1, destino: WA })) }).erro);
  assert.ok(validarLote(null).erro);
});

test('publicar: códigos próprios por parceira, idempotente, destino atualiza', async () => {
  const db = novoBanco();
  const agora = '2026-11-17T15:00:00.000Z';
  const a = await publicarLote(db, 'parceira-a', [{ lead: 'L1', opcao: 1, destino: WA }, { lead: 'L1', opcao: 2, destino: WA }], agora);
  const b = await publicarLote(db, 'parceira-b', [{ lead: 'L1', opcao: 1, destino: WA }], agora);
  assert.equal(a.length, 2);
  assert.notEqual(a[0].codigo, a[1].codigo);
  assert.notEqual(a[0].codigo, b[0].codigo, 'mesmo lead para 2 parceiras = códigos diferentes');
  const a2 = await publicarLote(db, 'parceira-a', [{ lead: 'L1', opcao: 1, destino: 'https://wa.me/5511999999999' }], agora);
  assert.equal(a2[0].codigo, a[0].codigo, 'repetir não cria código novo');
  assert.equal((await buscarPorCodigo(db, a[0].codigo))?.destino, 'https://wa.me/5511999999999');
  assert.equal(await buscarPorCodigo(db, 'zzzzzz'), null);
});

test('publicar: colisão de código gera outro', async () => {
  const db = novoBanco();
  const fila = ['aaaaaa', 'aaaaaa', 'bbbbbb'];
  const gerar = () => fila.shift() ?? 'cccccc';
  const r = await publicarLote(db, 'parceira-a', [{ lead: 'L1', opcao: 1, destino: WA }, { lead: 'L2', opcao: 1, destino: WA }], '2026-11-17T15:00:00.000Z', gerar);
  assert.deepEqual(r.map((x) => x.codigo), ['aaaaaa', 'bbbbbb']);
});

test('cliques e consulta: por parceira, por lead, primeiro/último, prévias separadas', async () => {
  const db = novoBanco();
  const [l1, l2] = await publicarLote(db, 'parceira-a', [{ lead: 'L1', opcao: 1, destino: WA }, { lead: 'L2', opcao: 2, destino: WA }], '2026-11-10T12:00:00.000Z');
  const [m1] = await publicarLote(db, 'parceira-b', [{ lead: 'L1', opcao: 1, destino: WA }], '2026-11-10T12:00:00.000Z');
  const clique = (id: number, ts: string, ip: string, robo = 0) => registrarClique(db, { linkId: id, ts, ip, navegador: 'Mozilla', aparelho: 'iPhone', cidade: 'Santos', operadora: 'Vivo', robo });
  await clique(l1.id, '2026-11-11T13:00:00.000Z', '1.1.1.1');
  await clique(l1.id, '2026-11-12T13:00:00.000Z', '1.1.1.1');
  await clique(l1.id, '2026-11-13T02:00:00.000Z', '2.2.2.2'); // 23h do dia 12 em Brasília
  await clique(l2.id, '2026-11-12T14:00:00.000Z', '3.3.3.3');
  await clique(l2.id, '2026-11-12T14:00:05.000Z', '9.9.9.9', 1); // prévia do WhatsApp
  const r = await consultar(db, { dias: 30, agora: '2026-11-17T15:00:00.000Z' });
  const pa = r.por_parceira.find((x) => x.parceira === 'parceira-a')!;
  const pb = r.por_parceira.find((x) => x.parceira === 'parceira-b')!;
  assert.equal(pa.links, 2);
  assert.equal(pa.cliques, 4, 'prévia não conta');
  assert.equal(pa.pessoas, 3);
  assert.equal(pb.cliques, 0);
  assert.equal(r.previas, 1);
  const lead1 = r.por_lead.find((x) => x.parceira === 'parceira-a' && x.lead === 'L1')!;
  assert.equal(lead1.cliques, 3);
  assert.equal(lead1.primeiro, '2026-11-11T13:00:00.000Z');
  assert.equal(lead1.ultimo, '2026-11-13T02:00:00.000Z');
  assert.equal(lead1.opcoes, '1');
  const nunca = r.por_lead.find((x) => x.parceira === 'parceira-b')!;
  assert.equal(nunca.cliques, 0);
  assert.equal(nunca.primeiro, null);
  const dia12 = r.por_dia.find((x) => x.dia === '2026-11-12' && x.parceira === 'parceira-a')!;
  assert.equal(dia12.cliques, 3, 'dia pelo horário de Brasília');
  const so = await consultar(db, { dias: 30, agora: '2026-11-17T15:00:00.000Z', parceira: 'parceira-b' });
  assert.equal(so.por_parceira.length, 1);
  assert.equal(m1.codigo.length, 6);
});

test('retenção: apaga cliques com mais de 12 meses', async () => {
  const db = novoBanco();
  const [l] = await publicarLote(db, 'parceira-a', [{ lead: 'L1', opcao: 1, destino: WA }], '2025-01-01T00:00:00.000Z');
  const c = (ts: string) => registrarClique(db, { linkId: l.id, ts, ip: '1.1.1.1', navegador: 'x', aparelho: 'Outro', cidade: null, operadora: null, robo: 0 });
  await c('2025-01-02T00:00:00.000Z');
  await c('2026-06-01T00:00:00.000Z');
  const n = await purgarAntigos(db, '2026-11-17T00:00:00.000Z');
  assert.equal(n, 1);
  const r = await consultar(db, { dias: 3650, agora: '2026-11-17T00:00:00.000Z' });
  assert.equal(r.por_parceira[0].cliques, 1);
});
