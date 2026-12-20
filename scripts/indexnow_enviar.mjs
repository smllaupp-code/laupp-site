// Envia URLs ao IndexNow (Bing, Yandex etc.). A chave é PÚBLICA (fica em /<chave>.txt no site) e é lida do cofre DENTRO do
// script, sem imprimir. Uso: node scripts/indexnow_enviar.mjs /blog/slug-1 /blog/slug-2 /blog /sitemap-blog.xml
import { readFileSync } from 'node:fs';

const HOST = 'laupp.com.br';
let chave = '';
try {
  for (const linha of readFileSync('D:\\ProjetosClaude\\Credentials\\indexnow.env', 'utf-8').split(/\r?\n/)) {
    const m = /^\s*INDEXNOW_KEY\s*=\s*(.*)\s*$/.exec(linha);
    if (m) chave = m[1].replace(/^['"]|['"]$/g, '').trim();
  }
} catch {
  /* sem chave */
}
if (!chave) {
  console.error('Sem INDEXNOW_KEY: nada enviado.');
  process.exit(1);
}
const caminhos = process.argv.slice(2);
if (!caminhos.length) {
  console.error('Informe os caminhos (ex.: /blog/slug).');
  process.exit(1);
}
const urlList = caminhos.map((c) => `https://${HOST}${c.startsWith('/') ? c : '/' + c}`);
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: chave, keyLocation: `https://${HOST}/${chave}.txt`, urlList }),
});
console.log('IndexNow HTTP', r.status, '·', urlList.length, 'URLs');
