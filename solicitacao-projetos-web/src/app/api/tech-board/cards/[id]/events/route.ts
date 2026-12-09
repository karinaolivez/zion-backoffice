import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { actorName, badBody, isUuid, readJson, serverError } from '@/lib/server/helpers';

type Params = { params: Promise<{ id: string }> };

/** GET /api/tech-board/cards/:id/events -> histórico + comentários (mais antigos primeiro) */
export async function GET(request: NextRequest, { params }: Params) {
  const denied = requireRole(request, 'kanban');
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ success: true, data: [] });

  try {
    const data = await query(
      'SELECT * FROM tech_board_card_events WHERE card_id = $1 ORDER BY created_at ASC',
      [id]
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('Erro ao buscar histórico:', error, 'Erro ao buscar histórico');
  }
}

/** POST /api/tech-board/cards/:id/events { author, body } -> novo comentário */
export async function POST(request: NextRequest, { params }: Params) {
  const denied = requireRole(request, 'kanban');
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Card não encontrado' }, { status: 404 });

  const payload = await readJson(request);
  if (!payload) return badBody();

  const text = typeof payload.body === 'string' ? payload.body.trim().slice(0, 3000) : '';
  if (!text) return NextResponse.json({ error: 'Escreva o comentário' }, { status: 400 });
  const author = actorName(payload.author);
  if (!author) return NextResponse.json({ error: 'Informe seu nome' }, { status: 400 });

  try {
    const [card] = await query('SELECT id FROM tech_board_cards WHERE id = $1', [id]);
    if (!card) return NextResponse.json({ error: 'Card não encontrado' }, { status: 404 });
    const [data] = await query(
      `INSERT INTO tech_board_card_events (card_id, event_type, author_name, body)
       VALUES ($1, 'COMMENT', $2, $3) RETURNING *`,
      [id, author, text]
    );
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    return serverError('Erro ao comentar:', error, 'Erro ao salvar comentário');
  }
}
