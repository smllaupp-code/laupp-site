// Contrato de dados PRÓPRIO da Laupp (versão 1). O site só conhece estes formatos.
// Cada fonte (hoje ImobDeal /portal) entra por um adaptador que converte e SANITIZA (requisito 8).
// Nenhum destes tipos tem rua, número, CEP, coordenada, unidade, complemento nem dado do captador.

export const VERSAO_CONTRATO = 1;

export interface Corretor {
  nome: string;
  creci?: string;
  foto?: string;
  /** Só dígitos, com DDI (ex.: 5513...). */
  whatsapp?: string;
}

export interface ImovelCard {
  /** id da fonte (usado SÓ no servidor para chamar o detalhe). */
  id: string;
  codigo: number;
  slug: string;
  titulo: string;
  categoria: string;
  categoriaRotulo: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  venda: boolean;
  aluguel: boolean;
  /** null = sob consulta. */
  preco: number | null;
  precoAluguel: number | null;
  sobConsulta: boolean;
  quartos?: number;
  banheiros?: number;
  suites?: number;
  vagas?: number;
  areaPrivativa?: number;
  status?: string;
  foto?: string;
  empreendimento: boolean;
  naPlanta: boolean;
  /** Slug do empreendimento do lançamento (do externalCode "LANC-<slug>-<unidade>"); sem a unidade. */
  grupoLancamento?: string;
  mobiliado: boolean;
  semiMobiliado: boolean;
  decorado: boolean;
  vistaMar: boolean;
  frenteMar: boolean;
  quadraMar: boolean;
  aceitaPet: boolean;
  aceitaFinanciamento: boolean;
  aceitaPermuta: boolean;
  aceitaParcelamento: boolean;
  criadoEm?: string;
  corretor: Corretor;
  /** Da API Vitrine (ausentes se ela estiver fora do ar): fotos da galeria, condomínio e IPTU mensais, características por chave. */
  fotos?: string[];
  condominio?: number;
  iptu?: number;
  carac?: string[];
  /** `updatedAt` do imóvel na lista do portal (ISO). Serve para saber se o detalhe em mãos está velho (rev15). */
  atualizadoEm?: string;
  /** Distância real até a praia em metros (API Vitrine; ausente quando o cadastro não tem o dado: nunca estimada). */
  distanciaMar?: number;
  /** true quando o cartão veio do CRM Imob8 (FONTE_IMOVEIS=crm): o detalhe é buscado lá, não no ImobDeal. */
  origemCrm?: boolean;
  /** Selo NOVO permitido neste cartão (cadastro de até 14 dias e selo ainda diferenciando). Calculado em dados.ts. */
  novoSelo?: boolean;
}

export interface UnidadeEmpreendimento {
  codigo?: number;
  titulo?: string;
  quartos?: number;
  areaPrivativa?: number;
  preco: number | null;
  status?: string;
}

export interface ImovelDetalhe extends ImovelCard {
  /** Parágrafos já sem menção a rua/avenida/número (ver sanitizar.ts). */
  descricao: string[];
  subtitulo?: string;
  /** "8º andar", "térreo", "cobertura". */
  andar?: string;
  construtora?: string;
  /** Nome do empreendimento-mãe (lançamento). */
  empreendimentoNome?: string;
  /** Previsão de entrega AAAA-MM (lançamento). */
  entrega?: string;
  /** Rua e número do prédio, SÓ em lançamento/obra (Samuel 10/11/2026). Nunca a unidade. */
  enderecoLancamento?: string;
  /** Número do R.I. (registro de incorporação), obrigatório no anúncio de lançamento (lei). */
  riLancamento?: string;
  fotos: string[];
  categoriasFotos: { nome: string; fotos: string[] }[];
  plantas: string[];
  caracteristicas: string[];
  video?: string;
  iptuMensal?: number;
  condominio?: number;
  areaConstruida?: number;
  areaTerreno?: number;
  areaTotal?: number;
  distanciaMar?: number;
  unidades: UnidadeEmpreendimento[];
  /** ids da fonte dos imóveis parecidos (resolvidos pela listagem, sem novo detalhe). */
  parecidos: string[];
  atualizadoEm?: string;
}

export interface Bairro {
  nome: string;
  slug: string;
  ids: string[];
}

export interface Portal {
  imoveis: ImovelCard[];
  destaquesIds: string[];
  bairros: Bairro[];
  corretoresDaImobiliaria: Corretor[];
  /** 'api' | 'cache' | 'local' | 'copia-boa' */
  origem: string;
  lidoEm: string;
}
