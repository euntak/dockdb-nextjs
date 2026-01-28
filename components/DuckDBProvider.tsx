'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import {
  initDuckDB,
  executeQuery,
  loadCSVFromURL,
  listTables,
  dropTable,
  exportToCSV,
  type QueryResult,
} from '@/lib/duckdb';

type DuckDBContextType = {
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  tables: string[];
  lastResult: QueryResult | null;
  runQuery: (sql: string) => Promise<QueryResult>;
  loadTable: (tableName: string, url: string) => Promise<void>;
  removeTable: (tableName: string) => Promise<void>;
  refreshTables: () => Promise<void>;
  exportResult: () => string;
};

const DuckDBContext = createContext<DuckDBContextType | null>(null);

export function useDuckDB() {
  const context = useContext(DuckDBContext);
  if (!context) {
    throw new Error('useDuckDB must be used within a DuckDBProvider');
  }
  return context;
}

type Props = {
  children: React.ReactNode;
};

export default function DuckDBProvider({ children }: Props) {
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tables, setTables] = useState<string[]>([]);
  const [lastResult, setLastResult] = useState<QueryResult | null>(null);

  // Initialize DuckDB
  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
        setError(null);
        await initDuckDB();
        setIsReady(true);
        await refreshTablesInternal();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize DuckDB');
        console.error('DuckDB init error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, []);

  const refreshTablesInternal = async () => {
    try {
      const tableList = await listTables();
      setTables(tableList);
    } catch (err) {
      console.error('Failed to list tables:', err);
    }
  };

  const runQuery = useCallback(async (sql: string): Promise<QueryResult> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await executeQuery(sql);
      setLastResult(result);
      await refreshTablesInternal(); // Refresh tables in case query created/dropped tables
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Query failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadTable = useCallback(
    async (tableName: string, url: string): Promise<void> => {
      setIsLoading(true);
      setError(null);
      try {
        await loadCSVFromURL(tableName, url);
        await refreshTablesInternal();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load table';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const removeTable = useCallback(async (tableName: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      await dropTable(tableName);
      await refreshTablesInternal();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove table';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshTables = useCallback(async (): Promise<void> => {
    await refreshTablesInternal();
  }, []);

  const exportResult = useCallback((): string => {
    if (!lastResult) return '';
    return exportToCSV(lastResult);
  }, [lastResult]);

  return (
    <DuckDBContext.Provider
      value={{
        isReady,
        isLoading,
        error,
        tables,
        lastResult,
        runQuery,
        loadTable,
        removeTable,
        refreshTables,
        exportResult,
      }}
    >
      {children}
    </DuckDBContext.Provider>
  );
}
