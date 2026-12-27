import 'server-only'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Base de datos. Sin DATABASE_URL arranca una base Postgres embebida (PGlite)
 * en `.local/pgdata`, sin instalar nada. Con DATABASE_URL usa ese Postgres.
 * Las dos exponen lo mismo: `q(sql, params)` devuelve las filas.
 */
type Fila = Record<string, any>
type Base = { query: (sql: string, params?: unknown[]) => Promise<Fila[]> }
type Tx = (f: (b: Base) => Promise<void>) => Promise<void>

const g = globalThis as unknown as { __base?: Promise<Base> }

async function abrir(): Promise<Base> {
  const url = process.env.DATABASE_URL
  let base: Base
  let transaccion: Tx
  if (url) {
    const postgres = (await import('postgres')).default
    const sql = postgres(url, { max: 5, prepare: false, onnotice: () => {} })
    base = { query: (s, p = []) => sql.unsafe(s, p as any[]) as unknown as Promise<Fila[]> }
    transaccion = async (f) => { await sql.begin((tx) => f({ query: (s, p = []) => tx.unsafe(s, p as any[]) as unknown as Promise<Fila[]> })) }
  } else {
    const { PGlite } = await import('@electric-sql/pglite')
    const dir = path.join(process.cwd(), '.local', 'pgdata')
    fs.mkdirSync(dir, { recursive: true })
    const pg = new PGlite(dir)
    await pg.waitReady
    base = { query: async (s, p = []) => (await pg.query(s, p as any[])).rows as Fila[] }
    transaccion = async (f) => { await pg.transaction((tx) => f({ query: async (s, p = []) => (await tx.query(s, p as any[])).rows as Fila[] })) }
  }
  const esquema = fs.readFileSync(path.join(process.cwd(), 'db', 'esquema.sql'), 'utf8')
  for (const sentencia of esquema.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) {
    await base.query(sentencia)
  }
  const [{ n }] = await base.query('select count(*)::int as n from personas')
  if (n === 0) {
    const { sembrar } = await import('@/db/semilla')
    // Todo o nada: si la carga inicial falla, la base queda vacía y se reintenta
    await transaccion(sembrar)
  }
  return base
}

export function base(): Promise<Base> {
  if (!g.__base) g.__base = abrir().catch((e) => { g.__base = undefined; throw e })
  return g.__base
}

export async function q<T = Fila>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await base()).query(sql, params)) as T[]
}

export async function q1<T = Fila>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(sql, params))[0]
}
