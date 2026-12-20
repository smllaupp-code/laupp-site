// Imagens (variantes flexíveis da CDN do ImobDeal), WhatsApp e textos de apoio.
import type { Corretor, ImovelCard } from './modelo';
import { config } from './config';
import { atendidoPelaSamy, linkSamy, praiaTxt } from './contato';
export { praiaTxt };
import { numero, plural } from './formatar';
import { CAPA_ESCOLHIDA, CAPA_POR_ID, CAPAS_PROIBIDAS } from './curadoria';
import CAPA_AUTO from './capas_auto.json';

const HOST_IMAGENS = 'imagedelivery.net';

/** Troca a variante "/public" por uma largura (a CDN do ImobDeal aceita variantes flexíveis: w=, q=, fit=). */
export function imagemLargura(url: string, largura: number, altura?: number): string {
  try {
    const u = new URL(url);
    if (u.hostname !== HOST_IMAGENS) return url;
    const partes = u.pathname.split('/');
    const variante = altura ? `w=${largura},h=${altura},fit=cover,q=68` : `w=${largura},q=68`;
    partes[partes.length - 1] = variante;
    u.pathname = partes.join('/');
    return u.toString();
  } catch {
    return url;
  }
}

/** Foto inteira (sem corte) dentro de uma caixa fixa, com faixas escuras se a proporção for outra (visor em tela cheia). */
export function imagemCaixa(url: string, largura: number, altura: number): string {
  try {
    const u = new URL(url);
    if (u.hostname !== HOST_IMAGENS) return url;
    const partes = u.pathname.split('/');
    partes[partes.length - 1] = `w=${largura},h=${altura},fit=pad,background=%23000000,q=72`;
    u.pathname = partes.join('/');
    return u.toString();
  } catch {
    return url;
  }
}

/** srcset em 4:3 para cards e galeria. */
export function srcset43(url: string, larguras = [400, 640, 960, 1280]): string {
  return larguras.map((w) => `${imagemLargura(url, w, Math.round((w * 3) / 4))} ${w}w`).join(', ');
}

/** srcset em 3:2 (cartão A3). */
export function srcset32(url: string, larguras = [320, 480, 640, 800]): string {
  return larguras.map((w) => `${imagemLargura(url, w, Math.round((w * 2) / 3))} ${w}w`).join(', ');
}

export function srcsetLivre(url: string, larguras = [480, 800, 1200, 1600]): string {
  return larguras.map((w) => `${imagemLargura(url, w)} ${w}w`).join(', ');
}

/** Link do WhatsApp com o código do imóvel. Samy desligada (SAMY_ATIVA=0): número do corretor que vem da API. */
export function linkWhatsapp(corretor: Corretor | undefined, mensagem: string): string | undefined {
  // Com SAMY_ATIVA=1 (fase futura), aqui entra o número oficial da Samy (Laupp_Core). Hoje: sempre o corretor.
  void config().samyAtiva;
  const numeroZap = corretor?.whatsapp;
  if (!numeroZap) return undefined;
  return `https://wa.me/${numeroZap}?text=${encodeURIComponent(mensagem)}`;
}

/** Contato da ficha: regra por preço em UM lugar (ver contato.ts). Samy só com SAMY_ATIVA=1; locação e preço alto = corretor. */
export function contatoDaFicha(i: ImovelCard, corretor: Corretor | undefined): { samy: boolean; link?: string } {
  const c = config();
  if (atendidoPelaSamy(i, c.samyAtiva, c.samyPrecoMax)) return { samy: true, link: linkSamy(i) };
  return { samy: false, link: linkWhatsapp(corretor, mensagemWhatsapp(i)) };
}

export function mensagemWhatsapp(i?: Pick<ImovelCard, 'codigo' | 'titulo'>): string {
  return i
    ? `Olá, Samuel! Tenho interesse no imóvel código ${i.codigo} (${i.titulo}). Pode me passar mais informações?`
    : 'Olá, Samuel! Vim pelo site e quero ajuda para encontrar um imóvel em Praia Grande.';
}

export function resumoFicha(i: ImovelCard): string[] {
  const r: string[] = [];
  if (i.areaPrivativa) r.push(`${numero(i.areaPrivativa)} m²`);
  if (i.quartos) r.push(plural(i.quartos, 'quarto', 'quartos'));
  if (i.vagas) r.push(plural(i.vagas, 'vaga', 'vagas'));
  if (i.frenteMar) r.push('Frente mar');
  else if (i.vistaMar) r.push('Vista mar');
  return r;
}

/** "Novo": cadastrado no ImobDeal há até 15 dias (createdAt real da listagem). "Baixou o preço" fica para quando a ponte
 *  gravar o histórico de preço (a API só traz o preço atual: nada de inventar). */
export function ehNovo(i: Pick<ImovelCard, 'criadoEm'>, agora = Date.now()): boolean {
  const t = i.criadoEm ? Date.parse(i.criadoEm) : NaN;
  return Number.isFinite(t) && agora - t >= 0 && agora - t <= 15 * 24 * 3600 * 1000;
}

export function selo(i: ImovelCard): string | undefined {
  if (i.frenteMar) return 'FRENTE MAR';
  if (i.vistaMar) return 'VISTA MAR';
  if (i.quadraMar) return 'QUADRA MAR';
  if (i.naPlanta) return 'NA PLANTA';
  if (i.mobiliado) return 'MOBILIADO';
  return undefined;
}

/** Alt descritivo: o título do imóvel já diz tipo, quartos, mar e bairro (ex.: "Apartamento mobiliado frente mar, 2 quartos, Aviação, Praia Grande"). */
export function altFoto(i: ImovelCard, n?: number): string {
  const cidade = i.cidade ?? 'Praia Grande';
  const base = i.titulo.includes(cidade) ? i.titulo : `${i.titulo}, ${cidade}`;
  return n && n > 1 ? `${base} — foto ${n}` : base;
}

export function negocioRotulo(i: ImovelCard): string {
  if (i.venda && i.aluguel) return 'VENDA E LOCAÇÃO';
  return i.aluguel ? 'LOCAÇÃO' : 'VENDA';
}

/** Selos do cartão (máx. 2), só com campo verdadeiro do contrato. Ordem do plano: frente mar > vista mar > mobiliado >
 *  na planta > aceita permuta > novo (até 14 dias). "Preço reduzido" não existe: a API só traz o preço atual. */
export function selosCard(i: ImovelCard, agora = Date.now()): string[] {
  const t = i.criadoEm ? Date.parse(i.criadoEm) : NaN;
  // NOVO só vale se o cadastro tem de fato até 14 dias E o selo ainda diferencia (novoSelo, ver dados.ts).
  const novo = i.novoSelo === true && Number.isFinite(t) && agora - t >= 0 && agora - t <= 14 * 24 * 3600 * 1000;
  const l: string[] = [];
  // 19/12/2026 (home v7): NOVO sobe para o começo (era o último e nunca aparecia); o resto segue a ordem do plano. Sem repetir selo.
  if (novo) l.push('NOVO');
  if (i.frenteMar) l.push('FRENTE MAR');
  else if (i.vistaMar) l.push('VISTA MAR');
  else if (i.quadraMar) l.push('QUADRA MAR');
  if (i.aceitaPermuta) l.push('ACEITA PERMUTA');
  if (i.mobiliado) l.push('MOBILIADO');
  if (i.carac?.includes('varanda-gourmet')) l.push('VARANDA GOURMET');
  if (typeof i.distanciaMar === 'number' && i.distanciaMar > 0 && i.distanciaMar <= 300 && !i.frenteMar && !i.quadraMar) l.push('PERTO DA PRAIA');
  if (i.naPlanta) l.push('NA PLANTA');
  return l.slice(0, 3);
}

/** Preço por m² (venda, área privativa), arredondado. undefined sem os dois dados. */
export function precoPorM2(i: Pick<ImovelCard, 'preco' | 'areaPrivativa' | 'venda' | 'sobConsulta'>): number | undefined {
  if (!i.venda || i.sobConsulta || !i.preco || !i.areaPrivativa) return undefined;
  return Math.round(i.preco / i.areaPrivativa);
}

/** Foto de capa: a escolhida na curadoria (índice em fotos[]) ou a capa do ImobDeal. Nunca uma foto proibida. */
export function capaDe(i: Pick<ImovelCard, 'codigo' | 'foto' | 'fotos'>): string | undefined {
  // Ordem: lista manual (curadoria.ts) > escolha automatica (scripts/capas_auto.py: fachada/sala/vista antes de teto ou comodo vazio) > capa do CRM.
  const porId = CAPA_POR_ID[i.codigo];
  const doOlho = porId ? i.fotos?.find((f) => f.includes(porId + '/')) : undefined;
  if (doOlho) return doOlho;
  const manual = CAPA_ESCOLHIDA[i.codigo];
  // Escolha automatica (scripts/capas_clip.py) guarda o id da foto (12 ultimos hex da URL), nao a posicao: vale mesmo se fotos[] mudar de ordem.
  const auto = (CAPA_AUTO as Record<string, string | number>)[String(i.codigo)];
  const escolhida = manual !== undefined ? i.fotos?.[manual] : typeof auto === 'string' ? i.fotos?.find((f) => f.includes(auto + '/')) : auto !== undefined ? i.fotos?.[auto] : undefined;
  if (escolhida) return escolhida;
  const proibidas = CAPAS_PROIBIDAS[i.codigo] ?? [];
  if (i.foto && proibidas.some((p) => i.foto!.includes(p))) return i.fotos?.find((f) => !proibidas.some((p) => f.includes(p)));
  return i.foto;
}

function todasFotosDoCard(i: Pick<ImovelCard, 'codigo' | 'foto' | 'fotos'>): string[] {
  const capa = capaDe(i);
  if (!capa) return [];
  const lista = i.fotos ?? [];
  // fotos[1] repete fotos[0] (mesma imagem, outro id) em imoveis com mais de 2 fotos: alinhado com a ficha.
  const semRepetida = lista.length > 2 ? lista.filter((_, k) => k !== 1) : lista;
  const resto = semRepetida.filter((f) => f !== capa && !(CAPAS_PROIBIDAS[i.codigo] ?? []).some((p) => f.includes(p)));
  const idDe = (u: string): string => u.split('/').slice(-2, -1)[0] ?? u;
  const vistos = new Set<string>();
  return [capa, ...resto].filter((f) => { const k = idDe(f); if (vistos.has(k)) return false; vistos.add(k); return true; });
}

/** Fotos do carrossel do cartão: capa primeiro, depois as seguintes (até `max`). Sem fotos[] (Vitrine fora): só a capa. */
export function fotosDoCard(i: Pick<ImovelCard, 'codigo' | 'foto' | 'fotos'>, max = 5): string[] {
  return todasFotosDoCard(i).slice(0, max);
}

/** Total real de fotos válidas do imóvel (alinhado com a ficha), nunca menor que a prévia do cartão. */
export function totalFotosCard(i: Pick<ImovelCard, 'codigo' | 'foto' | 'fotos'>, max = 5): number {
  // A ficha (src/pages/imovel/[slug].astro) tira fotos[1] repetida (se ha mais de 2 fotos) e duplicatas por id antes de contar: todasFotosDoCard aplica o mesmo criterio.
  return Math.max(todasFotosDoCard(i).length, fotosDoCard(i, max).length);
}
