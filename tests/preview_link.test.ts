import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ehRoboDePreviaDeLink } from '../src/lib/robo_preview.ts';

test('robôs de pré-visualização de link são reconhecidos', () => {
  for (const ua of [
    'WhatsApp/2.23.20.0 A',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Mozilla/5.0 (compatible; Twitterbot/1.0)',
    'TelegramBot (like TwitterBot)',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0)',
    'Slackbot-LinkExpanding 1.0',
    'Mozilla/5.0 (compatible; Discordbot/2.0)',
  ]) assert.equal(ehRoboDePreviaDeLink(ua), true, ua);
});

test('navegador comum, Googlebot, vazio e tipo errado NÃO são robô de prévia (continuam com 301)', () => {
  for (const ua of [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    '',
    null,
    undefined,
  ]) assert.equal(ehRoboDePreviaDeLink(ua as string | null | undefined), false, String(ua));
});

test('a ficha do imóvel só pula o 301 para robô de prévia', () => {
  const src = readFileSync(new URL('../src/pages/imovel/[slug].astro', import.meta.url), 'utf8');
  assert.match(src, /Astro\.url\.pathname !== canonico && !ehRoboDePreviaDeLink\(/);
  assert.match(src, /Astro\.redirect\(canonico, 301\)/);
});
