import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Acesso por senha compartilhada, sem login individual.
 *
 *   lider      -> formulário de solicitação (SENHA_LIDERES; se vazia, o formulário é aberto)
 *   moderacao  -> moderação (SENHA_MODERACAO) — líder de tecnologia e o head dele
 *   kanban     -> Kanban do time de tecnologia (SENHA_KANBAN)
 *
 * A sessão é um cookie httpOnly de 30 dias com um HMAC da senha:
 * trocar a senha desloga todo mundo daquele acesso.
 */

export const ROLES = ['lider', 'moderacao', 'kanban'] as const;
export type Role = (typeof ROLES)[number];

const ENV: Record<Role, string> = {
  lider: 'SENHA_LIDERES',
  moderacao: 'SENHA_MODERACAO',
  kanban: 'SENHA_KANBAN',
};

export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
export const cookieName = (role: Role) => `zion-${role}`;

export const isRole = (value: string): value is Role => (ROLES as readonly string[]).includes(value);

const passwordFor = (role: Role) => process.env[ENV[role]] || '';

/** Formulário dos líderes fica aberto se SENHA_LIDERES não estiver definida. */
export const isOpenAccess = (role: Role) => role === 'lider' && !passwordFor(role);

export function buildToken(role: Role): string | null {
  const password = passwordFor(role);
  if (!password) return null;
  const key = process.env.SESSION_SECRET || password;
  return createHmac('sha256', key).update(`zion:${role}:${password}`).digest('hex');
}

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export function checkPassword(role: Role, password: string) {
  const expected = passwordFor(role);
  return !!expected && !!password && safeEqual(password, expected);
}

export function hasSession(request: NextRequest, role: Role): boolean {
  if (isOpenAccess(role)) return true;
  const expected = buildToken(role);
  if (!expected) return false;
  const cookie = request.cookies.get(cookieName(role))?.value || '';
  return !!cookie && safeEqual(cookie, expected);
}

/** Retorna uma resposta 401/500 se a sessão não for válida, ou null se pode seguir. */
export function requireRole(request: NextRequest, role: Role): NextResponse | null {
  if (!isOpenAccess(role) && !buildToken(role)) {
    return NextResponse.json({ error: `Acesso não configurado (defina ${ENV[role]})` }, { status: 500 });
  }
  if (!hasSession(request, role)) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }
  return null;
}

export const envName = (role: Role) => ENV[role];
