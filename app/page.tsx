'use client';

import DuckDBProvider, { useDuckDB } from '@/components/DuckDBProvider';
import QueryEditor from '@/components/QueryEditor';
import ResultsTable from '@/components/ResultsTable';
import FileManager from '@/components/FileManager';

function StatusBar() {
  const { isReady, isLoading, error } = useDuckDB();

  if (error) {
    return (
      <div className="p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-300">
        Error: {error}
      </div>
    );
  }

  if (!isReady) {
    return (
      <div className="p-4 bg-slate-700 rounded-lg text-slate-300">
        Initializing DuckDB...
      </div>
    );
  }

  return (
    <div className="p-4 bg-green-900/50 border border-green-700 rounded-lg text-green-300">
      {isLoading ? 'Processing...' : 'DuckDB Ready'}
    </div>
  );
}

function MainContent() {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-800 border-r border-slate-700 p-4 flex flex-col">
        <h1 className="text-xl font-bold text-yellow-500 mb-6 flex items-center gap-2">
          <span>🦆</span> DuckDB + R2
        </h1>
        <FileManager className="flex-1" />
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-5xl mx-auto space-y-6">
          <StatusBar />
          <QueryEditor />
          <ResultsTable />

          {/* Example Queries */}
          <div className="bg-slate-800 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-yellow-500 mb-3">
              Example Queries
            </h3>
            <div className="flex flex-wrap gap-2">
              <ExampleButton query="SELECT 1 + 1 AS result;">
                Basic Math
              </ExampleButton>
              <ExampleButton query="SELECT version() AS duckdb_version;">
                Version
              </ExampleButton>
              <ExampleButton query="SELECT * FROM range(1, 10) AS t(num);">
                Range
              </ExampleButton>
              <ExampleButton query="SHOW TABLES;">Show Tables</ExampleButton>
              <ExampleButton query="SELECT unnest(['apple', 'banana', 'cherry']) AS fruit;">
                Arrays
              </ExampleButton>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function ExampleButton({
  query,
  children,
}: {
  query: string;
  children: React.ReactNode;
}) {
  const { runQuery } = useDuckDB();

  return (
    <button
      onClick={() => runQuery(query)}
      className="px-3 py-1.5 bg-slate-700 text-sm text-slate-200 rounded hover:bg-slate-600 transition-colors"
    >
      {children}
    </button>
  );
}

export default function Home() {
  return (
    <DuckDBProvider>
      <MainContent />
    </DuckDBProvider>
  );
}
