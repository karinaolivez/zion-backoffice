import 'server-only';
import { NextResponse } from 'next/server';
import { query } from './db';

export const onlyDigits = (value: string) => (value || '').replace(/\D/g, '');

export const str = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Prazo vindo do cliente: 'YYYY-MM-DD', '' ou null (limpa). undefined = não mexe. */
export function parseDueDate(value: unknown): { ok: true; value: string | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null || value === '') return { ok: true, value: null };
  if (typeof value === 'string' && DATE_RE.test(value) && !Number.isNaN(Date.parse(value))) {
    return { ok: true, value };
  }
  return { ok: false };
}

export const actorName = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, 255) : null;

export const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return null;
  }
}

export const badBody = () => NextResponse.json({ error: 'Corpo da requisição inválido' }, { status: 400 });

export function serverError(label: string, error: unknown, message: string) {
  console.error(label, error);
  return NextResponse.json({ error: message }, { status: 500 });
}

export interface TechBoardEventInput {
  card_id: string;
  event_type: 'CREATED' | 'MOVED' | 'ASSIGNED' | 'DUE_DATE' | 'EDITED' | 'COMMENT';
  author_name?: string | null;
  from_value?: string | null;
  to_value?: string | null;
  body?: string | null;
}

/** Grava eventos no histórico do card. Falha no histórico não derruba a operação principal. */
export async function logTechBoardEvents(events: TechBoardEventInput[]) {
  for (const e of events) {
    try {
      await query(
        `INSERT INTO tech_board_card_events (card_id, event_type, author_name, from_value, to_value, body)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [e.card_id, e.event_type, e.author_name ?? null, e.from_value ?? null, e.to_value ?? null, e.body ?? null]
      );
    } catch (error) {
      console.error('Kanban: erro ao gravar histórico', error);
    }
  }
}

/** Datas como string (o pg devolve DATE como Date por padrão) */
export function serializeCard<T extends Record<string, unknown>>(card: T): T {
  const due = card.due_date as unknown;
  if (due instanceof Date) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return { ...card, due_date: `${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}` };
  }
  return card;
}
