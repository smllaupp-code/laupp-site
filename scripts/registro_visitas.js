// Registro de acesso + alerta imediato de visitante (Samuel, 12/11/2026). Roda no _worker.js, ANTES do cache de HTML,
// para toda visita ser contada. Coleta só até 27/11/2026. Grava no D1 (env.ACESSOS) e avisa por e-mail (Brevo).
// Regras do alerta: 1 por IP a cada 6 h, sem robôs, teto de 270 por dia. Nunca atrasa nem derruba a página.
const COLETA_ATE = Date.parse('2026-11-27T23:59:59-03:00');
const ESTATICO = /\.(?:js|css|png|jpe?g|webp|avif|svg|ico|woff2?|txt|xml|json|webmanifest|map|gif|mp4)$/i;
const ROBO = /laupp|vigia|bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|preview|monitor|uptime|curl|wget|python|headless|lighthouse|semrush|ahrefs|mj12|dataforseo/i;
const JANELA_H = 6;
// Datacenter / nuvem / prévias de link (não é gente navegando): Cloudflare, Google, Amazon, Microsoft, Apple, Meta,
// Huawei Cloud, DigitalOcean, OVH, Hetzner, Oracle, Linode, Alibaba, Tencent, 20 Point Networks.
const ASN_NUVEM = new Set([13335, 15169, 396982, 16509, 14618, 8075, 714, 6185, 32934, 136907, 55990, 14061, 16276, 24940, 31898, 63949, 45102, 132203, 25820, 20473, 51167]);
const TETO_DIA = 270;

const corta = (v, n) => (v ? String(v).slice(0, n) : null);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const dataBR = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

export function deveRegistrar(request) {
  const url = new URL(request.url);
  return Date.now() <= COLETA_ATE && !ESTATICO.test(url.pathname) && !url.pathname.startsWith('/_astro/') && !url.pathname.startsWith('/api/');
}

function linkMapa(cf) {
  if (cf.latitude && cf.longitude) return `https://www.google.com/maps?q=${encodeURIComponent(`${cf.latitude},${cf.longitude}`)}`;
  return `https://www.google.com/maps/search/${encodeURIComponent([cf.city, cf.region, cf.country].filter(Boolean).join(', ') || 'Brasil')}`;
}

async function alertar(env, request, ip, cf, url) {
  const ua = request.headers.get('user-agent');
  if (request.method !== 'GET' || !ua || ROBO.test(ua) || ASN_NUVEM.has(Number(cf.asn)) || !env.BREVO_API_KEY) return;
  const db = env.ACESSOS;
  await db.prepare('CREATE TABLE IF NOT EXISTS alertas (ip TEXT NOT NULL, ts TEXT NOT NULL)').run();
  const desde = new Date(Date.now() - JANELA_H * 3600e3).toISOString();
  if (await db.prepare('SELECT 1 AS x FROM alertas WHERE ip = ? AND ts > ? LIMIT 1').bind(ip, desde).first()) return;
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const n = await db.prepare("SELECT count(*) AS n FROM alertas WHERE substr(datetime(ts, '-3 hours'), 1, 10) = ?").bind(hoje).first();
  if ((n?.n ?? 0) >= TETO_DIA) return;
  await db.prepare('INSERT INTO alertas (ip, ts) VALUES (?, ?)').bind(ip, new Date().toISOString()).run();

  const hist = await db.prepare('SELECT count(*) AS n, min(ts) AS primeira FROM acessos WHERE ip = ?').bind(ip).first();
  const lugar = [cf.city, cf.region, cf.country].filter(Boolean).join(' / ') || 'não informado';
  const mapa = linkMapa(cf);
  const linhas = [
    ['Quando', dataBR(new Date().toISOString())],
    ['IP', ip],
    ['Local (aproximado)', `${lugar}${cf.postalCode ? ` · CEP ${cf.postalCode}` : ''}`],
    ['Operadora / empresa', `${cf.asOrganization ?? '—'}${cf.asn ? ` (AS${cf.asn})` : ''}`],
    ['Página', url.pathname + url.search],
    ['Veio de', request.headers.get('referer') ?? 'direto'],
    ['Navegador', ua],
    ['Acessos deste IP', `${hist?.n ?? 1}${hist?.primeira ? ` (o primeiro em ${dataBR(hist.primeira)})` : ''}`],
  ];
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0E2A38"><h2 style="margin:0 0 10px">Visitante no laupp.com.br</h2><table style="border-collapse:collapse">${linhas.map(([k, v]) => `<tr><td style="padding:4px 10px 4px 0;color:#566b73">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`).join('')}</table><p style="margin:14px 0"><a href="${esc(mapa)}" style="background:#0E2A38;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Ver no mapa</a></p><p style="color:#566b73;font-size:12px">Localização pelo IP: cidade/região da operadora, não o endereço da pessoa. Um aviso por IP a cada ${JANELA_H} h.</p></div>`;
  await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Site Laupp - Visitas', email: 'corretor.laupp@gmail.com' },
      to: [{ email: env.LEAD_EMAIL_PARA || 'corretor.laupp@gmail.com' }],
      subject: `Visita: ${cf.city ?? 'local ?'} · ${cf.asOrganization ?? ip} · ${url.pathname}`.slice(0, 150),
      htmlContent: html,
      textContent: linhas.map(([k, v]) => `${k}: ${v}`).join('\n') + `\nMapa: ${mapa}`,
      tags: ['site-visita'],
    }),
    signal: AbortSignal.timeout(8000),
  });
}

export async function registrarVisita(env, request) {
  try {
    if (!env?.ACESSOS || !deveRegistrar(request)) return;
    const url = new URL(request.url);
    const cf = request.cf ?? {};
    const ip = request.headers.get('cf-connecting-ip');
    await env.ACESSOS.prepare('INSERT INTO acessos (ts, ip, asn, org, cidade, regiao, pais, metodo, caminho, status, origem, navegador, ray) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(new Date().toISOString(), corta(ip, 64), cf.asn ?? null, corta(cf.asOrganization, 120), corta(cf.city, 80), corta(cf.region, 80), corta(cf.country, 4),
        request.method, corta(url.pathname + url.search, 300), null, corta(request.headers.get('referer'), 300), corta(request.headers.get('user-agent'), 300), corta(request.headers.get('cf-ray'), 40))
      .run();
    if (ip) await alertar(env, request, ip, cf, url);
  } catch {
    /* registro nunca derruba a página */
  }
}
