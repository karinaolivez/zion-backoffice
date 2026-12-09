import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import {
  actorName,
  badBody,
  isUuid,
  logTechBoardEvents,
  parseDueDate,
  readJson,
  serverError,
  TechBoardEventInput,
} from '@/lib/server/helpers';
import { TECH_BOARD_COLUMNS } from '@/types/project-requests';

type Params = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: 'Card não encontrado' }, { status: 404 });

/**
 * PATCH /api/tech-board/cards/:id -> mover coluna, responsável, prazo, editar.
 * Mudança de coluna, responsável e prazo entra no histórico com data/hora e autor (body.actor).
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const denied = requireRole(request, 'kanban');
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return notFound();

  const body = await readJson(request);
  if (!body) return badBody();

  const updates: Record<string, unknown> = {};

  if (body.column_key !== undefined) {
    if (!(TECH_BOARD_COLUMNS as readonly string[]).includes(String(body.column_key))) {
      return NextResponse.json({ error: 'Coluna inválida' }, { status: 400 });
    }
    updates.column_key = body.column_key;
  }
  if (body.position !== undefined) {
    const position = Number(body.position);
    if (!Number.isFinite(position)) return NextResponse.json({ error: 'Posição inválida' }, { status: 400 });
    updates.position = position;
  }
  if (body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 150) : '';
    if (title.length < 3) return NextResponse.json({ error: 'Informe um título' }, { status: 400 });
    updates.title = title;
  }
  for (const field of ['description', 'area_name', 'assignee'] as const) {
    if (body[field] !== undefined) {
      const value = typeof body[field] === 'string' ? (body[field] as string).trim() : '';
      updates[field] = value ? value.slice(0, field === 'description' ? 5000 : 255) : null;
    }
  }
  const due = parseDueDate(body.due_date);
  if (!due.ok) return NextResponse.json({ error: 'Prazo inválido' }, { status: 400 });
  if (due.value !== undefined) updates.due_date = due.value;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Nada para atualizar' }, { status: 400 });
  }

  try {
    const [current] = await query('SELECT * FROM tech_board_cards WHERE id = $1', [id]);
    if (!current) return notFound();

    // Datas de início/conclusão acompanham a coluna
    const now = new Date().toISOString();
    const movedTo = updates.column_key as string | undefined;
    if (movedTo && movedTo !== current.column_key) {
      if (movedTo === 'EM_ANDAMENTO' && !current.started_at) updates.started_at = now;
      if (movedTo === 'CONCLUIDO') updates.completed_at = now;
      else if (current.column_key === 'CONCLUIDO') updates.completed_at = null;
    }

    const fields = Object.keys(updates);
    const sets = fields.map((field, i) => `${field} = $${i + 2}`).join(', ');
    const [data] = await query(
      `UPDATE tech_board_cards SET ${sets}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id, ...fields.map((f) => updates[f])]
    );
    if (!data) return notFound();

    const author = actorName(body.actor);
    const events: TechBoardEventInput[] = [];
    if (movedTo && movedTo !== current.column_key) {
      events.push({ card_id: id, event_type: 'MOVED', author_name: author, from_value: current.column_key, to_value: movedTo });
    }
    if ('assignee' in updates && (updates.assignee || null) !== (current.assignee || null)) {
      events.push({
        card_id: id,
        event_type: 'ASSIGNED',
        author_name: author,
        from_value: current.assignee || null,
        to_value: (updates.assignee as string | null) || null,
      });
    }
    if ('due_date' in updates && (updates.due_date || null) !== (current.due_date || null)) {
      events.push({
        card_id: id,
        event_type: 'DUE_DATE',
        author_name: author,
        from_value: current.due_date || null,
        to_value: (updates.due_date as string | null) || null,
      });
    }
    const edited = (['title', 'description', 'area_name'] as const).some(
      (field) => field in updates && (updates[field] || null) !== (current[field] || null)
    );
    if (edited) events.push({ card_id: id, event_type: 'EDITED', author_name: author });
    await logTechBoardEvents(events);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('Erro ao atualizar card:', error, 'Erro ao atualizar card');
  }
}

/** DELETE /api/tech-board/cards/:id */
export async function DELETE(request: NextRequest, { params }: Params) {
  const denied = requireRole(request, 'kanban');
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return notFound();

  try {
    await query('DELETE FROM tech_board_cards WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError('Erro ao remover card:', error, 'Erro ao remover card');
  }
}
