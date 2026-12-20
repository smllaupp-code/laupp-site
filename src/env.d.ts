/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Página pede noindex (ex.: imóvel indisponível), mesmo em produção. */
    noindex?: boolean;
    /** Este pedido pode ser indexado? (produção E host laupp.com.br). */
    indexavel?: boolean;
    /** Estado degradado (portal/Worker falhou): 503, noindex e sem JSON-LD (Onda 1, A2; lib/degradado.ts). */
    degradado?: boolean;
  }
}

declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}
