// Coleção de conteúdo do BLOG (P2, 06/11): cada post é um arquivo Markdown em src/content/blog/<slug>.md,
// que o Samuel pode editar depois (texto, datas, perguntas e fontes ficam no cabeçalho do arquivo).
// Regras do conteúdo: nada inventado, número só com fonte citada em `fontes`, autor = Samuel Laupp (CRECI-SP 200890-F).
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    /** H1 do post (pode passar de 60 caracteres). */
    titulo: z.string().min(10),
    /** <title> com 50–60 caracteres (a marca entra no fim quando couber). */
    tituloSeo: z.string().min(30).max(60),
    /** Meta description com 140–160 caracteres. */
    descricao: z.string().min(120).max(160),
    secao: z.enum(['Guia do comprador', 'Financiamento e documentação', 'Condomínio', 'Praia Grande', 'Turismo']),
    publicado: z.coerce.date(),
    atualizado: z.coerce.date(),
    /** "Resumo em 30 segundos" (3 itens). */
    resumo: z.array(z.string()).min(2).max(5),
    faq: z.array(z.object({ p: z.string(), r: z.string() })).default([]),
    fontes: z.array(z.object({ nome: z.string(), url: z.string().url().optional(), data: z.string() })).default([]),
    /** Endereços do site antigo (Tecimob) que fazem 301 para este post (lido por scripts/gerar_mapa_301.mjs). */
    antigos: z.array(z.string()).default([]),
    /** Slugs de outros posts para "Leia também". */
    relacionados: z.array(z.string()).default([]),
    /** Tags (opcional; sem elas o site deriva das palavras do título e dos bairros citados). */
    tags: z.array(z.string()).default([]),
    /** Capa própria em /public (opcional; sem ela usa a imagem da seção). */
    capa: z.string().optional(),
    /** Texto alternativo da capa (09/11: capas = fotos REAIS dos imóveis anunciados, pedido do Samuel). */
    capaAlt: z.string().optional(),
  }),
});

export const collections = { blog };
