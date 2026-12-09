import 'server-only';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Pool, PoolClient, types } from 'pg';

// DATE (prazo) volta como 'YYYY-MM-DD', sem conversão de fuso
types.setTypeParser(1082, (value: string) => value);

/**
 * Conexão com o Postgres (Supabase, Render, Neon... qualquer um).
 * Configure DATABASE_URL. Na primeira consulta o app cria as tabelas (db/schema.sql).
 */

declare global {
  // eslint-disable-next-line no-var
  var __zionPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __zionSchemaReady: Promise<void> | undefined;
}

function getPool(): Pool {
  if (!global.__zionPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL não configurada');
    const local = /localhost|127\.0\.0\.1/.test(url) || process.env.DATABASE_SSL === 'false';
    global.__zionPool = new Pool({
      connectionString: url,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return global.__zionPool;
}

function ensureSchema(): Promise<void> {
  if (!global.__zionSchemaReady) {
    const sql = readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8');
    global.__zionSchemaReady = getPool()
      .query(sql)
      .then(() => undefined)
      .catch((error) => {
        global.__zionSchemaReady = undefined;
        throw error;
      });
  }
  return global.__zionSchemaReady;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function query<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema();
  const result = await getPool().query(text, params);
  return result.rows as T[];
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
