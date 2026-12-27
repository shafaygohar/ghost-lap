import { Pool } from "pg";

/**
 * The one thing the server needs from a database: send SQL, get rows back.
 * Values never go into the SQL text. They are written as $1, $2, ... and sent separately,
 * so nobody can smuggle in their own SQL.
 */
export interface Database {
  query<Row>(sql: string, values?: unknown[]): Promise<{ rows: Row[] }>;
}

/** Connects to PostgreSQL. The pool keeps a few connections open and shares them between requests. */
export function connect(address: string): Database & { end(): Promise<void> } {
  const pool = new Pool({ connectionString: address, connectionTimeoutMillis: 5000 });
  // A lost connection must not stop the server. The pool opens a new one when it needs it.
  pool.on("error", (error) => console.error("Lost a database connection:", error.message));
  return {
    query: async <Row>(sql: string, values?: unknown[]) => {
      const { rows } = await pool.query(sql, values);
      return { rows: rows as Row[] };
    },
    end: () => pool.end(),
  };
}
