// Lê ?c=1058,1066 (códigos de imóvel) com lista branca: só inteiros, sem repetição, no máximo `max`.
import type { ImovelCard, Portal } from './modelo';
import { porCodigo } from './dados';

export function codigosDaQuery(v: string | null, max: number): number[] {
  return [
    ...new Set(
      (v ?? '')
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isInteger(n) && n > 0 && n < 10_000_000),
    ),
  ].slice(0, max);
}

export function imoveisDosCodigos(portal: Portal, codigos: number[]): ImovelCard[] {
  return codigos.map((c) => porCodigo(portal, c)).filter((i): i is ImovelCard => !!i);
}

export function precoM2(i: ImovelCard): number | undefined {
  const p = i.venda ? i.preco : null;
  return p && i.areaPrivativa ? Math.round(p / i.areaPrivativa) : undefined;
}
