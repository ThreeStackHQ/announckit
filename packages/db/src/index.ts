// AnnouncKit — DB client (Drizzle ORM + postgres.js)
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Validate env before creating the pool
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

// Single shared postgres.js connection pool
const client = postgres(process.env.DATABASE_URL, {
  max: 10,
  idle_timeout: 30,
});

export const db = drizzle(client, { schema });

// Re-export everything so apps can import from @announckit/db
export * from "./schema";
