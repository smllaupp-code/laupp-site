// Home temporária (16/12/2026): monta "/" estática a partir de home_temporaria/. Desligada por padrão (config.ativa).
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pasta = path.join(raiz, 'home_temporaria');

export const lerConfig = () => JSON.parse(readFileSync(path.join(pasta, 'config.json'), 'utf-8'));

/** Grava index.html e os arquivos em <site>/v/ com hash no nome. */
export function montarHomeTemporaria(site, { producao = false, cfToken = '', cfg = lerConfig() } = {}) {
  const alvo = Date.parse(cfg.alvo);
  if (!(alvo > Date.now()) || !/(-03:00)$/.test(cfg.alvo)) {
    throw new Error('home temporária: "alvo" precisa ser uma data futura terminada em -03:00');
  }
  mkdirSync(path.join(site, 'v'), { recursive: true });
  const publicar = (origem) => {
    const hash = createHash('sha256').update(readFileSync(origem)).digest('hex').slice(0, 10);
    const ext = path.extname(origem);
    const nome = `${path.basename(origem, ext)}.${hash}${ext}`;
    copyFileSync(origem, path.join(site, 'v', nome));
    return `/v/${nome}`;
  };
  const midia = (nome) => (nome ? publicar(path.join(pasta, 'midia', nome)) : '');
  // Mesma medição e mesmo consentimento (LGPD) das outras páginas: empacota src/scripts/metricas.ts.
  const metricas = buildSync({ entryPoints: [path.join(raiz, 'src', 'scripts', 'metricas.ts')], bundle: true, minify: true, format: 'esm', write: false, outdir: 'v' }).outputFiles[0].contents;
  const nomeMetricas = `metricas.${createHash('sha256').update(metricas).digest('hex').slice(0, 10)}.js`;
  writeFileSync(path.join(site, 'v', nomeMetricas), metricas);
  const valores = {
    METRICAS: `/v/${nomeMetricas}`,
    // Medição só no site oficial; na prévia aparece apenas o aviso de cookies.
    ATRIBUTOS: producao ? 'data-ga4="G-E7VX911TZH" data-meta-pixel="509272923192164"' : 'data-cookie-demo="1"',
    CSS_COOKIES: readFileSync(path.join(raiz, 'src', 'styles', 'cookies_barra.css'), 'utf-8'),
    BEACON: producao && cfToken ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: cfToken })}'></script>` : '',
    ALVO: cfg.alvo,
    SOM_CEL: cfg.celularTemSom ? '1' : '0',
    VIDEO: midia(cfg.video),
    VIDEO_CEL: midia(cfg.videoCelular),
    POSTER: midia(cfg.poster),
    JS: publicar(path.join(pasta, 'home.js')),
  };
  const html = readFileSync(path.join(pasta, 'index.html'), 'utf-8').replace(/\{\{(\w+)\}\}/g, (_, k) => valores[k]);
  writeFileSync(path.join(site, 'index.html'), html);
}

// Prévia local: node scripts/home_temporaria.mjs (não publica nada).
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const site = path.join(pasta, '_previa');
  rmSync(site, { recursive: true, force: true });
  mkdirSync(path.join(site, 'fonts'), { recursive: true });
  for (const f of ['fontes.css', 'cormorant-latin.woff2', 'cormorant-latin-ext.woff2', 'inter-latin.woff2', 'inter-latin-ext.woff2']) {
    copyFileSync(path.join(raiz, 'public', 'fonts', f), path.join(site, 'fonts', f));
  }
  for (const f of ['css/cookieconsent-3.1.0.css', 'js/site.js']) {
    mkdirSync(path.dirname(path.join(site, f)), { recursive: true });
    copyFileSync(path.join(raiz, 'public', f), path.join(site, f));
  }
  montarHomeTemporaria(site, { producao: process.argv.includes('--como-producao') });
  console.log(site);
}
