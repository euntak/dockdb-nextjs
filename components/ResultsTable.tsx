'use client';

import React from 'react';
import { useDuckDB } from './DuckDBProvider';

type Props = {
  className?: string;
};

export default function ResultsTable({ className = '' }: Props) {
  const { lastResult, isLoading } = useDuckDB();

  if (isLoading) {
    return (
      <div className={`bg-slate-800 rounded-lg p-6 ${className}`}>
        <h2 className="text-lg font-semibold text-yellow-500 mb-4">Results</h2>
        <p className="text-slate-400 italic">Executing query...</p>
      </div>
    );
  }

  if (!lastResult) {
    return (
      <div className={`bg-slate-800 rounded-lg p-6 ${className}`}>
        <h2 className="text-lg font-semibold text-yellow-500 mb-4">Results</h2>
        <p className="text-slate-400 italic">Run a query to see results</p>
      </div>
    );
  }

  if (lastResult.rowCount === 0) {
    return (
      <div className={`bg-slate-800 rounded-lg p-6 ${className}`}>
        <h2 className="text-lg font-semibold text-yellow-500 mb-4">Results</h2>
        <p className="text-slate-400 italic">
          Query executed successfully (no rows returned)
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-slate-800 rounded-lg p-6 ${className}`}>
      <h2 className="text-lg font-semibold text-yellow-500 mb-4">Results</h2>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {lastResult.columns.map((col) => (
                <th
                  key={col}
                  className="px-3 py-2 text-left bg-slate-700 text-yellow-500 font-semibold border-b border-slate-600 whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lastResult.rows.map((row, i) => (
              <tr key={i} className="hover:bg-slate-700/50 transition-colors">
                {lastResult.columns.map((col) => (
                  <td
                    key={col}
                    className="px-3 py-2 border-b border-slate-700 text-slate-200 max-w-xs truncate"
                    title={String(row[col] ?? '')}
                  >
                    {row[col] === null ? (
                      <span className="text-slate-500">NULL</span>
                    ) : (
                      String(row[col])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-sm text-slate-400">
        {lastResult.rowCount} row(s) returned
      </p>
    </div>
  );
}
