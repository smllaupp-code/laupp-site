// Auditoria de SEO do checklist do Samuel (seções A e B) em cada página. Uso:
//   node tests/auditoria_seo.mjs http://127.0.0.1:4400
//   node tests/auditoria_seo.mjs https://laupp-site.pages.dev
// Verifica: title 50–60, description 140–160, canonical absoluto, 1 H1, header/nav/main/footer, alt em <img>,
// target=_blank com rel="noopener noreferrer", JSON-LD válido (tipos e campos), status 200/301/404, imóvel não órfão.
import { setTimeout as esperar } from 'node:timers/promises';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4400').replace(/\/$/, '');
const problemas = [];
const avisos = [];
const linhas = [];

async function baixar(caminho, seguir = true) {
  const r = await fetch(BASE + caminho, { redirect: seguir ? 'follow' : 'manual', headers: { 'user-agent': 'laupp-auditoria-seo/1.0' } });
  return { status: r.status, local: r.headers.get('location'), robots: r.headers.get('x-robots-tag'), html: seguir ? await r.text() : '' };
}

const pega = (re, s) => (re.exec(s) ?? [])[1];
const todos = (re, s) => [...s.matchAll(re)];

function validarJsonLd(pagina, blocos) {
  const tipos = [];
  for (const b of blocos) {
    let j;
    try {
      j = JSON.parse(b);
    } catch {
      problemas.push(`${pagina}: JSON-LD inválido`);
      continue;
    }
    tipos.push(j['@type']);
    if (j['@context'] !== 'https://schema.org') problemas.push(`${pagina}: JSON-LD sem @context schema.org`);
    const exigir = {
      RealEstateAgent: ['name', 'url', 'address', 'telephone'],
      WebSite: ['name', 'url'],
      RealEstateListing: ['name', 'url', 'offers', 'about'],
      BreadcrumbList: ['itemListElement'],
      ItemList: ['itemListElement'],
      FAQPage: ['mainEntity'],
      Person: ['name', 'jobTitle'],
      AboutPage: ['mainEntity'],
      Place: ['name', '@id', 'url'],
      ApartmentComplex: ['name', '@id', 'url', 'containedInPlace'],
      BlogPosting: ['headline', 'author', 'datePublished', 'dateModified', 'image'],
    }[j['@type']];
    if (!exigir) avisos.push(`${pagina}: tipo JSON-LD não esperado ${j['@type']}`);
    for (const c of exigir ?? []) if (j[c] === undefined) problemas.push(`${pagina}: ${j['@type']} sem "${c}"`);
    if (j['@type'] === 'RealEstateListing') {
      if (j.offers?.['@type'] !== 'Offer' || j.offers.priceCurrency !== 'BRL') problemas.push(`${pagina}: Offer incompleto`);
      if (j.about?.address?.streetAddress || j.about?.address?.postalCode || j.about?.geo) problemas.push(`${pagina}: JSON-LD com endereço/geo!`);
    }
    if (j['@type'] === 'BreadcrumbList') {
      j.itemListElement.forEach((it, n) => {
        if (it.position !== n + 1 || !it.name || !/^https?:\/\//.test(it.item)) problemas.push(`${pagina}: BreadcrumbList item ${n + 1} inválido`);
      });
    }
  }
  return tipos;
}

function auditar(pagina, r, esperado) {
  const h = r.html;
  const titulo = pega(/<title>([^<]*)<\/title>/, h) ?? '';
  const desc = pega(/<meta name="description" content="([^"]*)"/, h) ?? '';
  const canon = pega(/<link rel="canonical" href="([^"]*)"/, h);
  const robotsMeta = pega(/<meta name="robots" content="([^"]*)"/, h) ?? '';
  const h1s = todos(/<h1[\s>]/g, h).length;
  const imgsSemAlt = todos(/<img(?![^>]*\balt=)[^>]*>/g, h).length;
  const blank = todos(/<a [^>]*target="_blank"[^>]*>/g, h).filter((m) => !/rel="noopener noreferrer"/.test(m[0])).length;
  const semantica = ['<header', '<nav', '<main', '<footer'].filter((t) => !h.includes(t));
  const jsonld = todos(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, h).map((m) => m[1]);
  const tipos = validarJsonLd(pagina, jsonld);
  const decodificado = titulo.replace(/&amp;/g, '&');
  const descDec = desc.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  const indexavel = !/noindex/.test(robotsMeta.replace('noindex, nofollow', '')) || robotsMeta === 'noindex, nofollow';
  if (r.status !== esperado) problemas.push(`${pagina}: status ${r.status} (esperado ${esperado})`);
  if (h1s !== 1) problemas.push(`${pagina}: ${h1s} H1`);
  if (semantica.length) problemas.push(`${pagina}: falta ${semantica.join(', ')}`);
  if (imgsSemAlt) problemas.push(`${pagina}: ${imgsSemAlt} <img> sem alt`);
  if (blank) problemas.push(`${pagina}: ${blank} link _blank sem noopener noreferrer`);
  if (esperado === 200 && indexavel) {
    if (decodificado.length < 50 || decodificado.length > 60) avisos.push(`${pagina}: title com ${decodificado.length} car.`);
    if (descDec.length < 140 || descDec.length > 160) avisos.push(`${pagina}: description com ${descDec.length} car.`);
    if (!canon || !/^https?:\/\//.test(canon)) avisos.push(`${pagina}: sem canonical absoluto`);
  }
  linhas.push({ pagina, status: r.status, title: decodificado.length, desc: descDec.length, canonical: canon ? 'sim' : 'não', h1: h1s, jsonld: tipos.join('+') || '-', robots: robotsMeta });
}

// Páginas do site
const home = await baixar('/');
auditar('/', home, 200);
const caminhosImovel = [...new Set(todos(/href="(\/imovel\/[^"#?]+)"/g, home.html).map((m) => m[1]))];
const bairros = [...new Set(todos(/href="(\/bairro\/[^"#?]+)"/g, home.html).map((m) => m[1]))];
const lista = await baixar('/imoveis');
auditar('/imoveis', lista, 200);
const naLista = [...new Set(todos(/href="(\/imovel\/[^"#?]+)"/g, lista.html).map((m) => m[1]))];
const linkadosPorBairro = new Set();
for (const b of bairros) {
  await esperar(800);
  const r = await baixar(b);
  auditar(b, r, 200);
  for (const m of todos(/href="(\/imovel\/[^"#?]+)"/g, r.html)) linkadosPorBairro.add(m[1]);
}
const todosImoveis = [...new Set([...caminhosImovel, ...naLista])];
const linkadosPorParecidos = new Set();
for (const c of todosImoveis) {
  await esperar(800);
  const r = await baixar(c);
  auditar(c, r, 200);
  const depoisParecidos = r.html.split('id="parecidos-titulo"')[1] ?? '';
  for (const m of todos(/href="(\/imovel\/[^"#?]+)"/g, depoisParecidos)) linkadosPorParecidos.add(m[1]);
}
// Órfãos: todo imóvel tem de estar na lista E no bairro dele (parecidos é bônus).
for (const c of todosImoveis) {
  if (!naLista.includes(c)) problemas.push(`${c}: não aparece em /imoveis (página 1)`);
  if (!linkadosPorBairro.has(c)) problemas.push(`${c}: não aparece na página do bairro`);
}
// Status e redirecionamentos
const casos = [
  ['/nao-existe-xyz', 404],
  ['/imovel/999999-nao-existe', 410], // política v5: código fora da carteira = 410 Gone com parecidos (o site não distingue vendido de inexistente)
  ['/bairro/bairro-que-nao-existe', 404],
];
for (const [c, st] of casos) {
  await esperar(600);
  auditar(c, await baixar(c), st);
}
if (todosImoveis[0]) {
  const cod = todosImoveis[0].split('/')[2].split('-')[0];
  const r = await baixar(`/imovel/${cod}`, false);
  if (r.status !== 301 || !r.local?.endsWith(todosImoveis[0])) problemas.push(`/imovel/${cod}: esperava 301 direto para ${todosImoveis[0]} (veio ${r.status} ${r.local})`);
  else linhas.push({ pagina: `/imovel/${cod}`, status: 301, title: '-', desc: '-', canonical: '-', h1: '-', jsonld: '-', robots: `→ ${r.local}` });
}
if (bairros[0]) {
  const slug = bairros[0].split('/')[2];
  const r = await baixar(`/imoveis?bairro=${slug}`, false);
  if (r.status !== 301 || !r.local?.endsWith(`/bairro/${slug}`)) problemas.push(`/imoveis?bairro=${slug}: esperava 301 para /bairro/${slug}`);
}
const filtrada = await baixar('/imoveis?mar=vista&quartos=2');
if (!/noindex/.test(pega(/<meta name="robots" content="([^"]*)"/, filtrada.html) ?? '')) problemas.push('filtro combinado sem noindex');
if (/<link rel="canonical"/.test(filtrada.html)) problemas.push('filtro combinado com canonical (deveria ser só noindex)');

console.table(linhas);
console.log(`\nImóveis: ${todosImoveis.length} · bairros: ${bairros.length} · linkados por parecidos: ${linkadosPorParecidos.size}`);
if (avisos.length) console.log(`\nAVISOS (${avisos.length}):\n- ${avisos.join('\n- ')}`);
if (problemas.length) {
  console.error(`\nFALHOU (${problemas.length}):\n- ${problemas.join('\n- ')}`);
  process.exit(1);
}
console.log('\nPASSOU — checklist A/B verificado nas páginas acima.');
