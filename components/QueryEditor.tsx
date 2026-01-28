'use client';

import React, { useState } from 'react';
import { useDuckDB } from './DuckDBProvider';

type Props = {
  className?: string;
};

export default function QueryEditor({ className = '' }: Props) {
  const { runQuery, isLoading, isReady, exportResult, lastResult } = useDuckDB();
  const [query, setQuery] = useState('SELECT 1 + 1 AS result;');
  const [queryError, setQueryError] = useState<string | null>(null);

  const handleRunQuery = async () => {
    if (!query.trim() || !isReady) return;

    setQueryError(null);
    try {
      await runQuery(query);
    } catch (err) {
      setQueryError(err instanceof Error ? err.message : 'Query failed');
    }
  };

  const handleExport = () => {
    const csv = exportResult();
    if (!csv) {
      alert('No results to export');
      return;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `query_result_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleRunQuery();
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div>
        <label
          htmlFor="query"
          className="block text-sm font-medium text-gray-300 mb-2"
        >
          SQL Query
        </label>
        <textarea
          id="query"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter your SQL query..."
          className="w-full h-40 p-4 bg-slate-800 border border-slate-600 rounded-lg text-white font-mono text-sm focus:outline-none focus:border-yellow-500 resize-y"
          disabled={!isReady}
        />
      </div>

      {queryError && (
        <div className="p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
          {queryError}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={handleRunQuery}
          disabled={isLoading || !isReady}
          className="px-6 py-2 bg-yellow-500 text-slate-900 font-semibold rounded-lg hover:bg-yellow-400 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Running...' : 'Run Query'}
        </button>

        <button
          onClick={handleExport}
          disabled={!lastResult || lastResult.rowCount === 0}
          className="px-6 py-2 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
        >
          Export CSV
        </button>

        <span className="text-sm text-slate-400">
          Press <kbd className="px-2 py-1 bg-slate-700 rounded">Ctrl</kbd> +{' '}
          <kbd className="px-2 py-1 bg-slate-700 rounded">Enter</kbd> to run
        </span>
      </div>
    </div>
  );
}
