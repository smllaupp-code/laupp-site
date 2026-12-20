// Detecta no texto do anúncio que o imóvel NÃO aceita financiamento bancário (12/11/2026).
const SEM = [
  /n[aã]o\s+aceita\s+financiamento/,
  /sem\s+financiamento/,
  /(?:somente|apenas|s[oó])\s+[aà]\s+vista(?!\s+(?:mar|para|do|da|de|pro))/,
  /financiamento(?:\s+banc[aá]rio)?\s*:\s*n[aã]o/,
];

export function naoAceitaFinanciamento(texto: string): boolean {
  const t = texto.toLowerCase();
  if (/aceita\s+financiamento/.test(t) && !/n[aã]o\s+aceita\s+financiamento/.test(t)) return false;
  return SEM.some((r) => r.test(t));
}
