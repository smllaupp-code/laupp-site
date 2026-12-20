// Acesso ao banco D1 "laupp-links" (binding LINKS) e ao token (secret LINKS_TOKEN) do mini CRM de links curtos.
import { env as envWorkers } from 'cloudflare:workers';
import type { Banco } from './links_dados.ts';

function lerEnv(): Record<string, unknown> {
  const dePages = (globalThis as { __LAUPP_ENV?: Record<string, unknown> }).__LAUPP_ENV ?? {};
  return { ...(envWorkers as Record<string, unknown>), ...dePages };
}
export function bancoLinks(): Banco | null {
  const b = lerEnv().LINKS as Banco | undefined;
  return b ?? null;
}
export function tokenLinks(): string {
  const t = lerEnv().LINKS_TOKEN;
  return typeof t === 'string' ? t.trim() : '';
}
