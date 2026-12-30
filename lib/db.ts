import { Pool } from "pg";
declare global { var cloudwisePool: Pool | undefined; }
export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured. Add your Neon PostgreSQL connection string to .env.local.");
  if (!global.cloudwisePool) global.cloudwisePool = new Pool({ connectionString:process.env.DATABASE_URL, ssl:process.env.DATABASE_URL.includes("localhost")?false:{rejectUnauthorized:false}, max:5 });
  return global.cloudwisePool;
}
export async function ensureSchema() {
  const pool=getPool();
  await pool.query(`CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, workload JSONB NOT NULL,
    result JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
}
