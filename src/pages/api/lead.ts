// POST /api/lead — recebe o formulário, valida no servidor (isca, tempo, limite por IP, Turnstile) e entrega:
//   1) cópia por e-mail para o corretor (Brevo) — SEMPRE que configurada;
//   2) ImobDeal (POST /portal/form-response) — só com LEAD_IMOBDEAL=1;
//   3) Imob8 (POST direto p/ IMOB8_LEAD_URL) — só com LEAD_IMOB8=1 (decisão do Samuel: sem webhook/roleta).
// O visitante só vê erro se TODOS os canais falharem; mesmo assim recebe o WhatsApp para não perder o contato.
// MODO TESTE: LEAD_DRY_RUN=1 (padrão quando a variável não existe) → valida e responde ok SEM enviar nada.
import type { APIRoute } from 'astro';
import { config, MARCA } from '../../lib/config';
import { obterPortal, porCodigo, urlImovel } from '../../lib/dados';
import { validarLead } from '../../lib/lead';
import { enviarAoImob8, enviarAoImobDeal, enviarEmailLead, verificarTurnstile, type ImovelDoLead } from '../../lib/entrega_lead';
import { ORIGEM_CANONICA } from '../../lib/seo';
import { enviarLeadMeta, eventoIdValido } from '../../lib/meta_capi';

export const prerender = false;

// Limite simples por IP, em memória do isolate: 5 envios a cada 10 minutos.
const JANELA_MS = 10 * 60 * 1000;
const MAX_POR_JANELA = 5;
const envios = new Map<string, number[]>();

function excedeuLimite(ip: string): boolean {
  const agora = Date.now();
  const recentes = (envios.get(ip) ?? []).filter((t) => agora - t < JANELA_MS);
  envios.set(ip, [...recentes, agora]);
  if (envios.size > 5000) envios.clear();
  return recentes.length >= MAX_POR_JANELA;
}

interface Corpo {
  ok: boolean;
  mensagem: string;
  whatsapp?: string;
}

const ZAP_PADRAO = `https://wa.me/${MARCA.whatsappPadrao}?text=${encodeURIComponent('Olá, Samuel! Vim pelo site laupp.com.br.')}`;

function responder(querJson: boolean, status: number, corpo: Corpo, voltar?: string): Response {
  if (!querJson && voltar && corpo.ok) return new Response(null, { status: 303, headers: { Location: voltar } });
  if (!querJson) {
    const extra = corpo.whatsapp ? `\nWhatsApp: ${corpo.whatsapp}` : '';
    return new Response(`${corpo.mensagem}${extra}\n`, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/** Só aceita voltar para uma página do próprio site. */
function voltarPara(bruto: unknown, padrao: string): string {
  const v = typeof bruto === 'string' ? bruto : '';
  return /^\/[a-z0-9/_-]{0,200}$/i.test(v) ? `${v}?enviado=1#contato` : padrao;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const cfg = config();
  const tipo = request.headers.get('content-type') ?? '';
  const querJson = tipo.includes('application/json') || (request.headers.get('accept') ?? '').includes('application/json');
  const ip = request.headers.get('cf-connecting-ip') ?? clientAddress ?? 'desconhecido';
  if (excedeuLimite(ip)) {
    return responder(querJson, 429, { ok: false, mensagem: 'Muitos envios seguidos. Tente de novo em alguns minutos ou chame no WhatsApp.', whatsapp: ZAP_PADRAO });
  }

  let bruto: Record<string, unknown>;
  try {
    if (tipo.includes('application/json')) {
      const j: unknown = await request.json();
      bruto = j && typeof j === 'object' && !Array.isArray(j) ? (j as Record<string, unknown>) : {};
    } else {
      bruto = Object.fromEntries((await request.formData()).entries());
    }
  } catch {
    return responder(querJson, 400, { ok: false, mensagem: 'Não foi possível ler o formulário.', whatsapp: ZAP_PADRAO });
  }

  const v = validarLead(bruto);
  if (!v.ok) return responder(querJson, v.robo ? 200 : 422, { ok: v.robo, mensagem: v.mensagem });
  const lead = v.lead;

  // Imóvel (opcional): conferido na MESMA leitura do /portal (cache 120 s).
  let imovel: ImovelDoLead | undefined;
  if (lead.codigo !== undefined) {
    try {
      const portal = await obterPortal();
      const card = porCodigo(portal, lead.codigo);
      // Imóvel que acabou de sair da lista (a ficha fica em cache mais tempo que a lista): o contato NÃO se perde —
      // segue com o código informado, do mesmo jeito de quando o ImobDeal está fora do ar.
      imovel = card
        ? { id: card.id, codigo: card.codigo, titulo: card.titulo, url: `${ORIGEM_CANONICA}${urlImovel(card)}`, bairro: card.bairro }
        : { id: '', codigo: lead.codigo, titulo: '(imóvel fora da lista no momento)', url: `${ORIGEM_CANONICA}/imovel/${lead.codigo}` };
    } catch {
      // ImobDeal fora do ar: o lead NÃO se perde — segue só por e-mail, com o código informado.
      imovel = { id: '', codigo: lead.codigo, titulo: '(lista indisponível no momento)', url: `${ORIGEM_CANONICA}/imovel/${lead.codigo}` };
    }
  }
  const voltar = voltarPara(bruto.voltar, imovel ? `${new URL(imovel.url).pathname}?enviado=1#contato` : '/contato?enviado=1#contato');

  if (cfg.leadDryRun) {
    return responder(querJson, 200, { ok: true, mensagem: 'Recebi seu contato (modo teste: nada foi enviado ao CRM).' }, voltar);
  }

  // Turnstile em modo BRANDO (regra do Samuel: nenhum lead pode se perder): se não confirmar, o lead ainda sai por
  // e-mail, marcado "[anti-robô não confirmou]", mas NÃO entra no CRM. Isca, tempo mínimo e limite por IP continuam.
  const anti = await verificarTurnstile(lead.turnstile, ip);
  const suspeito = anti === 'falhou';
  const teste = /\[TESTE\]/i.test(lead.nome);
  // API de Conversões (09/11): Lead pelo servidor com o MESMO event_id do Pixel; só com aceite de "Anúncios"; nunca dado pessoal.
  const eventoId = eventoIdValido(bruto.evento_id);
  const [email, crm, imob8] = await Promise.allSettled([
    enviarEmailLead(lead, imovel, teste, suspeito),
    teste || suspeito ? Promise.resolve(false) : enviarAoImobDeal(lead, imovel), // teste/suspeito nunca vai ao CRM
    teste || suspeito ? Promise.resolve(false) : enviarAoImob8(lead, imovel), // teste/suspeito nunca vai ao CRM
    teste || suspeito || !eventoId
      ? Promise.resolve(false)
      : enviarLeadMeta({ eventoId, urlPagina: request.headers.get('referer') ?? ORIGEM_CANONICA, ip, navegador: request.headers.get('user-agent') ?? '', cookies: request.headers.get('cookie') ?? '', codigo: imovel?.codigo, contexto: lead.contexto }),
  ]);
  const emailOk = email.status === 'fulfilled' && email.value;
  const crmOk = (crm.status === 'fulfilled' && crm.value) || (imob8.status === 'fulfilled' && imob8.value);
  if (!emailOk && !crmOk) {
    return responder(querJson, 502, { ok: false, mensagem: 'Não consegui registrar agora. Me chame no WhatsApp, por favor: respondo rápido.', whatsapp: ZAP_PADRAO });
  }
  return responder(
    querJson,
    200,
    { ok: true, mensagem: 'Recebi seu contato. Respondo pelo WhatsApp em breve. Se preferir, me chame agora no WhatsApp.', whatsapp: ZAP_PADRAO },
    voltar,
  );
};

export const ALL: APIRoute = () => new Response('Método não permitido', { status: 405, headers: { Allow: 'POST' } });
