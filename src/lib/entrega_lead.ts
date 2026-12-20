// Entrega do lead: Turnstile (anti-robô), cópia por e-mail (Brevo) e ImobDeal (POST /portal/form-response).
// Regra do Samuel (06/11): nenhum lead pode se perder. O e-mail sai SEMPRE (quando ligado); o ImobDeal só com
// LEAD_IMOBDEAL=1 (campos a confirmar com o suporte). Um canal falhar não derruba o outro.
import { config, MARCA, segredo } from './config';
import type { LeadValido } from './lead';
import { ETIQUETA_INTENCAO, resumoCaptacao, resumoOrigem } from './lead';
import { canalOrigem } from './origem';

export interface ImovelDoLead {
  id: string;
  codigo: number;
  titulo: string;
  url: string;
  bairro?: string;
}

const TIMEOUT_MS = 10000;

// ---------------------------------------------------------------- Turnstile
export type ResultadoTurnstile = 'ok' | 'falhou' | 'desligado';

/** Valida o token no servidor (siteverify). Sem segredo configurado = desligado (o lead segue com isca + tempo + limite). */
export async function verificarTurnstile(token: string | undefined, ip: string): Promise<ResultadoTurnstile> {
  const secret = segredo('TURNSTILE_SECRET_KEY');
  if (!secret || !config().turnstileSiteKey) return 'desligado';
  if (!token) return 'falhou';
  try {
    const corpo = new FormData();
    corpo.append('secret', secret);
    corpo.append('response', token);
    if (ip && ip !== 'desconhecido') corpo.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: corpo, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const j = (await r.json()) as { success?: boolean };
    return j.success === true ? 'ok' : 'falhou';
  } catch {
    // Cloudflare fora do ar não pode fazer o lead se perder: segue com as outras proteções.
    return 'desligado';
  }
}

// ---------------------------------------------------------------- e-mail (Brevo)
function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

function foneVisivel(d: string): string {
  const n = d.startsWith('55') ? d.slice(2) : d;
  return n.length === 11 ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` : `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
}

export function montarEmail(lead: LeadValido, imovel: ImovelDoLead | undefined, teste: boolean, suspeito = false): { assunto: string; html: string; texto: string } {
  const prefixo = `${teste ? '[TESTE] não responder · ' : ''}${suspeito ? '[anti-robô não confirmou] ' : ''}`;
  const alvo = imovel ? `Cód. ${imovel.codigo}` : lead.contexto;
  const assunto = `${prefixo}Lead do site: ${lead.nome} · ${alvo}`;
  const zap = `https://wa.me/${lead.telefone}`;
  const linhas: [string, string][] = [
    ['Nome', lead.nome],
    ['WhatsApp', `${foneVisivel(lead.telefone)} (${zap})`],
    ['E-mail', lead.email ?? '(não informado)'],
    ['Imóvel', imovel ? `${imovel.codigo} · ${imovel.titulo}${imovel.bairro ? ` · ${imovel.bairro}` : ''}` : '(formulário geral)'],
    ['Link', imovel ? imovel.url : ''],
    ['Formulário', lead.contexto],
    ['Imóvel do proprietário', resumoCaptacao(lead.captacao)],
    ['Busca sem resultado', lead.busca ?? ''],
    ['Origem', resumoOrigem(lead.origem)],
    ['Anti-robô', suspeito ? 'NÃO confirmado (Turnstile): confira antes de responder; não foi ao CRM' : 'confirmado'],
    ['Mensagem', lead.mensagem],
  ];
  const texto = [teste ? '*** TESTE — NÃO RESPONDER ***\n' : '', ...linhas.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), '', `Enviado pelo site laupp.com.br em ${new Date().toISOString()}`].join('\n');
  const html = [
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0E2A38">',
    teste ? '<p style="background:#fde68a;padding:8px"><b>TESTE — NÃO RESPONDER</b></p>' : '',
    `<h2 style="margin:0 0 12px">Novo contato pelo site</h2><table cellpadding="6" style="border-collapse:collapse">`,
    ...linhas
      .filter(([, v]) => v)
      .map(([k, v]) => `<tr><td style="color:#5b6b75;vertical-align:top"><b>${esc(k)}</b></td><td>${k === 'Link' || k === 'WhatsApp' ? esc(v).replace(/(https:\/\/[^\s)]+)/, '<a href="$1">$1</a>') : esc(v).replace(/\n/g, '<br>')}</td></tr>`),
    '</table>',
    `<p><a href="${esc(zap)}" style="background:#25D366;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px">Responder no WhatsApp</a></p>`,
    `<p style="color:#5b6b75;font-size:12px">Enviado pelo site laupp.com.br · ${esc(new Date().toISOString())}</p></div>`,
  ].join('');
  return { assunto, html, texto };
}

export async function enviarEmailLead(lead: LeadValido, imovel: ImovelDoLead | undefined, teste = false, suspeito = false): Promise<boolean> {
  const cfg = config();
  const chave = segredo('BREVO_API_KEY');
  if (!cfg.leadEmail || !chave) return false;
  const { assunto, html, texto } = montarEmail(lead, imovel, teste, suspeito);
  const corpo = {
    sender: { name: 'Site Laupp Imóveis', email: 'corretor.laupp@gmail.com' },
    to: [{ email: cfg.leadEmailPara, name: MARCA.corretor }],
    ...(lead.email ? { replyTo: { email: lead.email, name: lead.nome } } : {}),
    subject: assunto,
    htmlContent: html,
    textContent: texto,
    tags: ['site-lead'],
  };
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': chave, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return r.status === 201 || r.status === 202 || r.ok;
}

// ---------------------------------------------------------------- ImobDeal
/**
 * Corpo do POST /portal/form-response. Guia do suporte: "nome, telefone, e-mail, mensagem, id do imóvel".
 * Os nomes abaixo são os mesmos que o portal oficial do ImobDeal usa no formulário (name, phone, email, message,
 * buildingId — vistos no site público de um cliente em 06/11), mas o portal envia por Server Action, então o corpo
 * REAL não é visível: confirmar com o suporte (docs/PERGUNTA_SUPORTE_IMOBDEAL_LEAD.md) antes de LEAD_IMOBDEAL=1.
 */
export function corpoImobdeal(lead: LeadValido, imovel: ImovelDoLead | undefined): Record<string, unknown> {
  const rodape = [`[Site laupp.com.br · ${imovel ? imovel.url : lead.contexto}]`, ...(lead.busca ? [`[Busca sem resultado: ${lead.busca}]`] : []), `[Origem: ${canalOrigem(lead.origem)} · ${resumoOrigem(lead.origem)}]`].join('\n');
  return {
    name: lead.nome,
    phone: lead.telefone,
    ...(lead.email ? { email: lead.email } : {}),
    message: `${lead.mensagem}\n\n${rodape}`,
    ...(imovel ? { buildingId: imovel.id } : {}),
  };
}

/**
 * Corpo do WEBHOOK DA ROLETA (docs/WEBHOOK_ROLETA_FORMATO.md, 06/11): chaves em PT e EN que o ImobDeal reconhece
 * (nome/name, telefone/phone, email, mensagem, building_id) + origem/UTM, formulário e página. Sem IP e sem CPF (LGPD).
 */
export function corpoWebhook(lead: LeadValido, imovel: ImovelDoLead | undefined, agora = new Date()): Record<string, unknown> {
  const o = lead.origem;
  const pagina = imovel?.url ?? `${'https://laupp.com.br'}${o.entrada ?? '/'}`;
  const resumo = resumoOrigem(o);
  // "Venda seu imóvel" (roteiro 10/11): origem própria + etiqueta pela intenção (investidor / permuta / anúncio).
  const venda = lead.contexto.startsWith('captacao:venda');
  const etiqueta = venda ? ETIQUETA_INTENCAO[lead.captacao?.intencao ?? ''] : undefined;
  // A etiqueta também vai no fim da origem: se o webhook ignorar "tags", uma automação por origem ainda consegue etiquetar.
  const origemTexto = venda ? `site: vender imóvel${etiqueta ? ` · ${etiqueta}` : ''}` : canalOrigem(o);
  return {
    nome: lead.nome,
    name: lead.nome,
    // ImobDeal grava o telefone nacional (o lead de teste do próprio painel manda 11 dígitos, sem 55): 23/11/2026.
    telefone: foneNacional(lead.telefone),
    phone: foneNacional(lead.telefone),
    ...(lead.email ? { email: lead.email } : {}),
    mensagem: `${lead.mensagem}

[Site laupp.com.br · ${pagina}]${lead.busca ? `\n[Busca sem resultado: ${lead.busca}]` : ''}
[Origem: ${canalOrigem(o)} · ${resumo}]`,
    ...(lead.busca ? { busca: lead.busca } : {}),
    ...(imovel?.id ? { building_id: imovel.id } : {}),
    ...(imovel ? { imovel_codigo: String(imovel.codigo) } : {}),
    origem: origemTexto,
    source: origemTexto,
    ...(etiqueta ? { tags: [etiqueta], interesse: etiqueta } : {}),
    ...(o.utm_source ? { utm_source: o.utm_source } : {}),
    ...(o.utm_medium ? { utm_medium: o.utm_medium } : {}),
    ...(o.utm_campaign ? { utm_campaign: o.utm_campaign } : {}),
    ...(o.utm_term ? { utm_term: o.utm_term } : {}),
    ...(o.utm_content ? { utm_content: o.utm_content } : {}),
    ...(o.gclid ? { gclid: o.gclid } : {}),
    ...(o.fbclid ? { fbclid: o.fbclid } : {}),
    ...(o.referrer ? { referrer: o.referrer } : {}),
    ...(lead.captacao ?? {}),
    ...(lead.captacao ? { observacao: resumoCaptacao(lead.captacao) } : {}),
    formulario: lead.contexto,
    pagina,
    data_envio: agora.toISOString(),
  };
}

/** "5513999990000" -> "13999990000" (formato que o próprio ImobDeal usa no lead de teste da roleta). */
export const foneNacional = (t: string): string => (/^55\d{10,11}$/.test(t) ? t.slice(2) : t);

/** Roleta certa: "captacao" (anunciar meu imóvel) → roleta de CAPTAÇÃO; o resto → roleta SITE. */
function urlWebhook(lead: LeadValido): string {
  return lead.contexto.startsWith('captacao') ? segredo('IMOBDEAL_WEBHOOK_CAPTACAO') : segredo('IMOBDEAL_WEBHOOK_SITE');
}

export async function enviarAoImobDeal(lead: LeadValido, imovel: ImovelDoLead | undefined): Promise<boolean> {
  const cfg = config();
  if (!cfg.leadImobdeal) return false;
  const webhook = urlWebhook(lead);
  if (/^https:\/\/[a-z0-9.-]+\/api\/leads\/webhook\/[A-Za-z0-9_-]+$/.test(webhook)) {
    const w = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(corpoWebhook(lead, imovel)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return w.ok;
  }
  // Alternativa (sem webhook configurado): POST /portal/form-response do guia do suporte.
  const r = await fetch(`${cfg.apiBase}/portal/form-response`, {
    method: 'POST',
    headers: { 'x-tenant': cfg.tenant, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(corpoImobdeal(lead, imovel)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return r.status === 201 || r.ok;
}

// ---------------------------------------------------------------- Imob8 (envio direto)
const RE_IMOB8_URL = /^https:\/\/[a-z0-9.-]+\/p\/api\/site\/[a-z0-9-]+\/interesse$/;

/**
 * Corpo do POST do Imob8 (POST <host>/p/api/site/<slug>/interesse; JSON).
 * O Imob8 aceita name|nome, email, phone|telefone, message|mensagem e propertyCode|codigo.
 * A mensagem reutiliza o mesmo texto + rodapé da corpoWebhook, para o corretor ver a mesma origem.
 * Sem IP e sem CPF (LGPD). Função pura, testável.
 */
export function corpoImob8(lead: LeadValido, imovel: ImovelDoLead | undefined): Record<string, unknown> {
  const o = lead.origem;
  const pagina = imovel?.url ?? `${'https://laupp.com.br'}${o.entrada ?? '/'}`;
  return {
    name: lead.nome,
    // O Imob8 aceita phone|telefone: vai o nacional (mesmo formato do ImobDeal).
    phone: foneNacional(lead.telefone),
    ...(lead.email ? { email: lead.email } : {}),
    message: `${lead.mensagem}

[Site laupp.com.br · ${pagina}]${lead.busca ? `\n[Busca sem resultado: ${lead.busca}]` : ''}
[Origem: ${canalOrigem(o)} · ${resumoOrigem(o)}]`,
    ...(imovel?.codigo ? { propertyCode: String(imovel.codigo) } : {}),
    origem: 'site',
    formulario: lead.contexto,
    pagina,
    ...(o.utm_source ? { utm_source: o.utm_source } : {}),
    ...(o.utm_medium ? { utm_medium: o.utm_medium } : {}),
    ...(o.utm_campaign ? { utm_campaign: o.utm_campaign } : {}),
    ...(o.utm_term ? { utm_term: o.utm_term } : {}),
    ...(o.utm_content ? { utm_content: o.utm_content } : {}),
    ...(o.gclid ? { gclid: o.gclid } : {}),
    ...(o.fbclid ? { fbclid: o.fbclid } : {}),
    ...(o.referrer ? { referrer: o.referrer } : {}),
    ...(lead.captacao ?? {}),
    ...(lead.captacao ? { observacao: resumoCaptacao(lead.captacao) } : {}),
  };
}

/**
 * Chave de idempotência estável do Imob8: sha256 hex curto (32 caracteres) de telefone + (código ou contexto) + dia UTC.
 * Mesmo lead no mesmo dia devolve a mesma chave (sem duplicar no Imob8); outro telefone/imóvel/dia muda.
 * Usa crypto.subtle (ambiente Cloudflare Workers); por isso é async.
 */
export async function chaveIdempotenciaImob8(lead: LeadValido, imovel: ImovelDoLead | undefined, agora: Date): Promise<string> {
  const dia = agora.toISOString().slice(0, 10); // YYYY-MM-DD em UTC
  const alvo = imovel?.codigo ? `imovel:${imovel.codigo}` : lead.contexto;
  const bruto = `${foneNacional(lead.telefone)}|${alvo}|${dia}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bruto));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

/**
 * Envia o lead direto ao Imob8 (decisão do Samuel: sem webhook/roleta do ImobDeal).
 * Sem flag, sem URL válida ou com erro de rede: devolve false e NUNCA lança (um canal falhar não derruba o outro).
 */
export async function enviarAoImob8(lead: LeadValido, imovel: ImovelDoLead | undefined): Promise<boolean> {
  try {
    const cfg = config();
    if (!cfg.leadImob8) return false;
    if (!RE_IMOB8_URL.test(cfg.imob8LeadUrl)) return false;
    const r = await fetch(cfg.imob8LeadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        accept: 'application/json',
        'Idempotency-Key': await chaveIdempotenciaImob8(lead, imovel, new Date()),
      },
      body: JSON.stringify(corpoImob8(lead, imovel)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return r.status === 201 || r.ok;
  } catch {
    return false;
  }
}
