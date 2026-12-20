// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Site da Laupp Imóveis — Fase 1 (servidor na Cloudflare).
// Todas as páginas são renderizadas no servidor: a API do ImobDeal só é chamada daqui (regra 1 do suporte).
export default defineConfig({
  site: 'https://laupp.com.br',
  output: 'server',
  // 'ignore' + middleware: a barra final vira 301 em 1 salto direto ao destino final (com 'never' o Astro redirecionava
  // antes do middleware e um 301 antigo com barra virava 2 saltos: /postagem/ → /postagem → /blog).
  trailingSlash: 'ignore',
  adapter: cloudflare({ imageService: 'passthrough' }),
  // 09/11 (auditoria item S): 'auto' em vez de 'always'. O CSS grande (~170 KB) vira arquivo com cache entre páginas;
  // só o CSS pequeno continua embutido. Voltar = 'always'.
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  security: { checkOrigin: true },
  // Nenhum script embutido no HTML (a CSP só aceita scripts do próprio site + o hash do tema).
  vite: { build: { assetsInlineLimit: 0 } },
});
