// Métricas do site (GA4) com consentimento LGPD — vanilla-cookieconsent 3.1.0 + Consent Mode v2 (modo AVANÇADO, 19/11/2026):
//   - o gtag.js carrega logo na chegada com `consent default` TUDO NEGADO (ad_storage, ad_user_data, ad_personalization,
//     analytics_storage) ANTES de qualquer config: sem aceite o Google só recebe pings sem cookie e estima o resto;
//   - quem já aceitou antes: o `consent update granted` roda no carregamento (lê o cookie da escolha, sem esperar a biblioteca);
//   - "Aceito" → consent update 'granted' (medição → analytics_storage; anúncios → ad_*) e liga web-vitals;
//   - eventos: generate_lead, whatsapp_click, phone_click, view_item (código do imóvel), search (filtros);
//   - Web Vitals (LCP, INP, CLS) vão para o GA4 só com aceite. O Cloudflare Web Analytics (sem cookie) é à parte.
// Só roda se o <html> tiver data-ga4 (o servidor só põe com GA4_ID configurado e no site oficial).
// META PIXEL (06/11/2026): mesma regra de consentimento. Categoria "anuncios": sem aceite NADA da Meta carrega. Eventos:
//   PageView (toda página), ViewContent (ficha: content_ids, content_type home_listing, value, BRL, content_category = bairro),
//   Search (lista com filtros), Lead (formulário enviado com sucesso), Contact (clique no WhatsApp/telefone), Schedule ("Agendar
//   visita" seguido de envio). Nunca nome, telefone, e-mail ou endereço. Cada evento leva eventID (deduplicar com a futura
//   Conversions API, ver docs/META_PIXEL_V5.md).
import { origemIA } from '../lib/origem';
import { CONSENTIMENTO_PADRAO, categoriasDoCookie, sinaisPorCategorias } from '../lib/consentimento';

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: Gtag;
  }
}

const raiz = document.documentElement;
const GA4 = raiz.dataset.ga4 ?? '';
// Prévia: só o aviso de cookies aparece (data-cookie-demo); nenhuma medição é carregada sem GA4.
const DEMO = raiz.dataset.cookieDemo === '1';
const PIXEL = raiz.dataset.metaPixel ?? '';
// Prévia: o Pixel só é aceito com ?pixel_teste=1 (teste sem sujar os dados reais).
const PIXEL_OK = !!PIXEL && (raiz.dataset.metaTeste !== '1' || new URLSearchParams(location.search).has('pixel_teste'));
let ligado = false;
let metaLigado = false;
// Schedule só vale se o envio vier logo após o clique em "Agendar visita" (M5 do laudo: desistiu e enviou outro formulário = Lead comum).
const JANELA_AGENDAR_MS = 5 * 60 * 1000;
let agendarAte = 0;

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: unknown };
const idEvento = (): string => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
function meta(evento: string, params: Record<string, unknown> = {}, eventID = idEvento()): void {
  const f = (window as unknown as { fbq?: Fbq }).fbq;
  if (metaLigado && f) f('track', evento, params, { eventID });
}

function ligarMeta(): void {
  if (metaLigado || !PIXEL_OK) return;
  metaLigado = true;
  // Laudo 19/11 (M2): aceitou de novo depois de revogar = o pixel já está carregado; só devolve o consentimento.
  const ja = (window as unknown as { fbq?: Fbq }).fbq;
  if (ja) {
    ja('consent', 'grant');
    return;
  }
  // Carregador oficial do Pixel (fbevents.js), reescrito sem script inline (CSP sem unsafe-inline).
  const w = window as unknown as { fbq?: Fbq; _fbq?: Fbq };
  const f = function (...a: unknown[]) {
    if (f.callMethod) f.callMethod(...a);
    else f.queue.push(a);
  } as Fbq;
  f.queue = [];
  f.loaded = true;
  f.version = '2.0';
  f.push = f;
  w.fbq = f;
  w._fbq = f;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  f('init', PIXEL);
  f('track', 'PageView', {}, { eventID: idEvento() });
  const item = document.querySelector<HTMLElement>('[data-view-item]');
  if (item?.dataset.viewItem) {
    try {
      const it = JSON.parse(item.dataset.viewItem) as { item_id?: string; price?: number; item_category2?: string };
      meta('ViewContent', { content_ids: [String(it.item_id ?? '')], content_type: 'home_listing', value: Number(it.price) || 0, currency: 'BRL', content_category: it.item_category2 || undefined });
    } catch {
      /* JSON inválido: ignora */
    }
  }
  const busca = document.querySelector<HTMLElement>('[data-search]');
  if (busca?.dataset.search) meta('Search', { search_string: busca.dataset.search.slice(0, 100) });
}

function desligarMeta(): void {
  const f = (window as unknown as { fbq?: Fbq }).fbq;
  if (metaLigado && f) f('consent', 'revoke');
  metaLigado = false;
}

function gtag(...args: unknown[]): void {
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(args.length ? arguments : args);
}

/** Assistente de IA que trouxe a visita (guardado pelo site.js em sessionStorage 'laupp-origem'); vazio se não veio de IA. */
function iaDaVisita(): string {
  try {
    const o = JSON.parse(sessionStorage.getItem('laupp-origem') ?? '{}') as { utm_source?: string; referrer?: string };
    return origemIA(o) ?? '';
  } catch {
    return '';
  }
}

function evento(nome: string, params: Record<string, unknown> = {}): void {
  const ia = iaDaVisita();
  if (ligado && window.gtag) window.gtag('event', nome, ia ? { ...params, origem_ia: ia } : params);
}

/** Modo avançado: carrega o gtag.js já na chegada, com tudo NEGADO (ou com a escolha anterior, se houver). */
function carregarGa4(): void {
  if (ligado || !GA4) return;
  ligado = true;
  window.gtag = gtag as Gtag;
  gtag('consent', 'default', { ...CONSENTIMENTO_PADRAO, wait_for_update: 500 });
  const anteriores = categoriasDoCookie(lerCookie(COOKIE_ESCOLHA));
  if (anteriores.length) gtag('consent', 'update', sinaisPorCategorias(anteriores));
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4)}`;
  document.head.appendChild(s);
  gtag('js', new Date());
  gtag('config', GA4, { anonymize_ip: true });
  // Eventos que dependem só da página aberta
  const item = document.querySelector<HTMLElement>('[data-view-item]');
  if (item?.dataset.viewItem) {
    try {
      const it = JSON.parse(item.dataset.viewItem) as Record<string, unknown>;
      evento('view_item', { currency: 'BRL', value: it.price ?? 0, codigo_imovel: it.item_id, items: [it] });
    } catch {
      /* JSON inválido: ignora */
    }
  }
  const busca = document.querySelector<HTMLElement>('[data-search]');
  if (busca?.dataset.search) evento('search', { search_term: busca.dataset.search });
}

let vitaisLigados = false;
async function ligarVitais(): Promise<void> {
  if (vitaisLigados) return;
  vitaisLigados = true;
  const { onCLS, onINP, onLCP } = await import('web-vitals');
  const enviar = (m: { name: string; value: number; id: string; rating: string }): void =>
    evento(m.name, { value: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value), metric_id: m.id, metric_rating: m.rating, non_interaction: true });
  onLCP(enviar);
  onINP(enviar);
  onCLS(enviar);
}

/** Escolha do visitante → consent update (granted ou denied) e web-vitals só com "medição" aceita. */
function atualizarGa4(aceitas: readonly string[]): void {
  if (!ligado) return;
  gtag('consent', 'update', sinaisPorCategorias(aceitas));
  if (aceitas.includes('medicao')) void ligarVitais();
}

// Cliques em WhatsApp e telefone (delegado, sem JS espalhado no HTML)
document.addEventListener('click', (ev) => {
  const a = (ev.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a) return;
  const codigo = document.querySelector<HTMLElement>('[data-codigo-imovel]')?.dataset.codigoImovel ?? '';
  const local = a.closest('header') ? 'topo' : a.closest('footer') ? 'rodape' : a.closest('.barra-zap') ? 'barra' : a.closest('.lateral') ? 'imovel' : 'pagina';
  if (a.matches('[data-abrir-visita]')) agendarAte = Date.now() + JANELA_AGENDAR_MS;
  if (a.href.startsWith('https://wa.me/')) {
    evento('whatsapp_click', { codigo_imovel: codigo, local });
    meta('Contact', { content_category: a.closest('.zap-flut') ? 'whatsapp-flutuante' : a.closest('.barra-fixa') ? 'whatsapp-barra-ficha' : 'whatsapp', ...(codigo ? { content_ids: [codigo] } : {}) });
  } else if (a.href.startsWith('tel:')) {
    evento('phone_click', { codigo_imovel: codigo, local });
    meta('Contact', { content_category: 'telefone' });
  }
});
// Lead enviado com sucesso (public/js/site.js dispara este evento)
document.addEventListener('laupp:lead', (ev) => {
  const d = (ev as CustomEvent<{ codigo?: string; contexto?: string; eventoId?: string }>).detail ?? {};
  evento('generate_lead', { currency: 'BRL', value: 0, codigo_imovel: d.codigo ?? '', formulario: d.contexto ?? '', metodo: 'formulario' });
  // Só o código do imóvel e o tipo de formulário: nenhum dado pessoal vai à Meta.
  meta('Lead', { content_category: (d.contexto ?? '').split(':')[0] || 'contato', ...(d.codigo ? { content_ids: [d.codigo] } : {}) }, d.eventoId || idEvento());
  if (Date.now() <= agendarAte && d.codigo) {
    meta('Schedule', { content_ids: [d.codigo] });
  }
  agendarAte = 0;
});

const COOKIE_ESCOLHA = 'laupp_consentimento';
const COPIA_ESCOLHA = 'laupp_consentimento_copia';
const DIAS_ESCOLHA = 182;

function lerCookie(nome: string): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${nome}=([^;]*)`));
  return m ? m[1] : null;
}

// Depois de qualquer escolha: copia o cookie da escolha para o localStorage.
function guardarEscolha(): void {
  try {
    const v = lerCookie(COOKIE_ESCOLHA);
    if (!v) return;
    // Laudo 19/11 (A1): o prazo de 182 dias conta da escolha ORIGINAL. Mesma escolha = mantém a data antiga;
    // só uma escolha nova (valor diferente) reinicia o prazo.
    const antes = localStorage.getItem(COPIA_ESCOLHA);
    if (antes) {
      const { v: vAntes, t: tAntes } = JSON.parse(antes) as { v?: string; t?: number };
      if (vAntes === v && tAntes) return;
    }
    localStorage.setItem(COPIA_ESCOLHA, JSON.stringify({ v, t: Date.now() }));
  } catch { /* navegador sem localStorage: segue só com o cookie */ }
}

// Antes do aviso: se o cookie sumiu mas a cópia existe e está no prazo, refaz o cookie (mesmo nome, domínio e prazo).
function restaurarEscolha(): void {
  try {
    if (lerCookie(COOKIE_ESCOLHA)) { guardarEscolha(); return; }
    const bruto = localStorage.getItem(COPIA_ESCOLHA);
    if (!bruto) return;
    const { v, t } = JSON.parse(bruto) as { v?: string; t?: number };
    if (!v || !t || Date.now() - t > DIAS_ESCOLHA * 864e5) return;
    const resto = Math.max(1, Math.floor((t + DIAS_ESCOLHA * 864e5 - Date.now()) / 1000));
    const dominio = location.hostname.endsWith('laupp.com.br') ? '; domain=.laupp.com.br' : '';
    document.cookie = `${COOKIE_ESCOLHA}=${v}; max-age=${resto}; path=/${dominio}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  } catch { /* cópia inválida: o aviso aparece normalmente */ }
}

const categoriasAceitas = (cc: { acceptedCategory: (c: string) => boolean }): string[] => ['medicao', 'anuncios'].filter((c) => cc.acceptedCategory(c));

async function iniciar(): Promise<void> {
  if (!GA4 && !DEMO && !PIXEL_OK) return;
  // CSS da biblioteca como arquivo estático do próprio site (não vai embutido em toda página).
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/css/cookieconsent-3.1.0.css';
  document.head.appendChild(css);
  // 12/11/2026 (Samuel): quem escolheu uma vez não pode ver o aviso de novo. Alguns navegadores e extensões apagam
  // cookies; a escolha fica também guardada no navegador (localStorage) e o cookie é refeito antes do aviso abrir.
  restaurarEscolha();
  const cc = await import('vanilla-cookieconsent');
  await cc.run({
    // Na prévia (DEMO) o aviso aparece também para navegador automatizado, para as provas de altura e de sobreposição.
    hideFromBots: !DEMO,
    // 09/11 noite (Samuel, verificação do Marketing): o aviso ABRE NA CHEGADA. Antes só abria depois de rolar e quem tocava
    // rápido no WhatsApp nunca via o aviso: Pixel e GA4 não ligavam e o evento Contact parou.
    // 19/11: barra fina no rodapé; "Aceito" e "Recusar" com o MESMO peso (equalWeightButtons); o WhatsApp flutuante sobe e continua visível.
    autoShow: true,
    cookie: { name: 'laupp_consentimento', expiresAfterDays: 182 },
    guiOptions: { consentModal: { layout: 'bar', position: 'bottom', equalWeightButtons: true, flipButtons: false }, preferencesModal: { layout: 'box', equalWeightButtons: true } },
    categories: {
      necessarios: { enabled: true, readOnly: true },
      medicao: { autoClear: { cookies: [{ name: /^_ga/ }, { name: '_gid' }] } },
      anuncios: { autoClear: { cookies: [{ name: '_fbp' }, { name: '_fbc' }] } },
    },
    onConsent: () => {
      guardarEscolha();
      atualizarGa4(categoriasAceitas(cc));
      if (cc.acceptedCategory('anuncios')) ligarMeta();
    },
    onChange: () => {
      guardarEscolha();
      atualizarGa4(categoriasAceitas(cc));
      if (cc.acceptedCategory('anuncios')) ligarMeta();
      else desligarMeta();
    },
    language: {
      default: 'pt',
      translations: {
        pt: {
          consentModal: {
            title: '',
            // Laudo 19/11 (A4): dizer o que coleta e dar o caminho da política.
            description: 'Usamos cookies para medir visitas. <a href="/privacidade">Privacidade</a>',
            acceptAllBtn: 'Aceito',
            acceptNecessaryBtn: 'Recusar',
            showPreferencesBtn: 'Preferências',
          },
          preferencesModal: {
            title: 'Preferências de privacidade',
            acceptAllBtn: 'Aceitar tudo',
            acceptNecessaryBtn: 'Recusar tudo',
            savePreferencesBtn: 'Salvar escolha',
            closeIconLabel: 'Fechar',
            sections: [
              { title: 'Necessários', description: 'Fazem o site funcionar (tema claro/escuro e esta escolha). Sempre ligados.', linkedCategory: 'necessarios' },
              { title: 'Medição de audiência', description: 'Google Analytics 4: páginas vistas, cliques no WhatsApp e envio de formulário, sem dado de contato.', linkedCategory: 'medicao' },
              { title: 'Anúncios (Meta Pixel)', description: 'Pixel da Meta (Facebook/Instagram): medir e melhorar anúncios. Envia página vista, imóvel visto (código e bairro), busca e envio de formulário, nunca nome, telefone, e-mail ou endereço.', linkedCategory: 'anuncios' },
            ],
          },
        },
      },
    },
  });
  // Nome acessível dos diálogos da biblioteca (axe: aria-dialog-name)
  const nomearDialogos = (): void => {
    document.querySelector('#cc-main .cm')?.setAttribute('aria-label', 'Aviso de privacidade e cookies');
    document.querySelector('#cc-main .pm')?.setAttribute('aria-label', 'Preferências de privacidade');
  };
  nomearDialogos();
  // Sem escolha feita: Meta Pixel desligado (nenhuma requisição à Meta) e Google em consent negado (só pings sem cookie) até o "Aceito".
  // link "Privacidade e cookies" do rodapé reabre as preferências
  document.querySelectorAll('[data-abrir-consentimento]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    cc.showPreferences();
  }));
}

// O aviso de cookies carrega quando o navegador está ocioso (ou em até 1,2 s): não disputa a primeira pintura.
const quandoOcioso = (f: () => void): void => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(f, { timeout: 1200 });
  else window.setTimeout(f, 600);
};
// GA4 (modo avançado): sem esperar o ocioso, para o consent default vir antes de qualquer tag.
carregarGa4();
quandoOcioso(() => {
  iniciar().catch((e) => console.error('[cookies]', e));
});
export {};
