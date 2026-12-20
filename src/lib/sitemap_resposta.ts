import type { Portal } from './modelo';

const XML = { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=60' };

/** Resposta XML comum dos sitemaps: API fora do ar → 503 com Retry-After (o robô volta depois). */
export async function respostaXml(gerar: (p: Portal) => string | Promise<string>, obter: () => Promise<Portal>): Promise<Response> {
  let portal: Portal;
  try {
    portal = await obter();
  } catch {
    return new Response('Sitemap indisponível no momento.', { status: 503, headers: { 'Retry-After': '120', 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return new Response(await gerar(portal), { headers: XML });
}

/** Sitemap que não depende da API (prédios, blog). */
export function respostaXmlFixa(xml: string): Response {
  return new Response(xml, { headers: XML });
}
