import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// Lazy DB proxy — only connects when first accessed
let _db: DrizzleDB | null = null;

function getDb(): DrizzleDB {
  if (!_db) {
    const sql = postgres(process.env.DATABASE_URL!, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
    _db = drizzle(sql, { schema });
  }
  return _db;
}

// Cast through unknown to avoid TypeScript overlap error
export const db = new Proxy({} as DrizzleDB, {
  get(_target, prop) {
    const instance = getDb() as unknown as Record<string | symbol, unknown>;
    return instance[prop];
  },
});

export * from './schema';
export { schema };
