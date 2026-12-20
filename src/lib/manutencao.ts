// "Cortina" temporária do laupp.com.br (Samuel, 07/11/2026: esconder o site do público enquanto o design é refeito).
// Público e Google recebem 503 + Retry-After (o jeito que o Google recomenda para pausa temporária: não tira páginas do índice
// se durar pouco). Quem abre uma vez https://laupp.com.br/?ver=<CHAVE> ganha um cookie e vê o site normal por 30 dias.
// Para REABRIR o site: MANUTENCAO_LIGADA = false e publicar em produção.
export const MANUTENCAO_LIGADA = false;
const CHAVE = 'bkPnGC_Kp9X3';
const COOKIE = 'laupp_ver';
const LIVRES = /^\/(_astro|img|fonts|css|js|v)\/|^\/(robots\.txt|sitemap[^/]*\.xml|favicon[^/]*|apple-touch-icon\.png|icon-\d+\.png|manifest\.webmanifest|[0-9a-f]{32}\.txt)$/;
const ZAP = 'https://wa.me/5513981823465?text=' + encodeURIComponent('Olá, Samuel! Vim pelo site laupp.com.br e quero saber dos imóveis.');

const PAGINA = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Samuel Laupp | Corretor de Imóveis em Praia Grande</title><link rel="icon" href="/favicon.ico"><style>
html,body{margin:0;height:100%;background:#fff;color:#1d2433;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;box-sizing:border-box;gap:18px}
.sl{font:500 44px/1 Georgia,serif;color:#a07a3c;letter-spacing:-.02em}h1{font:500 26px/1.25 Georgia,serif;margin:0}p{margin:0;font-size:17px;color:#55606f;max-width:30em}
a.zap{display:inline-flex;align-items:center;gap:10px;background:#25d366;color:#fff;text-decoration:none;font-weight:600;font-size:17px;padding:14px 26px;border-radius:999px}
small{color:#8d93a8;font-size:13px}</style></head><body><main>
<div class="sl" aria-hidden="true">SL</div><h1>Samuel Laupp · Corretor de Imóveis</h1>
<p>Nosso site está sendo atualizado e volta em breve. Enquanto isso, fale comigo pelo WhatsApp: mando as opções de apartamentos em Praia Grande na hora.</p>
<a class="zap" href="${ZAP}" rel="noopener">Falar no WhatsApp</a><small>Praia Grande/SP</small></main></body></html>`;

/** Devolve a Response da cortina, um redirecionamento que grava o cookie, ou null (seguir com o site normal). */
export function cortina(url: URL, cookieHeader: string | null, metodo: string): Response | null {
  if (!MANUTENCAO_LIGADA) return null;
  if (LIVRES.test(url.pathname) || url.pathname.startsWith('/api/')) return null;
  if (url.searchParams.get('ver') === CHAVE) {
    const limpo = new URL(url);
    limpo.searchParams.delete('ver');
    return new Response(null, { status: 302, headers: { Location: `${limpo.pathname}${limpo.search}`, 'Set-Cookie': `${COOKIE}=${CHAVE}; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax`, 'Cache-Control': 'no-store' } });
  }
  if ((cookieHeader ?? '').split(/;\s*/).includes(`${COOKIE}=${CHAVE}`)) return null;
  return new Response(metodo === 'HEAD' ? null : PAGINA, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '86400', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' } });
}
