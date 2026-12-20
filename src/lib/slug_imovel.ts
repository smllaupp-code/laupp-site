// Slug do imóvel (B4/P4, 06/11): {tipo}-{n}-quartos-{diferencial}-{bairro}, no máximo 8 palavras e SEMPRE terminando
// no bairro. Montado pelos CAMPOS do imóvel (não pelo título, que era cortado no meio: "...-com-suite-canto").
// A URL antiga continua funcionando: a página do imóvel acha o imóvel pelo código e faz 301 para a URL nova.
import { slugificar } from './formatar';
import { slugBairro } from './bairros';

export interface CamposSlug {
  categoriaRotulo: string;
  quartos?: number;
  frenteMar?: boolean;
  vistaMar?: boolean;
  mobiliado?: boolean;
  bairro?: string;
}

const MAX_PALAVRAS = 8;
const contar = (partes: string[]): number => partes.join('-').split('-').filter(Boolean).length;

export function slugImovel(c: CamposSlug): string {
  const tipo = slugificar(c.categoriaRotulo || 'imovel', 4) || 'imovel';
  const semQuartos = /^(kitnet|studio|terreno|loja|galpao|sala-comercial|comercial)$/.test(tipo);
  const quartos = !semQuartos && c.quartos && c.quartos > 0 ? `${c.quartos}-${c.quartos === 1 ? 'quarto' : 'quartos'}` : '';
  const diferencial = c.frenteMar ? 'frente-mar' : c.vistaMar ? 'vista-mar' : c.mobiliado ? 'mobiliado' : '';
  const bairro = slugBairro(c.bairro) || 'praia-grande';
  const tentativas = [
    [tipo, quartos, diferencial, bairro],
    [tipo, quartos, bairro],
    [tipo, diferencial, bairro],
    [tipo, bairro],
  ].map((p) => p.filter(Boolean));
  const escolhida = tentativas.find((p) => contar(p) <= MAX_PALAVRAS) ?? [tipo, bairro.split('-').slice(-3).join('-')];
  return escolhida.join('-');
}
