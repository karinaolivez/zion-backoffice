import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { query, transaction } from '@/lib/server/db';
import { actorName, badBody, isUuid, readJson, serverError } from '@/lib/server/helpers';
import { ProjectRequestStatus } from '@/types/project-requests';

type Params = { params: Promise<{ id: string }> };

const DETAIL_SQL = `
  SELECT r.id, r.area_id, r.requester_name, r.requester_email, r.requester_whatsapp, r.title, r.description,
         r.status, r.viewed_at, r.viewed_by_name, r.moderator_notes, r.decided_at, r.decided_by_name,
         r.created_at, r.updated_at,
         json_build_object('id', a.id, 'name', a.name, 'slug', a.slug) AS area
    FROM project_requests r
    JOIN church_areas a ON a.id = r.area_id
   WHERE r.id = $1`;

/**
 * GET /api/project-requests/:id?by=<nome>
 * Abre a solicitação. Na primeira abertura marca como EM_ANALISE e registra quem viu e quando.
 */
export async function GET(request: NextRequest, { params }: Params) {
  const denied = requireRole(request, 'moderacao');
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Solicitação não encontrada' }, { status: 404 });
  const viewer = actorName(new URL(request.url).searchParams.get('by')) || 'Moderação';

  try {
    await query(
      `UPDATE project_requests
          SET viewed_at = COALESCE(viewed_at, NOW()),
              viewed_by_name = CASE WHEN viewed_at IS NULL THEN $2 ELSE viewed_by_name END,
              status = CASE WHEN status = 'NOVA' THEN 'EM_ANALISE' ELSE status END,
              updated_at = NOW()
        WHERE id = $1 AND (viewed_at IS NULL OR status = 'NOVA')`,
      [id, viewer]
    );
    const [data] = await query(DETAIL_SQL, [id]);
    if (!data) return NextResponse.json({ error: 'Solicitação não encontrada' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('Erro ao buscar solicitação:', error, 'Erro ao buscar solicitação');
  }
}

/**
 * PATCH /api/project-requests/:id { status: 'APROVADA' | 'RECUSADA', moderator_notes?, actor }
 * Aprovar cria o card no Backlog do Kanban.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const denied = requireRole(request, 'moderacao');
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Solicitação não encontrada' }, { status: 404 });

  const body = await readJson(request);
  if (!body) return badBody();

  const status = body.status;
  if (status !== ProjectRequestStatus.APROVADA && status !== ProjectRequestStatus.RECUSADA) {
    return NextResponse.json({ error: 'Status inválido' }, { status: 400 });
  }
  const notes = typeof body.moderator_notes === 'string' ? body.moderator_notes.trim().slice(0, 2000) : '';
  const actor = actorName(body.actor) || 'Moderação';

  try {
    const found = await transaction(async (client) => {
      const updated = await client.query(
        `UPDATE project_requests
            SET status = $2, moderator_notes = $3, decided_at = NOW(), decided_by_name = $4, updated_at = NOW()
          WHERE id = $1
          RETURNING id`,
        [id, status, notes || null, actor]
      );
      if (updated.rowCount === 0) return false;

      if (status === ProjectRequestStatus.APROVADA) {
        const card = await client.query(
          `INSERT INTO tech_board_cards (request_id, title, description, area_name, requester_name, requester_whatsapp, column_key, position)
           SELECT r.id, r.title, r.description, a.name, r.requester_name, r.requester_whatsapp, 'BACKLOG', $2
             FROM project_requests r JOIN church_areas a ON a.id = r.area_id
            WHERE r.id = $1
           ON CONFLICT (request_id) DO NOTHING
           RETURNING id`,
          [id, Date.now()]
        );
        if (card.rows[0]) {
          await client.query(
            `INSERT INTO tech_board_card_events (card_id, event_type, author_name, to_value, body)
             VALUES ($1, 'CREATED', $2, 'BACKLOG', 'Aprovado na moderação de projetos')`,
            [card.rows[0].id, actor]
          );
        }
      }
      return true;
    });

    if (!found) return NextResponse.json({ error: 'Solicitação não encontrada' }, { status: 404 });
    const [data] = await query(DETAIL_SQL, [id]);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('Erro ao moderar solicitação:', error, 'Erro ao atualizar solicitação');
  }
}
