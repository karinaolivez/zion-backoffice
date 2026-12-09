import { NextRequest, NextResponse } from 'next/server';
import { hasSession, requireRole } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { serverError } from '@/lib/server/helpers';

/** GET /api/church-areas -> áreas ativas (formulário dos líderes e moderação) */
export async function GET(request: NextRequest) {
  if (!hasSession(request, 'moderacao')) {
    const denied = requireRole(request, 'lider');
    if (denied) return denied;
  }
  try {
    const data = await query(
      'SELECT id, name, slug, description FROM church_areas WHERE is_active = true ORDER BY name ASC'
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('Erro ao buscar áreas:', error, 'Erro ao buscar áreas');
  }
}
