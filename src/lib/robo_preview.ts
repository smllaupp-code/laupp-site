// Robôs que só montam a pré-visualização de um link (WhatsApp, Facebook, Telegram, LinkedIn...). Eles não indexam o site.
// Para eles o link curto /imovel/<código> responde 200 com as tags og: (foto, título), em vez de 301 para a URL com nome:
// o WhatsApp perde a pré-visualização quando o link passa por redirecionamento. Googlebot NÃO entra aqui (SEO continua com o 301).
const ROBOS_PREVIA = /WhatsApp|facebookexternalhit|Facebot|TelegramBot|Twitterbot|LinkedInBot|Slackbot|Discordbot|SkypeUriPreview|Pinterest|vkShare|Viber|Signal/i;

export function ehRoboDePreviaDeLink(userAgent: string | null | undefined): boolean {
  return typeof userAgent === 'string' && ROBOS_PREVIA.test(userAgent);
}
