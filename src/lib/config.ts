// Configuração do site lida das variáveis de ambiente da Cloudflare.
// Nenhum segredo aqui: só chaves liga/desliga e IDs públicos. Segredos (Brevo, Turnstile) são lidos só no servidor
// por `segredo()` e vêm de "secrets" do Pages gravados pelo Chaveiro.
import { env as envWorkers } from 'cloudflare:workers';

type Ambiente = 'producao' | 'teste' | 'dev';

/** Host oficial. Em produção, só ele é indexável; *.pages.dev vira espelho com noindex e canonical para cá. */
export const HOST_OFICIAL = 'laupp.com.br';

function lerEnv(): Record<string, unknown> {
  // No Pages (modo avançado) o _worker.js guarda o env do request em globalThis.__LAUPP_ENV.
  const dePages = (globalThis as { __LAUPP_ENV?: Record<string, unknown> }).__LAUPP_ENV ?? {};
  return { ...(envWorkers as Record<string, unknown>), ...dePages };
}

function texto(nome: string, padrao: string): string {
  const v = lerEnv()[nome];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : padrao;
}

/** Segredo do servidor (nunca vai ao HTML). Vazio = não configurado. */
export function segredo(nome: 'BREVO_API_KEY' | 'TURNSTILE_SECRET_KEY' | 'IMOBDEAL_WEBHOOK_SITE' | 'IMOBDEAL_WEBHOOK_CAPTACAO' | 'META_CAPI_TOKEN' | 'META_CAPI_TEST_CODE'): string {
  return texto(nome, '');
}

export interface ConfigSite {
  ambiente: Ambiente;
  /** true = teste/dev: noindex em tudo e robots com Disallow: / (o host também conta: ver `indexavelNoHost`). */
  bloquearIndexacao: boolean;
  /** LEAD_DRY_RUN=1: valida o lead e responde ok, sem enviar nada (nem e-mail, nem ImobDeal). */
  leadDryRun: boolean;
  /** LEAD_IMOBDEAL=1 liga o envio ao ImobDeal: webhook da ROLETA (segredo IMOBDEAL_WEBHOOK_SITE/_CAPTACAO) e,
   *  só se não houver webhook, POST /portal/form-response (alternativa, campos a confirmar com o suporte). */
  leadImobdeal: boolean;
  /** LEAD_IMOB8=1 liga o envio direto ao Imob8 (POST em IMOB8_LEAD_URL, sem webhook/roleta do ImobDeal). */
  leadImob8: boolean;
  /** IMOB8_LEAD_URL: endereço público do endpoint do Imob8 (vazio = desligado). */
  imob8LeadUrl: string;
  /** LEAD_EMAIL=0 desliga a cópia por e-mail (padrão: ligada). */
  leadEmail: boolean;
  leadEmailPara: string;
  /** SAMY_ATIVA=1 liga a Samy (fase futura). Hoje sempre 0. */
  samyAtiva: boolean;
  /** SAMY_PRECO_MAX: venda com preço abaixo disso é atendida pela Samy (padrão 350000; 0 desliga a regra). */
  samyPrecoMax: number;
  /** IMOBDEAL_FONTE=local usa dev-data/*.json (só em `astro dev`). */
  fonteLocal: boolean;
  /** FONTE_IMOVEIS=crm lê os imóveis da API pública do CRM Imob8 (src/lib/crm_imob8.ts). Padrão 'imobdeal' (portal atual). */
  fonteImoveis: 'imobdeal' | 'crm';
  tenant: string;
  apiBase: string;
  /** Chave pública do Turnstile (vazia = widget desligado). */
  turnstileSiteKey: string;
  /** ID do GA4 (G-XXXX). Vazio = métricas do Google desligadas (sem script, sem banner). */
  ga4Id: string;
  /** META_PIXEL_ID (só dígitos). Vazio = Pixel da Meta desligado. Só carrega depois do aceite de cookies. */
  metaPixelId: string;
  /** META_PIXEL_TESTE=1 (prévia): o Pixel só carrega com ?pixel_teste=1 na URL, para teste sem sujar os dados. */
  metaPixelTeste: boolean;
  /** Chave pública do IndexNow (o arquivo /{chave}.txt é servido pelo site). */
  indexNowKey: string;
  /** Token PÚBLICO do Cloudflare Web Analytics (beacon sem cookie). Vazio = desligado. */
  cfWebAnalytics: string;
  /** COOKIE_DEMO=1 (só prévia/teste, nunca produção): mostra o aviso de cookies sem carregar medição alguma. */
  cookieDemo: boolean;
  /** AREA_CLIENTE=1 liga a área do cliente. Em PRODUÇÃO o padrão é DESLIGADA (só liga com KV + envio real pela Brevo). */
  areaCliente: boolean;
}

export function config(): ConfigSite {
  const amb = texto('AMBIENTE', 'teste');
  const ambiente: Ambiente = amb === 'producao' ? 'producao' : amb === 'dev' ? 'dev' : 'teste';
  return {
    ambiente,
    bloquearIndexacao: ambiente !== 'producao',
    // Segurança: só desliga o modo teste do lead se a variável for exatamente "0".
    leadDryRun: texto('LEAD_DRY_RUN', '1') !== '0',
    leadImobdeal: texto('LEAD_IMOBDEAL', '0') === '1',
    leadImob8: texto('LEAD_IMOB8', '0') === '1',
    imob8LeadUrl: texto('IMOB8_LEAD_URL', ''),
    leadEmail: texto('LEAD_EMAIL', '1') !== '0',
    leadEmailPara: texto('LEAD_EMAIL_PARA', 'corretor.laupp@gmail.com'),
    samyAtiva: texto('SAMY_ATIVA', '0') === '1',
    samyPrecoMax: /^\d{1,9}$/.test(texto('SAMY_PRECO_MAX', '')) ? Number(texto('SAMY_PRECO_MAX', '')) : 350000,
    fonteImoveis: texto('FONTE_IMOVEIS', 'imobdeal').toLowerCase() === 'crm' ? 'crm' : 'imobdeal',
    fonteLocal: import.meta.env.DEV && texto('IMOBDEAL_FONTE', 'api') === 'local',
    tenant: 'laupp',
    apiBase: 'https://api.imobdeal.com.br',
    turnstileSiteKey: texto('TURNSTILE_SITE_KEY', ''),
    metaPixelId: /^\d{10,20}$/.test(texto('META_PIXEL_ID', '')) ? texto('META_PIXEL_ID', '') : '',
    metaPixelTeste: ambiente !== 'producao' && texto('META_PIXEL_TESTE', '0') === '1',
    ga4Id: /^G-[A-Z0-9]{4,16}$/.test(texto('GA4_ID', '')) ? texto('GA4_ID', '') : '',
    indexNowKey: texto('INDEXNOW_KEY', ''),
    cfWebAnalytics: /^[a-f0-9]{32}$/i.test(texto('CF_WA_TOKEN', '')) ? texto('CF_WA_TOKEN', '') : '',
    cookieDemo: ambiente !== 'producao' && texto('COOKIE_DEMO', '0') === '1',
    areaCliente: texto('AREA_CLIENTE', ambiente === 'producao' ? '0' : '1') === '1',
  };
}

/** Pode indexar ESTE pedido? Só em produção E no host oficial (pages.dev e www ficam de fora). */
/** B2: o job do snapshot renderiza em localhost com AMBIENTE=producao e SNAPSHOT_RENDER=1 (só no CI) para o HTML sair indexável, como em laupp.com.br. */
export function renderDeSnapshot(host: string): boolean {
  const h = host.toLowerCase();
  return config().ambiente === 'producao' && texto('SNAPSHOT_RENDER', '0') === '1' && (h === 'localhost' || h === '127.0.0.1');
}

export function indexavelNoHost(host: string): boolean {
  return config().ambiente === 'producao' && host.toLowerCase() === HOST_OFICIAL;
}

/**
 * Identidade própria da Laupp, IGUAL ao Perfil da Empresa no Google (NAP, 06/11/2026):
 * "Samuel Laupp - Imóveis Praia Grande", (13) 98182-3465, CRECI-SP 200890-F, área atendida Praia Grande/SP
 * (o Perfil é "sem local físico, atendimento no local do cliente": por isso o schema NÃO tem rua nem CEP).
 */
export const MARCA = {
  nome: 'Samuel Laupp - Imóveis Praia Grande',
  nomeCurto: 'SAMUEL LAUPP',
  slogan: 'IMÓVEIS · PRAIA GRANDE',
  corretor: 'Samuel Laupp',
  creci: '200890-F',
  cidade: 'Praia Grande',
  uf: 'SP',
  telefone: '+55 13 98182-3465',
  /** Com espaço e hífen que não quebram (o número nunca fica partido em duas linhas). */
  telefoneVisivel: '(13) 98182‑3465',
  telefoneLink: 'tel:+5513981823465',
  /** 2º telefone público (Samuel autorizou publicar os dois em 04/12/2026). */
  telefone2: '+55 13 99673-4672',
  telefone2Visivel: '(13) 99673‑4672',
  telefone2Link: 'tel:+5513996734672',
  instagram: 'https://www.instagram.com/samuellaupp',
  facebook: 'https://www.facebook.com/brokerlitoral',
  tiktok: 'https://www.tiktok.com/@samuellaupp',
  youtube: 'https://www.youtube.com/@samuellaupp',
  perfilGoogle: 'https://g.page/laupp',
  avaliarGoogle: 'https://g.page/r/CeJmsIT0xLn5EBE/review',
  // Fonte: Perfil da Empresa no Google (g.page/laupp). Número CONFIRMADO pelo Samuel em 20/12/2026 (via imob8). Conferir/atualizar a cada trimestre.
  notaGoogle: '4,9',
  avaliacoesGoogle: 75,
  desde: 2016, // 15/11/2026 (Samuel): "não é 2008; estamos em 2026, 10 anos de corretor". Antes: 2008.
  horario: 'Todos os dias, das 8h às 17h',
  /** Só para quando a API não manda o número do corretor. */
  whatsappPadrao: '5513981823465',
} as const;

/**
 * Link do Perfil da Empresa no Google para o `sameAs` do schema (RealEstateAgent e Person) e o link do rodapé.
 * VAZIO DE PROPÓSITO (SEO local 09/11, Parte 3 item 5): o link precisa ser CONFIRMADO PELO SAMUEL (abrir o Perfil logado
 * em corretor.laupp → Compartilhar → copiar o link do perfil, de preferência o https://www.google.com/maps?cid=... ou o
 * https://maps.app.goo.gl/...). O `g.page/laupp` acima (MARCA.perfilGoogle) não foi conferido e fica FORA do schema até lá.
 * Nunca colocar aqui link de outra empresa, nem inventar endereço ou nota de avaliação.
 */
// 10/11 (Samuel: "link do perfil você sabe"): conferido — g.page/laupp e o link de avaliação g.page/r/CeJmsIT0xLn5EBE
// levam ao MESMO lugar no Google Maps (CID 0xf9b9c4f484b066e2 = 17994630340612744930). Forma canônica com o CID.
export const PERFIL_GOOGLE_SAMEAS = 'https://www.google.com/maps?cid=17994630340612744930';

/** Página "Venda seu imóvel": só entra em PRODUÇÃO depois do OK do Samuel no texto (roteiro 10/11). No teste aparece sempre. */
export const VENDA_APROVADA = false;
export const vendaVisivel = (): boolean => VENDA_APROVADA || config().ambiente !== 'producao';

/** Redesign da 1ª tela da home (13/11/2026): só aparece em PRODUÇÃO depois do OK do Samuel. No teste/prévia aparece sempre.
 *  Para promover: trocar para true, npm test, node scripts/publicar_teste.mjs --producao. */
export const REDESIGN_HOME_APROVADO = true;
export const redesignHomeVisivel = (): boolean => REDESIGN_HOME_APROVADO || config().ambiente !== 'producao';

export const SAME_AS: string[] = [MARCA.instagram, MARCA.facebook, MARCA.tiktok, MARCA.youtube, ...(PERFIL_GOOGLE_SAMEAS ? [PERFIL_GOOGLE_SAMEAS] : [])];
