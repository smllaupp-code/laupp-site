// Título do anúncio do imóvel (Onda 2, item 3): H1 da ficha /imovel/{slug}.
// Função pura; usa só lib/formatar.ts (sem dependências), para rodar em node --test e no build.
// 27/11/2026 (revisão Onda 2): tipo comparado pelo slug (como slug_imovel.ts) e bairro com noBairro ("na Guilhermina"), como o <title>.
import { noBairro, slugificar } from './formatar.ts';

export function tituloAnuncio({
  categoriaRotulo,
  quartos,
  frenteMar,
  vistaMar,
  bairro,
}: {
  categoriaRotulo: string;
  quartos?: number;
  frenteMar?: boolean;
  vistaMar?: boolean;
  bairro?: string;
}): string {
  const semQuartos = /^(kitnet|studio|terreno|loja|galpao|sala-comercial|comercial)$/.test(slugificar(categoriaRotulo || '', 4));
  let titulo = categoriaRotulo;
  if (!semQuartos && typeof quartos === 'number' && quartos > 0) {
    titulo += ` de ${quartos} quarto${quartos === 1 ? '' : 's'}`;
  }
  if (frenteMar || vistaMar) {
    // 28/11: frente mar já diz tudo; "frente mar, vista mar" é redundante (mesma prioridade do slug: frente mar > vista mar).
    titulo += ', ' + (frenteMar ? 'frente mar' : 'vista mar');
  }
  if (bairro) {
    titulo += titulo === categoriaRotulo ? ` ${noBairro(bairro)}` : `, ${noBairro(bairro)}`;
  }
  return titulo;
}
