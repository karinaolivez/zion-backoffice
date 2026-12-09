import { NextRequest, NextResponse } from 'next/server';
import {
  buildToken,
  checkPassword,
  cookieName,
  hasSession,
  isOpenAccess,
  isRole,
  SESSION_MAX_AGE,
} from '@/lib/server/auth';

type Params = { params: Promise<{ role: string }> };

/** GET /api/session/:role -> { authenticated, open } */
export async function GET(request: NextRequest, { params }: Params) {
  const { role } = await params;
  if (!isRole(role)) return NextResponse.json({ error: 'Acesso inválido' }, { status: 404 });
  const authenticated = hasSession(request, role);
  if (!authenticated) return NextResponse.json({ error: 'Não autenticado', open: false }, { status: 401 });
  return NextResponse.json({ success: true, data: { authenticated, open: isOpenAccess(role) } });
}

/** POST /api/session/:role { password } -> entra */
export async function POST(request: NextRequest, { params }: Params) {
  const { role } = await params;
  if (!isRole(role)) return NextResponse.json({ error: 'Acesso inválido' }, { status: 404 });

  let password = '';
  try {
    const body = await request.json();
    password = typeof body?.password === 'string' ? body.password : '';
  } catch {
    // corpo inválido -> senha vazia
  }

  if (isOpenAccess(role)) return NextResponse.json({ success: true });

  const token = buildToken(role);
  if (!token) return NextResponse.json({ error: 'Acesso não configurado no servidor' }, { status: 500 });
  if (!checkPassword(role, password)) return NextResponse.json({ error: 'Senha incorreta' }, { status: 401 });

  const response = NextResponse.json({ success: true });
  response.cookies.set(cookieName(role), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}

/** DELETE /api/session/:role -> sai */
export async function DELETE(_request: NextRequest, { params }: Params) {
  const { role } = await params;
  const response = NextResponse.json({ success: true });
  if (isRole(role)) response.cookies.set(cookieName(role), '', { path: '/', maxAge: 0 });
  return response;
}
