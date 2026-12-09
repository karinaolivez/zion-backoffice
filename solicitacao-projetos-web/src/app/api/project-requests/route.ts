import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { badBody, isUuid, onlyDigits, readJson, serverError, str } from '@/lib/server/helpers';
import { PROJECT_REQUEST_LIMITS, ProjectRequestStatus } from '@/types/project-requests';

/**
 * GET /api/project-requests?status=OPEN|NOVA|EM_ANALISE|APROVADA|RECUSADA
 * Lista resumida para a moderação. OPEN = NOVA + EM_ANALISE.
 */
export async function GET(request: NextRequest) {
  const denied = requireRole(request, 'moderacao');
  if (denied) return denied;

  const status = new URL(request.url).searchParams.get('status');
  const where: string[] = [];
  const params: unknown[] = [];
  if (status === 'OPEN') {
    where.push(`status IN ('NOVA', 'EM_ANALISE')`);
  } else if (status && (Object.values(ProjectRequestStatus) as string[]).includes(status)) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }

  try {
    const [requests, areas] = await Promise.all([
      query(
        `SELECT id, area_id, title, status, requester_name, created_at, viewed_at
           FROM project_requests ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
          ORDER BY created_at DESC`,
        params
      ),
      query('SELECT id, name, slug FROM church_areas ORDER BY name ASC'),
    ]);
    return NextResponse.json({ success: true, data: { requests, areas } });
  } catch (error) {
    return serverError('Erro ao listar solicitações:', error, 'Erro ao listar solicitações');
  }
}

/**
 * POST /api/project-requests
 * Cria uma solicitação (formulário dos líderes). Nome, e-mail e WhatsApp vêm do formulário.
 */
export async function POST(request: NextRequest) {
  const denied = requireRole(request, 'lider');
  if (denied) return denied;

  const body = await readJson(request);
  if (!body) return badBody();

  // Campo escondido contra robôs: pessoas não preenchem
  if (str(body.website, 200)) return NextResponse.json({ success: true, data: {} }, { status: 201 });

  const areaId = str(body.area_id, 64);
  const name = str(body.name, 255);
  const email = str(body.email, 255);
  const title = str(body.title, 1000);
  const description = str(body.description, 20000);
  const whatsapp = onlyDigits(str(body.whatsapp, 40));

  const L = PROJECT_REQUEST_LIMITS;
  const errors: Record<string, string> = {};
  if (name.length < 3) errors.name = 'Informe seu nome';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'E-mail inválido';
  if (!areaId || !isUuid(areaId)) errors.area_id = 'Selecione a área';
  if (title.length < L.titleMin || title.length > L.titleMax) {
    errors.title = `O título deve ter entre ${L.titleMin} e ${L.titleMax} caracteres`;
  }
  if (description.length < L.descriptionMin || description.length > L.descriptionMax) {
    errors.description = `A descrição deve ter entre ${L.descriptionMin} e ${L.descriptionMax} caracteres`;
  }
  if (whatsapp.length < L.whatsappMinDigits || whatsapp.length > L.whatsappMaxDigits) {
    errors.whatsapp = 'Informe um WhatsApp válido com DDD';
  }
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: 'Dados inválidos', fields: errors }, { status: 400 });
  }

  try {
    const [area] = await query('SELECT id FROM church_areas WHERE id = $1 AND is_active = true', [areaId]);
    if (!area) {
      return NextResponse.json({ error: 'Dados inválidos', fields: { area_id: 'Área inválida' } }, { status: 400 });
    }

    const [data] = await query(
      `INSERT INTO project_requests (area_id, requester_name, requester_email, requester_whatsapp, title, description, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'NOVA')
       RETURNING id, title, status, created_at`,
      [areaId, name, email || null, whatsapp, title, description]
    );
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    return serverError('Erro ao criar solicitação:', error, 'Erro ao enviar solicitação');
  }
}
