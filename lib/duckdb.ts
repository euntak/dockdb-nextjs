import * as duckdb from '@duckdb/duckdb-wasm';

const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();

let db: duckdb.AsyncDuckDB | null = null;
let conn: duckdb.AsyncDuckDBConnection | null = null;

export type QueryResult = {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
};

/**
 * Initialize DuckDB-WASM
 */
export async function initDuckDB(): Promise<void> {
  if (db && conn) {
    return; // Already initialized
  }

  const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);

  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], {
      type: 'text/javascript',
    })
  );

  const worker = new Worker(workerUrl);
  const logger = new duckdb.ConsoleLogger();
  db = new duckdb.AsyncDuckDB(logger, worker);

  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);

  conn = await db.connect();
  console.log('DuckDB-WASM initialized successfully');
}

/**
 * Get the DuckDB connection
 */
export function getConnection(): duckdb.AsyncDuckDBConnection | null {
  return conn;
}

/**
 * Get the DuckDB instance
 */
export function getDB(): duckdb.AsyncDuckDB | null {
  return db;
}

/**
 * Load a CSV file from URL into a DuckDB table
 */
export async function loadCSVFromURL(
  tableName: string,
  url: string
): Promise<void> {
  if (!db || !conn) {
    throw new Error('DuckDB not initialized');
  }

  // Fetch CSV content
  const response = await fetch(url);
  const csvText = await response.text();

  // Register file in DuckDB virtual filesystem
  await db.registerFileText(`${tableName}.csv`, csvText);

  // Create table from CSV
  await conn.query(`
    CREATE OR REPLACE TABLE ${tableName} AS 
    SELECT * FROM read_csv_auto('${tableName}.csv', header=true, ignore_errors=true)
  `);

  console.log(`Loaded table: ${tableName}`);
}

/**
 * Execute a SQL query and return results
 */
export async function executeQuery(sql: string): Promise<QueryResult> {
  if (!conn) {
    throw new Error('DuckDB not initialized');
  }

  // Split by semicolon to handle multiple statements
  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  let lastResult: duckdb.Table | null = null;

  for (const statement of statements) {
    lastResult = await conn.query(statement);
  }

  if (!lastResult) {
    return { columns: [], rows: [], rowCount: 0 };
  }

  const columns = lastResult.schema.fields.map((f) => f.name);
  const rows = lastResult.toArray().map((row) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col) => {
      obj[col] = formatValue(row[col]);
    });
    return obj;
  });

  return {
    columns,
    rows,
    rowCount: rows.length,
  };
}

/**
 * Get list of tables in the database
 */
export async function listTables(): Promise<string[]> {
  if (!conn) {
    throw new Error('DuckDB not initialized');
  }

  const result = await conn.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'main'"
  );

  return result.toArray().map((row) => String(row.table_name));
}

/**
 * Drop a table from the database
 */
export async function dropTable(tableName: string): Promise<void> {
  if (!conn) {
    throw new Error('DuckDB not initialized');
  }

  await conn.query(`DROP TABLE IF EXISTS "${tableName}"`);
}

/**
 * Format a value for display
 */
function formatValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return value;
}

/**
 * Export query result to CSV string
 */
export function exportToCSV(result: QueryResult): string {
  if (result.rows.length === 0) {
    return '';
  }

  const header = result.columns.join(',');
  const rows = result.rows.map((row) =>
    result.columns
      .map((col) => {
        const val = row[col];
        if (val === null || val === undefined) return '';
        const str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
      })
      .join(',')
  );

  return [header, ...rows].join('\n');
}
