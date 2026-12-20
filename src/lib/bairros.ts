// Lista FIXA dos bairros de Praia Grande atendidos (destinos do MAPA_301_TECIMOB + Vila Sônia, que aparece nas
// buscas do Perfil). A página /bairro/{slug} existe SEMPRE (200), mesmo sem imóvel: é a página pilar do bairro e o
// destino de ~560 redirecionamentos do site antigo.
// Textos: só o que é seguro afirmar (posição na orla, de leste a oeste). Bairro sem texto confirmado e sem imóvel
// fica `noindex, follow` (existe para o visitante e para o 301, mas não disputa busca com conteúdo raso).
import { semAcento, slugificar } from './formatar';

export interface BairroFixo {
  slug: string;
  nome: string;
  /** Outros nomes que a API/CRM usa para o mesmo bairro (ex.: "Ocian" → cidade-ocian). */
  apelidos: string[];
  /** true = bairro de orla (tem frente/vista mar). undefined = não afirmamos. */
  orla?: boolean;
  /** Parágrafos próprios (vazio = sem texto confirmado). */
  texto: string[];
  vizinhos: string[];
}

// Ordem da orla, de leste (divisa com São Vicente) a oeste (divisa com Mongaguá).
const ORLA = ['canto-do-forte', 'boqueirao', 'guilhermina', 'aviacao', 'vila-tupi', 'cidade-ocian', 'vila-mirim', 'maracana', 'vila-caicara', 'jardim-real', 'florida', 'solemar'];

function vizinhosDaOrla(slug: string): string[] {
  const i = ORLA.indexOf(slug);
  return i < 0 ? [] : [ORLA[i - 1], ORLA[i + 1]].filter((s): s is string => !!s);
}

const orla = (slug: string, nome: string, apelidos: string[], texto: string[]): BairroFixo => ({ slug, nome, apelidos, orla: true, texto, vizinhos: vizinhosDaOrla(slug) });
const outro = (slug: string, nome: string, apelidos: string[] = []): BairroFixo => ({ slug, nome, apelidos, texto: [], vizinhos: [] });

export const BAIRROS_FIXOS: BairroFixo[] = [
  orla('canto-do-forte', 'Canto do Forte', ['forte'], [
    'O Canto do Forte fica no extremo leste da orla de Praia Grande, junto à Fortaleza de Itaipu e perto da divisa com São Vicente. É um dos bairros mais procurados de quem quer morar ou passar a temporada perto da praia, com prédios de médio e alto padrão.',
    'Aqui os imóveis frente mar e vista mar são os mais disputados; a faixa de preço costuma ser das mais altas da cidade.',
  ]),
  orla('boqueirao', 'Boqueirão', [], [
    'O Boqueirão é o bairro central de Praia Grande, com o comércio mais forte da cidade, bancos e serviços a pé. Fica na orla, entre o Canto do Forte e a Guilhermina.',
    'É boa escolha para quem quer praia e conveniência no mesmo lugar, para morar o ano todo ou para alugar.',
  ]),
  orla('guilhermina', 'Guilhermina', ['vila-guilhermina'], [
    'A Guilhermina é um bairro de orla muito procurado, entre o Boqueirão e a Aviação, com comércio de bairro e prédios de todas as idades, de kitnets a apartamentos amplos.',
    'É um dos bairros com mais oferta de apartamentos perto da praia em Praia Grande.',
  ]),
  orla('aviacao', 'Aviação', [], [
    'A Aviação fica na orla, entre a Guilhermina e a Vila Tupi, com muitos prédios residenciais e de temporada e acesso fácil à praia.',
  ]),
  orla('vila-tupi', 'Vila Tupi', ['tupi'], [
    'A Vila Tupi é bairro de orla entre a Aviação e a Ocian, com prédios residenciais e de temporada e preços em geral mais acessíveis que os bairros do lado leste.',
  ]),
  orla('cidade-ocian', 'Cidade Ocian', ['ocian'], [
    'A Cidade Ocian é um dos bairros de orla com mais prédios de Praia Grande, entre a Vila Tupi e a Vila Mirim, com comércio próprio e muita opção de apartamento perto da praia.',
  ]),
  orla('vila-mirim', 'Vila Mirim', ['mirim'], [
    'A Vila Mirim fica na orla, entre a Ocian e o Maracanã, com prédios residenciais e de temporada.',
  ]),
  orla('maracana', 'Maracanã', ['balneario-maracana'], [
    'O Maracanã é bairro de orla entre a Vila Mirim e a Vila Caiçara, com prédios de temporada e residenciais.',
  ]),
  orla('vila-caicara', 'Vila Caiçara', ['caicara'], [
    'A Vila Caiçara fica na orla, entre o Maracanã e o Real, com prédios novos e antigos e boa oferta de apartamentos frente e vista mar.',
  ]),
  orla('jardim-real', 'Real', ['real', 'balneario-real'], [
    'O Real fica na orla, entre a Vila Caiçara e a Flórida, já no lado oeste da cidade, com ritmo mais tranquilo.',
  ]),
  orla('florida', 'Flórida', ['balneario-florida', 'jardim-florida', 'bal-florida'], [
    'A Flórida é bairro de orla do lado oeste de Praia Grande, entre o Real e o Solemar, mais tranquilo e com preços em geral mais baixos.',
  ]),
  orla('solemar', 'Solemar', ['balneario-solemar'], [
    'O Solemar fica no extremo oeste da orla de Praia Grande, perto da divisa com Mongaguá, com perfil mais tranquilo e residencial.',
  ]),
  outro('vila-assuncao', 'Vila Assunção', ['assuncao']),
  outro('nova-mirim', 'Nova Mirim'),
  outro('vila-balnearia', 'Vila Balneária', ['balnearia']),
  outro('esmeralda', 'Esmeralda', ['jardim-esmeralda', 'vila-esmeralda']),
  outro('vilamar', 'Vilamar', ['vila-mar', 'balneario-vilamar']),
  outro('tude-bastos', 'Tude Bastos'),
  outro('tupiry', 'Tupiry', ['jardim-tupiry', 'balneario-tupiry']),
  outro('jardim-imperador', 'Jardim Imperador', ['imperador']),
  outro('antartica', 'Antártica', ['vila-antartica']),
  outro('sitio-do-campo', 'Sítio do Campo'),
  outro('vila-sonia', 'Vila Sônia', ['sonia']),
];

const PORSLUG = new Map<string, BairroFixo>();
for (const b of BAIRROS_FIXOS) {
  PORSLUG.set(b.slug, b);
  for (const a of b.apelidos) PORSLUG.set(a, b);
}

export function bairroFixo(slug: string): BairroFixo | undefined {
  return PORSLUG.get(slug);
}

/** Slug canônico do bairro a partir do nome que vem da API ("Ocian" → "cidade-ocian"). */
export function slugBairro(nome: string | undefined): string {
  if (!nome) return '';
  const s = slugificar(nome);
  return PORSLUG.get(s)?.slug ?? s;
}

/** Nome de exibição: o da lista fixa quando existe (com acento certo), senão o da API. */
export function nomeBairro(nome: string): string {
  return PORSLUG.get(slugificar(nome))?.nome ?? nome;
}

export function ehMesmoBairro(a: string | undefined, b: string): boolean {
  return slugBairro(a) === b || semAcento(a ?? '').toLowerCase() === semAcento(b).toLowerCase();
}

/** Mínimo de palavras PRÓPRIAS para um bairro sem imóvel ser indexável (B3/P3, 06/11). */
export const MIN_PALAVRAS_BAIRRO = 300;

export function palavrasProprias(b: BairroFixo | undefined): number {
  return (b?.texto ?? []).join(' ').split(/\s+/).filter(Boolean).length;
}

/**
 * Bairro indexável = tem imóvel publicado OU tem pelo menos 300 palavras próprias. Fora disso: `noindex, follow` e fora
 * do sitemap (a página continua 200 para o visitante e para os 301 do site antigo).
 */
export function bairroIndexavel(b: BairroFixo | undefined, qtdImoveis: number): boolean {
  // Auditoria 09/11 (item O): bairro com texto próprio (os 12 da orla) também é indexável, mesmo sem imóvel agora.
  return qtdImoveis > 0 || (b?.texto?.length ?? 0) > 0 || palavrasProprias(b) >= MIN_PALAVRAS_BAIRRO;
}
