// Ficha do lançamento vindo do CRM (20/11/2026): FAQ, schema @graph e etapas do fluxo, a partir do GrupoLanc.
// Mesma estrutura de lanc_schema.ts (ficha dos fixos), mas só com o que o cadastro do CRM tem: nada é inventado.
// Regras: R.I. em identifier; preço sempre "a partir de"; "*Consulte condições e taxas." nas respostas de preço.
import { AVISO_CONDICOES, brl, riTexto } from './lanc';
import { construtoraTexto, rotulosValor, type GrupoLanc } from './lanc_grupos';
import type { PerguntaFaq } from './lanc_schema';
import { ORIGEM_CANONICA, schemaImobiliaria } from './seo';

const abs = (s: string) => (s.startsWith('http') ? s : `${ORIGEM_CANONICA}${s}`);
export const urlGrupo = (g: Pick<GrupoLanc, 'slugPublico'>) => `/lancamentos/${g.slugPublico}`;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Dormitórios e metragem das unidades disponíveis ("2 quartos, de 65 a 71 m²"). Vazio se o cadastro não tem. */
export function resumoUnidades(g: GrupoLanc): string {
  const q = [...new Set(g.unidades.map((u) => u.quartos).filter((x): x is number => !!x))].sort((a, b) => a - b);
  const a = g.unidades.map((u) => u.areaPrivativa).filter((x): x is number => !!x);
  const dorm = q.length ? (q.length === 1 ? plural(q[0], 'quarto', 'quartos') : `${q[0]} a ${q.at(-1)} quartos`) : '';
  const nf = (v: number) => v.toLocaleString('pt-BR');
  const area = a.length ? (Math.min(...a) === Math.max(...a) ? `${nf(Math.min(...a))} m²` : `de ${nf(Math.min(...a))} a ${nf(Math.max(...a))} m²`) : '';
  return [dorm, area].filter(Boolean).join(', ');
}

/** Linhas do fluxo (entrada, mensais, anuais, chaves, saldo) que existem na descrição; fluxo ausente = []. */
export function etapasFluxo(g: GrupoLanc): { t: string; v: string; n: string }[] {
  const f = g.fluxo;
  if (!f) return [];
  return [
    ...(f.entrada ? [{ t: 'Ao assinar', v: brl(f.entrada), n: 'Entrada' }] : []),
    ...(f.mensais ? [{ t: 'Parcelas mensais', v: `${f.mensais.n} x ${brl(f.mensais.valor)}`, n: '' }] : []),
    ...(f.anuais ? [{ t: f.anuais.n === 1 ? 'Parcela anual' : 'Parcelas anuais', v: `${f.anuais.n} x ${brl(f.anuais.valor)}`, n: '' }] : []),
    ...(f.chaves ? [{ t: 'Nas chaves', v: brl(f.chaves), n: '' }] : []),
    ...(f.saldo ? [{ t: 'O que falta', v: brl(f.saldo), n: 'Você financia no banco' }] : []),
  ];
}

export function faqGrupo(g: GrupoLanc): PerguntaFaq[] {
  const out: PerguntaFaq[] = [];
  const onde = [g.endereco ? `na ${g.endereco}` : '', g.bairro ? `no bairro ${g.bairro}` : ''].filter(Boolean).join(', ');
  const cons = construtoraTexto(g.construtora);
  out.push({ p: `Onde fica o ${g.nome}?`, r: `O ${g.nome} fica ${onde || 'em Praia Grande'}, em Praia Grande/SP.${cons ? ` Construtora: ${cons.replace(/^Construtora\s+/i, '')}.` : ''}` });
  if (g.entrega) out.push({ p: `Quando o ${g.nome} será entregue?`, r: `Previsão: ${g.entrega}. A data pode mudar conforme a obra.` });
  if (g.entradaMin !== null) out.push({ p: `Qual o valor da entrada do ${g.nome}?`, r: `A entrada começa em ${brl(g.entradaMin)}, no apartamento mais em conta. ${AVISO_CONDICOES}` });
  const ref = rotulosValor(g.convencaoValor).referencia;
  if (g.totalMin !== null) out.push({ p: `Quanto custa o ${g.nome}?`, r: `O apartamento de ${ref} custa ${brl(g.totalMin)} no total. ${AVISO_CONDICOES}` });
  const etapas = etapasFluxo(g);
  if (etapas.length) {
    out.push({ p: `Como pagar o ${g.nome}?`, r: `${etapas.map((e) => `${e.t}: ${e.v}.`).join(' ')} Valores do apartamento de ${ref}. ${AVISO_CONDICOES}` });
  }
  out.push({ p: `Qual o registro do ${g.nome} no cartório?`, r: `O registro do prédio no cartório é o ${riTexto(g.ri)}.` });
  const res = resumoUnidades(g);
  if (res) out.push({ p: `Quantos quartos e quantos m²?`, r: `Há ${plural(g.unidades.length, 'apartamento disponível', 'apartamentos disponíveis')}, de ${res}, conforme o cadastro.` });
  return out;
}

/** JSON-LD da ficha do CRM: um @graph ligado por @id (RealEstateListing + ApartmentComplex + Offer + agente + trilha + FAQ). */
export function schemaGrupo(g: GrupoLanc, opc: { descricao: string }): Record<string, unknown> {
  const url = `${ORIGEM_CANONICA}${urlGrupo(g)}`;
  const idComplexo = `${url}#empreendimento`;
  const idOferta = `${url}#oferta`;
  const agente = { ...schemaImobiliaria() } as Record<string, unknown>;
  delete agente['@context'];
  const q = [...new Set(g.unidades.map((u) => u.quartos).filter((x): x is number => !!x))].sort((a, b) => a - b);
  const f = g.fluxo;
  const cons = g.construtora?.replace(/^Construtora\s+/i, '');
  const complexo: Record<string, unknown> = {
    '@type': 'ApartmentComplex',
    '@id': idComplexo,
    name: g.nome,
    url,
    description: opc.descricao,
    ...(g.fotos.length ? { image: g.fotos.map(abs) } : {}),
    address: { '@type': 'PostalAddress', ...(g.endereco ? { streetAddress: g.endereco } : {}), addressLocality: 'Praia Grande', addressRegion: 'SP', addressCountry: 'BR' },
    ...(g.bairro ? { containedInPlace: { '@type': 'Place', name: `${g.bairro}, Praia Grande` } } : {}),
    identifier: { '@type': 'PropertyValue', name: 'Registro de Incorporação', value: riTexto(g.ri).replace(/^R\.I\.\s*/, '') },
    ...(q.length ? { numberOfBedrooms: q.length > 1 ? { '@type': 'QuantitativeValue', minValue: q[0], maxValue: q.at(-1) } : q[0] } : {}),
    numberOfAvailableAccommodationUnits: g.unidades.length,
    accommodationFloorPlan: g.tipologias.map((t) => ({
      '@type': 'FloorPlan',
      name: `Apartamento de ${t.rotulo}`,
      ...(t.quartos ? { numberOfBedrooms: t.quartos } : {}),
      ...(t.area ? { floorSize: { '@type': 'QuantitativeValue', unitCode: 'MTK', value: t.area } } : {}),
    })),
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Fase da obra', value: 'Na planta' },
      ...(g.entregaIso ? [{ '@type': 'PropertyValue', name: 'Previsão de entrega', value: g.entregaIso }] : []),
      ...(cons ? [{ '@type': 'PropertyValue', name: 'Construtora', value: cons }] : []),
    ],
  };
  const oferta: Record<string, unknown> = {
    '@type': 'AggregateOffer',
    '@id': idOferta,
    priceCurrency: 'BRL',
    ...(g.totalMin !== null ? { lowPrice: g.totalMin } : {}),
    offerCount: g.unidades.length,
    availability: 'https://schema.org/PreOrder',
    url,
    seller: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
    ...(g.totalMin !== null
      ? { offers: [{ '@type': 'Offer', name: `A partir de, unidade de ${rotulosValor(g.convencaoValor).referencia}`, price: g.totalMin, priceCurrency: 'BRL', availability: 'https://schema.org/PreOrder', itemOffered: { '@id': idComplexo } }] }
      : {}),
    additionalProperty: [
      ...(g.entradaMin !== null ? [{ '@type': 'PropertyValue', name: 'Entrada a partir de', value: g.entradaMin, unitText: 'BRL' }] : []),
      ...(f?.mensais ? [{ '@type': 'PropertyValue', name: 'Parcelas mensais', value: `${f.mensais.n} x ${f.mensais.valor}` }] : []),
      ...(f?.anuais ? [{ '@type': 'PropertyValue', name: 'Parcelas anuais', value: `${f.anuais.n} x ${f.anuais.valor}` }] : []),
      ...(f?.chaves ? [{ '@type': 'PropertyValue', name: 'Nas chaves', value: f.chaves, unitText: 'BRL' }] : []),
      ...(f?.saldo ? [{ '@type': 'PropertyValue', name: 'O que falta', value: f.saldo, unitText: 'BRL' }] : []),
      { '@type': 'PropertyValue', name: 'Aviso', value: AVISO_CONDICOES },
    ],
  };
  const listing: Record<string, unknown> = {
    '@type': 'RealEstateListing',
    '@id': `${url}#anuncio`,
    url,
    name: `${g.nome}: lançamento em ${g.bairro ?? 'Praia Grande'}, Praia Grande`,
    description: opc.descricao,
    mainEntity: { '@id': idComplexo },
    offers: { '@id': idOferta },
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      listing,
      complexo,
      oferta,
      agente,
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#trilha`,
        itemListElement: [
          { nome: 'Início', url: `${ORIGEM_CANONICA}/` },
          { nome: 'Lançamentos', url: `${ORIGEM_CANONICA}/lancamentos` },
          { nome: g.nome, url },
        ].map((it, n) => ({ '@type': 'ListItem', position: n + 1, name: it.nome, item: it.url })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqGrupo(g).map((p) => ({ '@type': 'Question', name: p.p, acceptedAnswer: { '@type': 'Answer', text: p.r } })),
      },
    ],
  };
}
