// Depoimentos REAIS e autorizados (pendência de dados: o Samuel ainda não entregou).
// Enquanto este arquivo estiver vazio, a home mostra só o selo do Google e o link para avaliar (nada inventado).
// Formato: { nome: 'Maria S.', contexto: 'Comprou um apartamento na Aviação', estrelas: 5, texto: '...' }
export interface Depoimento {
  nome: string;
  contexto: string;
  estrelas: 1 | 2 | 3 | 4 | 5;
  texto: string;
}
export const DEPOIMENTOS: Depoimento[] = [];
export const MIN_DEPOIMENTOS = 3;
