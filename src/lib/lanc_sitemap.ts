// Sitemap dos lançamentos (pronto para ligar no índice; os arquivos de sitemap são do agente de SEO).
// lastmod = data da tabela da construtora usada no card (real, nunca "hoje"); imagens = perspectivas da construtora.
import { LANCS, urlLanc } from './lanc';
import { escaparXml } from './formatar';
import { fixoServivel, fixosRestantes, grupoServivel, type GrupoLanc } from './lanc_grupos';
import { ORIGEM_CANONICA } from './seo';

const iso = (dmy: string): string | undefined => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
};

/** Data mais recente entre as tabelas publicadas (para o lastmod do índice e da página /lancamentos). */
export const ultimaTabelaLanc = (fixos = LANCS): string | undefined =>
  fixos
    .map((l) => iso(l.atualizado))
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);

/** Mesma fonte combinada da lista (20/11/2026): grupos do CRM com R.I. SUBSTITUEM o fixo de mesmo slug/nome; sem duplicar. */
// Onda 1 (A4, 27/11/2026): só entra o que a página consegue servir (mesmo critério de decidirFichaLanc); `fixosBase` existe para o teste.
export function sitemapLancamentos(gruposTodos: GrupoLanc[] = [], fixosBase = LANCS): string {
  const grupos = gruposTodos.filter(grupoServivel);
  const fixos = fixosRestantes(fixosBase, grupos).filter(fixoServivel);
  const ultimo = ultimaTabelaLanc(fixos);
  // 10/11/2026: sem lançamentos, /lancamentos fica noindex e sai do sitemap (urlset vazio é válido).
  const linhas = fixos.length + grupos.length === 0 ? [] : [`  <url><loc>${ORIGEM_CANONICA}/lancamentos</loc>${ultimo ? `<lastmod>${ultimo}</lastmod>` : ''}</url>`];
  for (const l of fixos) {
    const d = iso(l.atualizado);
    const imgs = [l.img.hero, ...l.img.renders]
      .slice(0, 5)
      .map((f) => `<image:image><image:loc>${escaparXml(`${ORIGEM_CANONICA}${f.src}`)}</image:loc></image:image>`)
      .join('');
    linhas.push(`  <url><loc>${escaparXml(`${ORIGEM_CANONICA}${urlLanc(l)}`)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${imgs}</url>`);
  }
  for (const g of grupos) {
    const imgs = g.fotos.map((f) => `<image:image><image:loc>${escaparXml(f.startsWith('http') ? f : `${ORIGEM_CANONICA}${f}`)}</image:loc></image:image>`).join('');
    linhas.push(`  <url><loc>${escaparXml(`${ORIGEM_CANONICA}/lancamentos/${g.slugPublico}`)}</loc>${imgs}</url>`);
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...linhas,
    '</urlset>',
    '',
  ].join('\n');
}
