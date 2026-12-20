// Religa a home estática (paliativo_home/index.html) aos arquivos /_astro/<nome>.<hash>.<ext> do build atual.
// Feito pela sessão Laupp_Core · 18/12/2026. Uso: node scripts/religar_home_estatica.mjs  (roda sozinho no publicar_teste.mjs)
// Sai com erro (e não grava nada) se algum arquivo referenciado não tem equivalente único no dist.
import { readFileSync, writeFileSync, readdirSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arq = path.join(raiz, 'paliativo_home', 'index.html');
const astro = path.join(raiz, 'dist', 'client', '_astro');
if (!existsSync(arq) || !existsSync(astro)) { console.error('religar_home: sem paliativo_home ou sem dist (rode o build)'); process.exit(2); }
const dist = readdirSync(astro);
const html = readFileSync(arq, 'utf-8');
const refs = [...new Set([...html.matchAll(/\/_astro\/([^"'\s)]+\.(?:css|js))/g)].map((m) => m[1]))];
let novo = html, trocas = 0;
for (const ref of refs) {
  const m = ref.match(/^(.*)\.([A-Za-z0-9_-]{8})\.(css|js)$/);
  if (!m) { console.error('religar_home: nome sem hash:', ref); process.exit(3); }
  const [, stem, , ext] = m;
  const cand = dist.filter((f) => f.endsWith('.' + ext) && f.slice(0, f.length - ext.length - 10) === stem && /\.[A-Za-z0-9_-]{8}\.\w+$/.test(f));
  if (cand.includes(ref)) continue; // ainda existe no build: nada a trocar (cobre nomes repetidos como index.*.css)
  if (cand.length !== 1) { console.error(`religar_home: ${ref} -> ${cand.length} candidatos no dist`); process.exit(4); }
  if (cand[0] !== ref) { novo = novo.split('/_astro/' + ref).join('/_astro/' + cand[0]); trocas++; }
}
if (trocas) {
  copyFileSync(arq, arq + '.bak_' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12));
  writeFileSync(arq, novo);
}
console.log(`religar_home: ${refs.length} referencias, ${trocas} trocadas`);
