import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { actorName, badBody, logTechBoardEvents, parseDueDate, readJson, serverError, str } from '@/lib/server/helpers';
import { TECH_BOARD_COLUMNS, TechBoardColumn } from '@/types/project-requests';

/** GET /api/tech-board/cards -> todos os cards (com contagem de comentários) */
export async function GET(request: NextRequest) {
  const denied = requireRole(request, 'kanban');
  if (denied) return denied;

  try {
    const data = await query(
      `SELECT c.*,
              (SELECT COUNT(*)::int FROM tech_board_card_events e
                WHERE e.card_id = c.id AND e.event_type = 'COMMENT') AS comment_count
         FROM tech_board_cards c
        ORDER BY c.position ASC`
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('Erro ao buscar cards:', error, 'Erro ao buscar cards');
  }
}

/** POST /api/tech-board/cards -> card manual (sem solicitação vinculada) */
export async function POST(request: NextRequest) {
  const denied = requireRole(request, 'kanban');
  if (denied) return denied;

  const body = await readJson(request);
  if (!body) return badBody();

  const title = str(body.title, 150);
  if (title.length < 3) return NextResponse.json({ error: 'Informe um título' }, { status: 400 });

  const due = parseDueDate(body.due_date);
  if (!due.ok) return NextResponse.json({ error: 'Prazo inválido' }, { status: 400 });

  const column = (TECH_BOARD_COLUMNS as readonly string[]).includes(String(body.column_key))
    ? (body.column_key as TechBoardColumn)
    : 'BACKLOG';

  try {
    const [data] = await query(
      `INSERT INTO tech_board_cards (title, description, area_name, assignee, due_date, column_key, position, started_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7,
               CASE WHEN $6 = 'EM_ANDAMENTO' THEN NOW() END,
               CASE WHEN $6 = 'CONCLUIDO' THEN NOW() END)
       RETURNING *`,
      [
        title,
        str(body.description, 5000) || null,
        str(body.area_name, 255) || null,
        str(body.assignee, 255) || null,
        due.value ?? null,
        column,
        Date.now(),
      ]
    );
    await logTechBoardEvents([
      { card_id: data.id, event_type: 'CREATED', author_name: actorName(body.actor), to_value: column },
    ]);
    return NextResponse.json({ success: true, data: { ...data, comment_count: 0 } }, { status: 201 });
  } catch (error) {
    return serverError('Erro ao criar card:', error, 'Erro ao criar card');
  }
}
