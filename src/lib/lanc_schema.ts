// Schema e FAQ da ficha de lançamento (20/11/2026). Só dado do cadastro/tabela da construtora; nada inventado.
// Regras: R.I. como identifier; endereço do empreendimento (rua e número do PRÉDIO podem, unidade nunca);
// preço sempre "a partir de" por tipologia, sem número de apto/torre/andar; "*Consulte condições e taxas." nas respostas de preço.
import {
  AVISO_CONDICOES, brl, dormsTexto, entregaExtenso, metrosTexto, modTexto, riTexto, tipologias, unidadesOrdenadas, urlLanc, vagasTexto,
  type Lancamento,
} from './lanc';
import { schemaImobiliaria, ORIGEM_CANONICA } from './seo';

export interface PerguntaFaq { p: string; r: string }

/** "dd/mm/aaaa" -> "aaaa-mm-dd" (vazio se inválido). */
export const dataIso = (d: string): string | undefined => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d.trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
};
const MES_NUM: Record<string, string> = { JAN: '01', FEV: '02', MAR: '03', ABR: '04', MAI: '05', JUN: '06', JUL: '07', AGO: '08', SET: '09', OUT: '10', NOV: '11', DEZ: '12' };
/** "JUN/2027" -> "2027-06"; "2027" -> "2027"; "IMEDIATA" -> undefined. */
export const entregaIso = (e: string): string | undefined => {
  const m = /^([A-Za-z]{3})\/(\d{4})$/.exec(e.trim());
  if (m && MES_NUM[m[1].toUpperCase()]) return `${m[2]}-${MES_NUM[m[1].toUpperCase()]}`;
  return /^\d{4}$/.test(e.trim()) ? e.trim() : undefined;
};

/** Perguntas reais a partir dos dados da tabela. Visíveis na ficha e no JSON-LD (mesmo texto). */
export function faqFicha(l: Lancamento): PerguntaFaq[] {
  const pronto = l.fase === 'Pronto para morar';
  const out: PerguntaFaq[] = [];
  out.push({ p: `Onde fica o ${l.nome}?`, r: `O ${l.nome} fica ${l.endereco ? `na ${l.endereco}` : `no bairro ${l.bairro}`}, em Praia Grande/SP. Construtora: ${l.construtora}.` });
  out.push({
    p: `Quando o ${l.nome} será entregue?`,
    r: pronto ? `O ${l.nome} já está pronto para morar (entrega imediata).` : `Previsão: ${entregaExtenso(l.entrega)}. A data pode mudar conforme a obra.`,
  });
  out.push({ p: `Qual o valor da entrada do ${l.nome}?`, r: `Na tabela de ${l.atualizado}, a entrada começa em ${brl(l.entrada)}, no apartamento mais em conta. ${AVISO_CONDICOES}` });
  const pag = [
    `Pagamento: ${modTexto(l.mod).toLowerCase()}.`,
    l.parcelas.length ? `Parcelas: ${l.parcelas.join(' + ')}.` : '',
    l.chaves ? `${l.chaves.rotulo ?? 'Chaves'}: ${brl(l.chaves.valor)}.` : '',
    l.saldo?.valor ? `O que falta: ${brl(l.saldo.valor)}${l.saldo.tipo ? ` (${l.saldo.tipo.toLowerCase()})` : ''}.` : '',
    AVISO_CONDICOES,
  ].filter(Boolean);
  out.push({ p: `Dá para financiar o ${l.nome}?`, r: pag.join(' ') });
  out.push({ p: `Qual o registro do ${l.nome} no cartório?`, r: `O registro do prédio no cartório é o ${riTexto(l.ri)}.` });
  const vagas = vagasTexto(l.vagas);
  const area = l.areaMin === l.areaMax ? `${l.areaMin.toLocaleString('pt-BR')} m²` : `${l.areaMin.toLocaleString('pt-BR')} a ${l.areaMax.toLocaleString('pt-BR')} m²`;
  out.push({ p: `Quantos quartos e quantos m²?`, r: `Apartamentos de ${dormsTexto(l.dorms)}, com ${area}${vagas ? ` e ${vagas}` : ''}.` });
  const mar = metrosTexto(l);
  if (mar) out.push({ p: `Qual a distância do ${l.nome} até a praia?`, r: l.metros === 'FRENTE MAR' ? `O ${l.nome} é de frente para o mar.` : `A construtora informa: ${mar.toLowerCase()}.` });
  return out;
}

const abs = (s: string) => (s.startsWith('http') ? s : `${ORIGEM_CANONICA}${s}`);

/** JSON-LD da ficha: um @graph único, ligado por @id. */
export function schemaFicha(l: Lancamento, opc: { fotos: string[]; descricao: string; aprox: boolean }): Record<string, unknown> {
  const url = `${ORIGEM_CANONICA}${urlLanc(l)}`;
  const tips = tipologias(l);
  const unidades = unidadesOrdenadas(l);
  const precos = unidades.map((u) => u.preco as number);
  const iso = entregaIso(l.entrega);
  const dormsOrd = [...new Set(l.dorms)].sort((a, b) => a - b);
  const idComplexo = `${url}#empreendimento`;
  const idOferta = `${url}#oferta`;
  const agente = { ...schemaImobiliaria() };
  delete (agente as Record<string, unknown>)['@context'];

  const complexo: Record<string, unknown> = {
    '@type': 'ApartmentComplex',
    '@id': idComplexo,
    name: l.nome,
    url,
    description: opc.descricao,
    image: opc.fotos.map(abs),
    address: { '@type': 'PostalAddress', streetAddress: l.endereco, addressLocality: 'Praia Grande', addressRegion: 'SP', addressCountry: 'BR' },
    containedInPlace: { '@type': 'Place', name: `${l.bairro}, Praia Grande` },
    identifier: { '@type': 'PropertyValue', name: 'Registro de Incorporação', value: riTexto(l.ri).replace(/^R\.I\.\s*/, '') },
    numberOfBedrooms: dormsOrd.length > 1 ? { '@type': 'QuantitativeValue', minValue: dormsOrd[0], maxValue: dormsOrd.at(-1) } : dormsOrd[0],
    ...(typeof l.lat === 'number' && typeof l.lng === 'number' && !opc.aprox ? { geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng } } : {}),
    numberOfAvailableAccommodationUnits: unidades.length,
    accommodationFloorPlan: tips.map((t) => ({
      '@type': 'FloorPlan',
      name: `Apartamento de ${t.rotulo}`,
      ...(t.dorms ? { numberOfBedrooms: t.dorms } : {}),
      ...(t.areaMin ? { floorSize: { '@type': 'QuantitativeValue', unitCode: 'MTK', ...(t.areaMax && t.areaMax !== t.areaMin ? { minValue: t.areaMin, maxValue: t.areaMax } : { value: t.areaMin }) } } : {}),
      ...(t.vagas ? { numberOfParkingSpaces: t.vagas } : {}),
    })),
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Fase da obra', value: l.fase },
      ...(iso ? [{ '@type': 'PropertyValue', name: 'Previsão de entrega', value: iso }] : []),
      ...(l.vagas.length ? [{ '@type': 'PropertyValue', name: 'Vagas', value: vagasTexto(l.vagas) }] : []),
      { '@type': 'PropertyValue', name: 'Construtora', value: l.construtora },
    ],
  };

  const oferta: Record<string, unknown> = {
    '@type': 'AggregateOffer',
    '@id': idOferta,
    priceCurrency: 'BRL',
    lowPrice: Math.min(...precos),
    highPrice: Math.max(...precos),
    offerCount: unidades.length,
    availability: 'https://schema.org/PreOrder',
    url,
    seller: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
    offers: tips.map((t) => ({
      '@type': 'Offer',
      name: `A partir de, apartamento de ${t.rotulo}`,
      price: t.preco,
      priceCurrency: 'BRL',
      availability: 'https://schema.org/PreOrder',
      itemOffered: { '@id': idComplexo },
    })),
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Entrada a partir de', value: l.entrada, unitText: 'BRL' },
      ...(l.parcelas.length ? [{ '@type': 'PropertyValue', name: 'Parcelas', value: l.parcelas.join(' + ') }] : []),
      ...(l.chaves ? [{ '@type': 'PropertyValue', name: l.chaves.rotulo ?? 'Chaves', value: l.chaves.valor, unitText: 'BRL' }] : []),
      ...(l.saldo?.valor ? [{ '@type': 'PropertyValue', name: 'O que falta', value: l.saldo.valor, unitText: 'BRL' }] : []),
      { '@type': 'PropertyValue', name: 'Renda necessária (estimativa)', value: l.renda, unitText: 'BRL' },
      { '@type': 'PropertyValue', name: 'Aviso', value: AVISO_CONDICOES },
    ],
  };

  const publicado = dataIso(l.atualizado);
  const listing: Record<string, unknown> = {
    '@type': 'RealEstateListing',
    '@id': `${url}#anuncio`,
    url,
    name: `${l.nome}: lançamento em ${l.bairro}, Praia Grande`,
    description: opc.descricao,
    ...(publicado ? { datePosted: publicado, dateModified: publicado } : {}),
    mainEntity: { '@id': idComplexo },
    offers: { '@id': idOferta },
  };

  const faq = faqFicha(l);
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
          { nome: l.nome, url },
        ].map((it, n) => ({ '@type': 'ListItem', position: n + 1, name: it.nome, item: it.url })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faq.map((q) => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r } })),
      },
    ],
  };
}
