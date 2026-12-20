// POST /api/cliente/{entrar|dados|sair|excluir} — área do cliente. Só aceita POST da própria origem (CSRF), responde com
// redirecionamento para a página (funciona sem JS). Nada de e-mail ou dado do cliente em query string.
import type { APIRoute } from 'astro';
import {
  COOKIE,
  cookieSessao,
  emailDaSessao,
  excluirCliente,
  gravarCliente,
  lerCliente,
  origemValida,
  pedirLink,
  sair,
  urlBuscaValida,
} from '../../../lib/cliente';
import { config } from '../../../lib/config';

export const prerender = false;

const voltar = (destino: string, extra: Record<string, string> = {}): Response =>
  new Response(null, { status: 303, headers: { Location: destino, 'Cache-Control': 'no-store', ...extra } });

export const POST: APIRoute = async ({ params, request, cookies, clientAddress }) => {
  if (!config().areaCliente) return new Response('Não encontrado', { status: 404 });
  if (!origemValida(request)) return new Response('Origem inválida', { status: 403 });
  const form = await request.formData();
  const acao = params.acao ?? '';
  const sessao = cookies.get(COOKIE)?.value;

  if (acao === 'entrar') {
    const r = await pedirLink(String(form.get('email') ?? '').slice(0, 254), clientAddress ?? '0.0.0.0');
    if (!r.ok) return voltar(`/area-do-cliente?erro=${encodeURIComponent(r.motivo ?? 'erro')}`);
    // Modo teste (prévia): o link vai num cookie curto e HttpOnly só para ser mostrado UMA vez na tela (não sai na URL).
    if (r.linkTeste) return voltar('/area-do-cliente?enviado=1', { 'Set-Cookie': `laupp_link_teste=${encodeURIComponent(r.linkTeste)}; Path=/area-do-cliente; HttpOnly; Secure; SameSite=Strict; Max-Age=300` });
    return voltar('/area-do-cliente?enviado=1');
  }

  const email = await emailDaSessao(sessao);
  if (!email) return voltar('/area-do-cliente');

  if (acao === 'sair') {
    await sair(sessao);
    return voltar('/area-do-cliente?saiu=1', { 'Set-Cookie': cookieSessao('', 0) });
  }
  if (acao === 'excluir') {
    if (String(form.get('confirmo') ?? '') !== 'sim') return voltar('/area-do-cliente?erro=' + encodeURIComponent('Marque a confirmação para excluir.'));
    await excluirCliente(email, sessao ?? '');
    return voltar('/area-do-cliente?excluido=1', { 'Set-Cookie': cookieSessao('', 0) });
  }
  if (acao === 'dados') {
    const d = await lerCliente(email);
    const op = String(form.get('op') ?? '');
    if (op === 'favoritos') {
      const novos = String(form.get('codigos') ?? '').split(',').map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0 && n < 10_000_000).slice(0, 100);
      d.favoritos = form.get('substituir') === '1' ? novos : [...new Set([...d.favoritos, ...novos])].slice(0, 100);
    } else if (op === 'busca') {
      const url = urlBuscaValida(String(form.get('url') ?? ''));
      const nome = String(form.get('nome') ?? '').trim().slice(0, 60) || 'Minha busca';
      if (url && !d.buscas.some((b) => b.url === url)) d.buscas = [...d.buscas, { nome, url, criadaEm: new Date().toISOString() }].slice(-20);
    } else if (op === 'remover-busca') {
      const url = String(form.get('url') ?? '');
      d.buscas = d.buscas.filter((b) => b.url !== url);
    } else if (op === 'alertas') {
      d.alertas = { novo: form.get('novo') === '1', precoReduzido: form.get('preco') === '1' };
    } else if (op === 'contato') {
      d.contato = { whatsapp: String(form.get('whatsapp') ?? '').replace(/\D/g, '').slice(0, 13), aceitaEmail: form.get('aceitaEmail') === '1', aceitaWhatsapp: form.get('aceitaWhatsapp') === '1' };
    }
    await gravarCliente(d);
    return voltar('/area-do-cliente?salvo=1');
  }
  return new Response('Ação desconhecida', { status: 404 });
};
