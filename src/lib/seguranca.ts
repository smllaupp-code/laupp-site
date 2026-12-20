// Cabeçalhos de segurança + CSP. O único script inline é o que aplica o tema salvo antes da pintura
// (evita "piscar"); ele entra na CSP por hash SHA-256, sem 'unsafe-inline' para scripts.

// 09/11 (Samuel): site SÓ no tema claro; o escuro e o seletor saíram (preferência antiga é apagada).
export const SCRIPT_TEMA =
  "(function(){var d=document.documentElement;d.classList.add('js');var f=document.getElementById('fontes-google');if(f){if(f.sheet){f.media='all'}else{f.addEventListener('load',function(){f.media='all'})}}d.setAttribute('data-theme','light');try{localStorage.removeItem('laupp-tema')}catch(e){}})();";

// Regras de pré-carregamento (Speculation Rules). Também entram na CSP por HASH: o Chrome do PageSpeed acusava
// "Applying inline speculation rules violates CSP" só com 'inline-speculation-rules' (Boas práticas 92 → causa, 06/11).
// 09/11: a palavra 'inline-speculation-rules' saiu da CSP (o Safari acusava erro de fonte desconhecida); o hash basta.
export const REGRAS_ESPECULACAO = JSON.stringify({
  prefetch: [{ where: { href_matches: ['/imovel/*', '/imoveis', '/imoveis/*', '/bairro/*', '/predio/*'] }, eagerness: 'moderate' }],
  prerender: [{ where: { href_matches: '/imovel/*' }, eagerness: 'conservative' }],
});

let hashTema: string | undefined;
let hashEspec: string | undefined;

async function sha256Base64(texto: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

const TURNSTILE = 'https://challenges.cloudflare.com';
// Cloudflare Web Analytics (sem cookie): beacon + envio.
const CF_WA_SCRIPT = 'https://static.cloudflareinsights.com';
const CF_WA_CONNECT = 'https://cloudflareinsights.com';
// GA4 (só quando GA4_ID existir): carregado depois do consentimento (Consent Mode v2, public/js/metricas.js).
const GOOGLE_SCRIPT = 'https://www.googletagmanager.com';
const GOOGLE_CONNECT = 'https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://stats.g.doubleclick.net';

const META_SCRIPT = 'https://connect.facebook.net';
const META_CONNECT = 'https://www.facebook.com https://connect.facebook.net';

export async function cabecalhosSeguranca(opcoes: { ga4?: boolean; meta?: boolean } = {}): Promise<Record<string, string>> {
  hashTema ??= await sha256Base64(SCRIPT_TEMA);
  hashEspec ??= await sha256Base64(REGRAS_ESPECULACAO);
  const ga = opcoes.ga4 === true;
  const meta = opcoes.meta === true;
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'sha256-${hashTema}' 'sha256-${hashEspec}' ${TURNSTILE} ${CF_WA_SCRIPT}${ga ? ` ${GOOGLE_SCRIPT}` : ''}${meta ? ` ${META_SCRIPT}` : ''}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https://imagedelivery.net https:",
    `connect-src 'self' ${TURNSTILE} ${CF_WA_CONNECT}${ga ? ` ${GOOGLE_CONNECT}` : ''}${meta ? ` ${META_CONNECT}` : ''}`,
    `frame-src ${TURNSTILE}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
}
