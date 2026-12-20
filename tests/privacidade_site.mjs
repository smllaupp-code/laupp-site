// TESTE DE PRIVACIDADE (bloqueante): baixa as páginas do site e FALHA se aparecer endereço, CEP, número,
// unidade, coordenada ou nome de campo sensível da API. Uso:
//   node tests/privacidade_site.mjs http://127.0.0.1:4400          (dev local)
//   node tests/privacidade_site.mjs https://laupp-site.pages.dev   (site publicado)
// Pausa de 1–2 s entre páginas (é o NOSSO site; o ImobDeal só é chamado pelo servidor, com cache).
import { setTimeout as esperar } from 'node:timers/promises';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4400').replace(/\/$/, '');

// Endereços reais dos 8 imóveis de teste (códigos 1058–1065), conferidos no detalhe da API em 06/11/2026.
const PROIBIDOS_TEXTO = [
  'Castelo Branco', 'Presidente Castelo', 'Rua Chile', 'Jorge Hagge', 'São Cristóvão', 'Sao Cristovao',
  'Mário Tamashiro', 'Mario Tamashiro', 'Tamashiro', 'Turiassú', 'Turiassu', 'Expedicionários', 'Expedicionarios',
  'Presidente Kennedy', 'Apto 308', 'Apto 804', 'Apto 85', 'Apto 34', 'Apto 44', 'Apto 23', 'Apto 15', 'Apto 81',
];
// CEPs (com e sem hífen) e números de porta (só checados no TEXTO visível, para não confundir com ids de imagem).
const CEPS = ['11702-200', '11702705', '11702-150', '11701-460', '11700-750', '11700-055', '11706-230', '11702390'];
const NUMEROS_PORTA = ['11030', '4304', '437', '120', '59', '416', '81', '296'];
// Nomes de campo da API que nunca podem ir ao navegador (nem em JSON embutido).
const CAMPOS = ['streetNumber', 'zipCode', '"street"', 'latitude', 'longitude', 'addressLink', 'captorPhone', 'ownerOrigin', 'unitLabel', '"complement"', 'captorName', 'externalCode'];
const RUAS_COM_NUMERO = /\b(?:Rua|Avenida|Av\.|Alameda|Travessa|Estrada|Praça)\s+[A-ZÀ-Ý][^,.\n<]{1,40},?\s*(?:n[º°]\s*)?\d{1,5}\b/;

function textoVisivel(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
}

async function baixar(caminho) {
  const r = await fetch(BASE + caminho, { redirect: 'follow', headers: { 'user-agent': 'laupp-teste-privacidade/1.0' } });
  return { status: r.status, url: r.url, html: await r.text(), headers: r.headers };
}

const falhas = [];
function checar(pagina, html) {
  const texto = textoVisivel(html);
  const semAcentoMin = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const htmlN = semAcentoMin(html);
  // 10/11 (Samuel): a Av. Presidente Castelo Branco corta toda a orla, do começo ao fim da cidade, e PODE aparecer para medir
  // distância da praia — só nas páginas de bairro e no mapa. Na ficha de imóvel continua proibida; avenida + número segue
  // barrada em qualquer página pelo RUAS_COM_NUMERO abaixo.
  const orlaLiberada = /^\/(bairro\/|mapa-de-praia-grande)/.test(pagina);
  for (const p of PROIBIDOS_TEXTO) {
    if (orlaLiberada && (p === 'Castelo Branco' || p === 'Presidente Castelo')) continue;
    if (htmlN.includes(semAcentoMin(p))) falhas.push(`${pagina}: contém "${p}"`);
  }
  for (const c of CEPS) if (html.includes(c)) falhas.push(`${pagina}: contém CEP ${c}`);
  for (const c of CAMPOS) if (html.includes(c)) falhas.push(`${pagina}: contém campo da API ${c}`);
  for (const n of NUMEROS_PORTA) {
    if (n.length >= 3 && new RegExp(`(^|[^\\d.,])${n}([^\\d.,]|$)`).test(texto.replace(/R\$\s?[\d.,]+/g, ' '))) {
      // número de porta solto no texto (preços em R$ já foram retirados)
      falhas.push(`${pagina}: número "${n}" solto no texto`);
    }
  }
  if (RUAS_COM_NUMERO.test(texto)) falhas.push(`${pagina}: padrão "Rua/Avenida + número": ${texto.match(RUAS_COM_NUMERO)[0]}`);
  if (/\b-?2[34]\.\d{4,}\b.*\b-?4[67]\.\d{4,}\b/.test(texto)) falhas.push(`${pagina}: parece coordenada`);
}

const paginas = ['/', '/imoveis', '/imoveis?mar=vista', '/imoveis?negocio=comprar&bairro=aviacao,guilhermina&caract=mobiliado', '/imoveis?visao=mapa', '/imoveis?visao=lista', '/api/contagem?negocio=comprar', '/sitemap.xml'];
const home = await baixar('/');
const links = [...new Set([...home.html.matchAll(/href="(\/imovel\/[^"#?]+)"/g)].map((m) => m[1]))];
const lista = await baixar('/imoveis');
for (const m of lista.html.matchAll(/href="(\/imovel\/[^"#?]+)"/g)) if (!links.includes(m[1])) links.push(m[1]);
paginas.push(...links);
const bairrosLinks = [...new Set([...home.html.matchAll(/href="(\/bairro\/[^"#?]+)"/g)].map((m) => m[1]))];
paginas.push(...bairrosLinks, '/robots.txt', '/imovel/999999-nao-existe');

let n = 0;
for (const p of paginas) {
  const r = p === '/' ? home : p === '/imoveis' ? lista : await baixar(p);
  if (r.status >= 500) falhas.push(`${p}: HTTP ${r.status}`);
  checar(p, r.html);
  n++;
  console.log(`ok ${String(r.status).padEnd(3)} ${p}`);
  if (p !== '/' && p !== '/imoveis') await esperar(1000 + Math.random() * 1000);
}

console.log(`\nPáginas verificadas: ${n} (imóveis: ${links.length})`);
if (links.length < 8) falhas.push(`esperava 8 páginas de imóvel, achei ${links.length}`);
if (falhas.length) {
  console.error(`\nFALHOU — ${falhas.length} problema(s):\n- ${falhas.join('\n- ')}`);
  process.exit(1);
}
console.log('PASSOU — nenhum endereço, CEP, número de porta, unidade, coordenada ou campo sensível encontrado.');
