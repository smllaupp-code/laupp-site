// Mini CRM de links curtos: leitura e escrita no D1 (binding LINKS). `db` tem a forma mínima do D1 para testar com SQLite.
import { gerarCodigo, type ItemLote } from './links_curtos.ts';

export interface Ligacao {
  bind(...valores: unknown[]): {
    run(): Promise<{ meta?: { last_row_id?: number; changes?: number } }>;
    first<T = Record<string, unknown>>(): Promise<T | null>;
    all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  };
}
export interface Banco {
  prepare(sql: string): Ligacao;
}

export interface LinkPublicado {
  id: number;
  lead: string;
  opcao: number;
  codigo: string;
}
export interface CliqueInfo {
  linkId: number;
  ts: string;
  ip: string | null;
  navegador: string | null;
  aparelho: string | null;
  cidade: string | null;
  operadora: string | null;
  robo: number;
}

const MESES_RETENCAO = 12;
const TENTATIVAS_CODIGO = 8;

export async function publicarLote(db: Banco, parceira: string, itens: ItemLote[], agoraIso: string, gerar: () => string = gerarCodigo): Promise<LinkPublicado[]> {
  const saida: LinkPublicado[] = [];
  for (const it of itens) {
    const ja = await db.prepare('SELECT id, codigo, destino FROM links WHERE parceira = ? AND lead = ? AND opcao = ?').bind(parceira, it.lead, it.opcao).first<{ id: number; codigo: string; destino: string }>();
    if (ja) {
      if (ja.destino !== it.destino) await db.prepare('UPDATE links SET destino = ? WHERE id = ?').bind(it.destino, ja.id).run();
      saida.push({ id: ja.id, lead: it.lead, opcao: it.opcao, codigo: ja.codigo });
      continue;
    }
    let criado: LinkPublicado | null = null;
    for (let t = 0; t < TENTATIVAS_CODIGO && !criado; t++) {
      const codigo = gerar();
      try {
        const r = await db.prepare('INSERT INTO links (codigo, parceira, lead, opcao, destino, criado_em) VALUES (?,?,?,?,?,?)').bind(codigo, parceira, it.lead, it.opcao, it.destino, agoraIso).run();
        criado = { id: Number(r.meta?.last_row_id), lead: it.lead, opcao: it.opcao, codigo };
      } catch (e) {
        if (!/unique|constraint/i.test(String(e))) throw e;
      }
    }
    if (!criado) throw new Error('não consegui gerar código livre');
    saida.push(criado);
  }
  return saida;
}

export async function buscarPorCodigo(db: Banco, codigo: string): Promise<{ id: number; destino: string } | null> {
  return db.prepare('SELECT id, destino FROM links WHERE codigo = ?').bind(codigo).first<{ id: number; destino: string }>();
}

export async function registrarClique(db: Banco, c: CliqueInfo): Promise<void> {
  await db
    .prepare('INSERT INTO cliques (link_id, ts, ip, navegador, aparelho, cidade, operadora, robo) VALUES (?,?,?,?,?,?,?,?)')
    .bind(c.linkId, c.ts, c.ip, c.navegador ? c.navegador.slice(0, 300) : null, c.aparelho, c.cidade, c.operadora, c.robo)
    .run();
}

/** Apaga cliques com mais de 12 meses (retenção definida pelo Samuel). Devolve quantos apagou. */
export async function purgarAntigos(db: Banco, agoraIso: string): Promise<number> {
  const corte = new Date(agoraIso);
  corte.setUTCMonth(corte.getUTCMonth() - MESES_RETENCAO);
  const r = await db.prepare('DELETE FROM cliques WHERE ts < ?').bind(corte.toISOString()).run();
  return Number(r.meta?.changes ?? 0);
}

export interface FiltroConsulta {
  dias: number;
  agora: string;
  parceira?: string;
  lead?: string;
}

export async function consultar(db: Banco, f: FiltroConsulta) {
  const desde = new Date(new Date(f.agora).getTime() - f.dias * 86400e3).toISOString();
  const filtroL = (f.parceira ? ' AND l.parceira = ?' : '') + (f.lead ? ' AND l.lead = ?' : '');
  const argsL = [...(f.parceira ? [f.parceira] : []), ...(f.lead ? [f.lead] : [])];

  const por_parceira = (
    await db
      .prepare(
        `SELECT l.parceira AS parceira, count(DISTINCT l.id) AS links, count(c.id) AS cliques, count(DISTINCT c.ip) AS pessoas, min(c.ts) AS primeiro, max(c.ts) AS ultimo
         FROM links l LEFT JOIN cliques c ON c.link_id = l.id AND c.robo = 0 AND c.ts >= ?
         WHERE 1=1${filtroL} GROUP BY l.parceira ORDER BY l.parceira`,
      )
      .bind(desde, ...argsL)
      .all<{ parceira: string; links: number; cliques: number; pessoas: number; primeiro: string | null; ultimo: string | null }>()
  ).results;

  const por_lead = (
    await db
      .prepare(
        `SELECT l.parceira AS parceira, l.lead AS lead, count(DISTINCT l.id) AS links, count(c.id) AS cliques, min(c.ts) AS primeiro, max(c.ts) AS ultimo,
                group_concat(DISTINCT CASE WHEN c.id IS NOT NULL THEN l.opcao END) AS opcoes
         FROM links l LEFT JOIN cliques c ON c.link_id = l.id AND c.robo = 0 AND c.ts >= ?
         WHERE 1=1${filtroL} GROUP BY l.parceira, l.lead ORDER BY l.parceira, max(c.ts) DESC, l.lead LIMIT 1000`,
      )
      .bind(desde, ...argsL)
      .all<{ parceira: string; lead: string; links: number; cliques: number; primeiro: string | null; ultimo: string | null; opcoes: string | null }>()
  ).results;

  const por_dia = (
    await db
      .prepare(
        `SELECT substr(datetime(c.ts, '-3 hours'), 1, 10) AS dia, l.parceira AS parceira, count(*) AS cliques
         FROM cliques c JOIN links l ON l.id = c.link_id
         WHERE c.robo = 0 AND c.ts >= ?${filtroL} GROUP BY dia, l.parceira ORDER BY dia DESC, l.parceira`,
      )
      .bind(desde, ...argsL)
      .all<{ dia: string; parceira: string; cliques: number }>()
  ).results;

  const prev = await db
    .prepare(`SELECT count(*) AS n FROM cliques c JOIN links l ON l.id = c.link_id WHERE c.robo = 1 AND c.ts >= ?${filtroL}`)
    .bind(desde, ...argsL)
    .first<{ n: number }>();

  return { dias: f.dias, desde, por_parceira, por_lead, por_dia, previas: Number(prev?.n ?? 0) };
}
