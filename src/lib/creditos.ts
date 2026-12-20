// Créditos das imagens do site (24/11/2026, pedido do Samuel): saem das páginas e ficam em /by.
// Nas páginas só aparece um número pequeno (<CreditoRef n={1} />) que leva a /by#c1. Só ACRESCENTAR números, nunca renumerar.
export interface Credito { n: number; titulo: string; autor: string; licenca: string; url?: string; urlLicenca?: string }
export const CREDITOS: Credito[] = [
  { n: 1, titulo: 'Fotos de orla e praia de Praia Grande', autor: 'MTur Destinos (Ministério do Turismo); Rogério Cassimiro/MTur', licenca: 'Domínio público' },
  { n: 2, titulo: 'Foto da avenida da orla da Guilhermina e fotos aéreas de Praia Grande', autor: 'Jacinto Alves de Souza (usuário Panoramio), via Wikimedia Commons', licenca: 'CC BY-SA 3.0', urlLicenca: 'https://creativecommons.org/licenses/by-sa/3.0/deed.pt_BR' },
  { n: 3, titulo: 'Imagens dos lançamentos', autor: 'Material de divulgação das construtoras e incorporadoras de cada empreendimento. Imagens ilustrativas.', licenca: 'Uso conforme o material de divulgação de cada construtora' },
  { n: 4, titulo: 'Foto do mar e da orla de Praia Grande', autor: 'Danilo Bertelli (Panoramio), via Wikimedia Commons', licenca: 'CC BY 3.0', urlLicenca: 'https://creativecommons.org/licenses/by/3.0/deed.pt_BR' },
  { n: 5, titulo: 'Foto do nascer do sol na Praia da Tupi', autor: 'Simone Sperandio, via Wikimedia Commons', licenca: 'CC BY-SA 4.0', urlLicenca: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR' },
  { n: 6, titulo: 'Foto da orla com gramado', autor: 'FernandoSantos (Panoramio), via Wikimedia Commons', licenca: 'CC BY-SA 3.0', urlLicenca: 'https://creativecommons.org/licenses/by-sa/3.0/deed.pt_BR' },
];
