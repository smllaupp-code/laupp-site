// Vídeos curtos (tour de 30 a 60 s, 9:16) do Samuel (pendência de dados: ainda não entregues).
// A faixa "Vídeos" da home SÓ aparece com 3 ou mais itens. Arquivos em public/v/ (mp4) e capas em public/v/ (webp).
export interface VideoCurto {
  titulo: string;
  mp4: string;
  capa: string;
  legendas?: string;
}
export const VIDEOS: VideoCurto[] = [];
export const MIN_VIDEOS = 3;
