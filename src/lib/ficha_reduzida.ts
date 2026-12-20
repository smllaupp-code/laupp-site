// Ficha reduzida para exibir quando a API do ImobDeal falha (sem nova chamada).
import type { ImovelCard } from './modelo';
import { reais } from './formatar';
import { MARCA } from './config';

export interface DadosFichaReduzida {
  titulo: string;
  preco: string;
  local: string;
  caracteristicas: string[];
  zapHref: string;
}

export function dadosFichaReduzida(card: ImovelCard): DadosFichaReduzida {
  // Preço: sob consulta ou valor principal
  let preco: string;
  if (card.sobConsulta || card.preco === null) {
    preco = 'Preço sob consulta';
  } else if (card.venda) {
    preco = card.preco !== undefined ? reais(card.preco) : 'Preço sob consulta';
  } else {
    preco = card.precoAluguel !== null && card.precoAluguel !== undefined
      ? `${reais(card.precoAluguel)}/mês`
      : card.preco !== null && card.preco !== undefined
        ? `${reais(card.preco)}/mês`
        : 'Preço sob consulta';
  }

  // Local: bairro e cidade (separa por vírgula)
  const partes: string[] = [];
  if (card.bairro) partes.push(card.bairro);
  if (card.cidade) partes.push(card.cidade);
  const local = partes.length === 2 ? `${partes[0]}, ${partes[1]}` : partes[0] || '';

  // Características: quartos, banheiros, suites, vagas, área privativa
  const caracteristicas: string[] = [];

  if (card.quartos !== undefined && card.quartos > 0) {
    caracteristicas.push(card.quartos === 1 ? '1 quarto' : `${card.quartos} quartos`);
  }
  if (card.banheiros !== undefined && card.banheiros > 0) {
    caracteristicas.push(card.banheiros === 1 ? '1 banheiro' : `${card.banheiros} banheiros`);
  }
  if (card.suites !== undefined && card.suites > 0) {
    caracteristicas.push(card.suites === 1 ? 'suíte' : `${card.suites} suítes`);
  }
  if (card.vagas !== undefined && card.vagas > 0) {
    caracteristicas.push(card.vagas === 1 ? '1 vaga' : `${card.vagas} vagas`);
  }
  if (card.areaPrivativa !== undefined && card.areaPrivativa > 0) {
    caracteristicas.push(`${card.areaPrivativa} m²`);
  }

  // WhatsApp com mensagem pré-formatada
  const mensagem = `Olá, Samuel! Vi o imóvel código ${card.codigo} (${card.titulo}) no site e quero mais informações.`;
  const zapHref = `https://wa.me/${MARCA.whatsappPadrao}?text=${encodeURIComponent(mensagem)}`;

  return {
    titulo: card.titulo,
    preco,
    local,
    caracteristicas,
    zapHref,
  };
}