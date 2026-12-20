// Perguntas frequentes da ficha, geradas SÓ com dados reais do imóvel (nada inventado).
// Usado por FichaFaq.astro (visual) e disponível ao SEO (schemaFaq) para o mesmo texto. Feito pela sessão Laupp_Core · 19/12/2026.
import type { ImovelCard } from '../lib/modelo';

export interface Pergunta { p: string; r: string }

export function perguntasFicha(i: ImovelCard, o: { textoPreco: string; praia?: string; semFinanciamento: boolean }): Pergunta[] {
  const q: Pergunta[] = [];
  const onde = i.bairro ? `${i.bairro}, Praia Grande - SP` : 'Praia Grande - SP';
  const tipo = i.categoriaRotulo.toLowerCase();
  if (!i.sobConsulta && i.preco) q.push({ p: `Qual o valor deste ${tipo}?`, r: `O valor é ${o.textoPreco}${i.condominio ? `, com condomínio de aproximadamente R$ ${i.condominio.toLocaleString('pt-BR')} por mês` : ''}. Confirme condições e disponibilidade com o corretor.` });
  q.push({ p: 'Onde fica o imóvel?', r: `Fica em ${onde}. O endereço completo é informado ao agendar a visita.` });
  if (o.praia) q.push({ p: 'Qual a distância até a praia?', r: `${o.praia}.` });
  const partes = [i.quartos ? `${i.quartos} ${i.quartos === 1 ? 'quarto' : 'quartos'}` : '', i.suites ? `${i.suites} ${i.suites === 1 ? 'suíte' : 'suítes'}` : '', i.vagas ? `${i.vagas} ${i.vagas === 1 ? 'vaga' : 'vagas'}` : '', i.areaPrivativa ? `${i.areaPrivativa} m² de área privativa` : ''].filter(Boolean);
  if (partes.length) q.push({ p: 'Quantos quartos e vagas tem?', r: `Tem ${partes.join(', ')}.` });
  q.push({ p: 'O imóvel é vendido mobiliado?', r: i.mobiliado ? 'Sim, é mobiliado.' : i.semiMobiliado ? 'É semimobiliado.' : 'No anúncio ele não consta como mobiliado. Pergunte ao corretor o que fica no imóvel.' });
  if (!o.semFinanciamento) q.push({ p: 'Aceita financiamento?', r: i.aceitaFinanciamento ? 'Sim, aceita financiamento. Use o simulador desta página para uma estimativa.' : 'Confirme com o corretor as formas de pagamento aceitas.' });
  q.push({ p: 'Como agendar uma visita?', r: 'Toque em “Agendar visita” ou chame o corretor no WhatsApp. Ele combina o melhor dia e horário.' });
  return q;
}
