// Validação do lead (pura, testável). Isca (honeypot) + tempo mínimo de preenchimento contra robôs.
// `codigo` é opcional: o formulário geral (/contato) e o "avise-me" do bairro não têm imóvel.
import { limparValorOrigem, MAX_VALOR_ORIGEM, origemIA } from './origem';

export interface OrigemLead {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  fbclid?: string;
  ttclid?: string;
  msclkid?: string;
  referrer?: string;
  entrada?: string;
}

export interface LeadValido {
  nome: string;
  telefone: string; // só dígitos, com DDI 55
  email?: string;
  mensagem: string;
  codigo?: number;
  /** De onde veio o formulário (ex.: "imovel", "contato", "bairro:guilhermina"). */
  contexto: string;
  origem: OrigemLead;
  /** Token do Turnstile (verificado no servidor). */
  turnstile?: string;
  /** Captação ("anunciar meu imóvel"): dados do imóvel do proprietário (lista branca). */
  captacao?: DadosCaptacao;
  /** "Me avise quando entrar" (busca sem resultado, contexto "aviso-busca"): filtros usados, em texto legível. */
  busca?: string;
}

export interface DadosCaptacao {
  tipo_imovel?: string;
  bairro_interesse?: string;
  quartos?: string;
  valor?: string;
  negocio?: string;
  // Página "Venda seu imóvel" (10/11): calculadora + proposta à vista + permuta. O endereço vai só ao CRM/e-mail, nunca ao site.
  area?: string;
  vagas?: string;
  conservacao?: string;
  vista?: string;
  faixa_calculada?: string;
  intencao?: string;
  horario?: string;
  procura_bairro?: string;
  procura_quartos?: string;
  procura_valor?: string;
  endereco?: string;
}

const CAMPOS_CAPTACAO: (keyof DadosCaptacao)[] = [
  'tipo_imovel', 'bairro_interesse', 'quartos', 'valor', 'negocio',
  'area', 'vagas', 'conservacao', 'vista', 'faixa_calculada', 'intencao', 'horario', 'procura_bairro', 'procura_quartos', 'procura_valor', 'endereco',
];

/** Intenção escolhida na página "Venda seu imóvel" → etiqueta no CRM (roteiro 10/11). */
export const ETIQUETA_INTENCAO: Record<string, string> = { avista: 'investidor', permuta: 'permuta', anuncio: 'anúncio' };
const TEXTO_INTENCAO: Record<string, string> = { avista: 'quer vender rápido, à vista (análise dos investidores)', permuta: 'quer trocar por um imóvel melhor (permuta)', anuncio: 'quer vender pelo melhor preço (anúncio)' };

function lerCaptacao(bruto: Record<string, unknown>): DadosCaptacao | undefined {
  const r: DadosCaptacao = {};
  for (const k of CAMPOS_CAPTACAO) {
    const v = str(bruto[k], k === 'endereco' ? 160 : 80).replace(/[<>"]/g, '');
    if (v) r[k] = v;
  }
  return Object.keys(r).length ? r : undefined;
}

/** Linha legível dos dados de captação (vai na mensagem e no e-mail). */
export function resumoCaptacao(c: DadosCaptacao | undefined): string {
  if (!c) return '';
  return [
    c.intencao && (TEXTO_INTENCAO[c.intencao] ?? c.intencao),
    c.negocio && `quer ${c.negocio}`,
    c.tipo_imovel,
    c.quartos && `${c.quartos} quarto(s)`,
    c.area && `${c.area} m² úteis`,
    c.vagas && `${c.vagas} vaga(s)`,
    c.conservacao && `conservação: ${c.conservacao}`,
    c.vista && `mar: ${c.vista}`,
    c.bairro_interesse && `bairro ${c.bairro_interesse}`,
    c.valor && `valor pretendido ${c.valor}`,
    c.faixa_calculada && `faixa calculada no site ${c.faixa_calculada}`,
    c.horario && `melhor horário: ${c.horario}`,
    (c.procura_bairro || c.procura_quartos || c.procura_valor) && `procura: ${[c.procura_bairro, c.procura_quartos && `${c.procura_quartos} quarto(s)`, c.procura_valor].filter(Boolean).join(', ')}`,
    c.endereco && `endereço (só CRM): ${c.endereco}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export type ResultadoValidacao = { ok: true; lead: LeadValido } | { ok: false; robo: boolean; mensagem: string };

const TEMPO_MINIMO_MS = 2500;
const RE_EMAIL = /^[^\s@<>()"',;:]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const CHAVES_ORIGEM: (keyof OrigemLead)[] = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid', 'referrer', 'entrada',
];
const MAX_ORIGEM = MAX_VALOR_ORIGEM; // por valor (200)
const MAX_ORIGEM_TOTAL = 1200;

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '');

export function normalizarTelefone(v: string): string | undefined {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length !== 10 && d.length !== 11) return undefined;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99) return undefined;
  if (d.length === 11 && d[2] !== '9') return undefined;
  if (/^(\d)\1+$/.test(d.slice(2))) return undefined;
  return `55${d}`;
}

/** Lista branca de chaves de origem (UTM e ids de clique); aceita objeto ou JSON em texto. Nada além disso passa. */
export function lerOrigem(v: unknown): OrigemLead {
  let o: unknown = v;
  if (typeof v === 'string') {
    try {
      o = JSON.parse(v.slice(0, 4000));
    } catch {
      return {};
    }
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
  const r: OrigemLead = {};
  let total = 0;
  for (const k of CHAVES_ORIGEM) {
    const val = limparValorOrigem((o as Record<string, unknown>)[k], MAX_ORIGEM);
    if (!val || total + val.length > MAX_ORIGEM_TOTAL) continue;
    r[k] = val;
    total += val.length;
  }
  return r;
}

/** Linha curta de origem para a mensagem do CRM e o e-mail. */
export function resumoOrigem(o: OrigemLead): string {
  const partes: string[] = [];
  if (o.utm_source || o.utm_medium) partes.push(`${o.utm_source ?? '?'}/${o.utm_medium ?? '?'}`);
  if (o.utm_campaign) partes.push(`campanha ${o.utm_campaign}`);
  if (o.utm_term) partes.push(`termo ${o.utm_term}`);
  if (o.utm_content) partes.push(`conteúdo ${o.utm_content}`);
  for (const k of ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'] as const) if (o[k]) partes.push(`${k} ${o[k]}`);
  const ia = origemIA(o);
  if (ia) partes.push(`origem IA ${ia}`);
  if (!partes.length && o.referrer) partes.push(`veio de ${o.referrer}`);
  if (!partes.length) partes.push('acesso direto/orgânico');
  if (o.entrada) partes.push(`entrada ${o.entrada}`);
  return partes.join(' · ');
}

/** Contextos cujo formulário mostra a caixa de aceite (LGPD): o envio só vale com ela marcada. */
export const exigeAceiteLgpd = (contexto: string): boolean => contexto.startsWith('captacao:venda') || contexto.startsWith('captacao:anuncie') || contexto.startsWith('lancamento:');

export function validarLead(bruto: Record<string, unknown>, agora = Date.now()): ResultadoValidacao {
  // Robôs: campo isca preenchido ou envio rápido demais → finge sucesso, não envia nada.
  if (str(bruto.site, 200) !== '') return { ok: false, robo: true, mensagem: 'Recebido.' };
  const t = Number(str(bruto.t, 20));
  if (Number.isFinite(t) && t > 0 && agora - t < TEMPO_MINIMO_MS) return { ok: false, robo: true, mensagem: 'Recebido.' };
  const nome = str(bruto.nome, 80).replace(/\s+/g, ' ');
  if (nome.length < 2 || !/[A-Za-zÀ-ÿ]/.test(nome) || /https?:|www\./i.test(nome)) {
    return { ok: false, robo: false, mensagem: 'Informe seu nome.' };
  }
  const telefone = normalizarTelefone(str(bruto.telefone, 30));
  if (!telefone) return { ok: false, robo: false, mensagem: 'Informe um WhatsApp válido com DDD.' };
  const emailBruto = str(bruto.email, 120).toLowerCase();
  if (emailBruto && !RE_EMAIL.test(emailBruto)) return { ok: false, robo: false, mensagem: 'O e-mail parece incompleto.' };
  const codigoTxt = str(bruto.codigo, 10);
  let codigo: number | undefined;
  if (codigoTxt !== '') {
    codigo = Number(codigoTxt);
    if (!Number.isInteger(codigo) || codigo <= 0) return { ok: false, robo: false, mensagem: 'Imóvel não identificado.' };
  }
  const contexto = str(bruto.contexto, 60).replace(/[^a-z0-9:-]/gi, '') || (codigo ? 'imovel' : 'contato');
  const padrao = codigo ? `Tenho interesse no imóvel de código ${codigo}.` : 'Quero ajuda para encontrar um imóvel em Praia Grande.';
  const mensagem = str(bruto.mensagem, 1000) || padrao;
  const links = (mensagem.match(/https?:\/\//gi) ?? []).length;
  if (links > 2) return { ok: false, robo: true, mensagem: 'Recebido.' };
  const turnstile = str(bruto['cf-turnstile-response'], 2048) || undefined;
  const captacao = contexto.startsWith('captacao') ? lerCaptacao(bruto) : undefined;
  // "Venda seu imóvel" (roteiro 10/11) e formulários de lançamento (lista, ficha do CRM e Palazzo; release 1, 27/11/2026):
  // a página mostra a caixa de aceite (LGPD) e o servidor exige que ela venha MARCADA.
  if (exigeAceiteLgpd(contexto) && bruto.lgpd !== 'sim') {
    return { ok: false, robo: false, mensagem: 'Marque a autorização de contato (LGPD) para enviar.' };
  }
  const busca = contexto.startsWith('aviso-busca') ? str(bruto.busca, 300).replace(/[<>"]/g, '') || undefined : undefined;
  return {
    ok: true,
    lead: { nome, telefone, email: emailBruto || undefined, mensagem, codigo, contexto, origem: lerOrigem(bruto.origem), turnstile, captacao, ...(busca ? { busca } : {}) },
  };
}
