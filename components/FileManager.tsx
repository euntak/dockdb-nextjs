'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useDuckDB } from './DuckDBProvider';

type R2File = {
  key: string;
  size: number;
  lastModified: string;
  url: string;
};

type Props = {
  className?: string;
};

export default function FileManager({ className = '' }: Props) {
  const { tables, loadTable, removeTable, isLoading, runQuery } = useDuckDB();
  const [r2Files, setR2Files] = useState<R2File[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch files from R2
  const fetchFiles = useCallback(async () => {
    setLoadingFiles(true);
    setError(null);
    try {
      const res = await fetch('/api/files');
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setR2Files(data.files || []);
    } catch (err) {
      console.error('Failed to fetch files:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch files');
    } finally {
      setLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Upload file to R2
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }

      await fetchFiles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  // Load file into DuckDB
  const handleLoadTable = async (file: R2File) => {
    const tableName = file.key.replace(/\.csv$/i, '').replace(/[^a-zA-Z0-9_]/g, '_');
    try {
      await loadTable(tableName, file.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load table');
    }
  };

  // Select table and show preview
  const handleSelectTable = (tableName: string) => {
    runQuery(`SELECT * FROM ${tableName} LIMIT 100;`);
  };

  // Delete file from R2
  const handleDeleteFile = async (key: string) => {
    if (!confirm(`Delete ${key} from R2?`)) return;

    try {
      const res = await fetch(`/api/files?key=${encodeURIComponent(key)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }
      await fetchFiles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete file');
    }
  };

  // Remove table from DuckDB
  const handleRemoveTable = async (tableName: string) => {
    if (!confirm(`Remove table ${tableName} from memory?`)) return;

    try {
      await removeTable(tableName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove table');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* R2 Files */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-yellow-500">R2 Files</h2>
          <button
            onClick={fetchFiles}
            disabled={loadingFiles}
            className="text-sm text-slate-400 hover:text-white transition-colors"
          >
            {loadingFiles ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>

        {error && (
          <div className="mb-3 p-2 bg-red-900/50 border border-red-700 rounded text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-2 mb-4">
          {r2Files.length === 0 ? (
            <p className="text-slate-400 text-sm italic">No files in R2</p>
          ) : (
            r2Files.map((file) => (
              <div
                key={file.key}
                className="flex items-center justify-between p-2 bg-slate-700/50 rounded group"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{file.key}</p>
                  <p className="text-xs text-slate-400">{formatSize(file.size)}</p>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleLoadTable(file)}
                    disabled={isLoading}
                    className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-500 disabled:bg-slate-600"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => handleDeleteFile(file.key)}
                    className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Upload */}
        <label className="block">
          <span className="sr-only">Upload CSV</span>
          <div className="flex items-center justify-center w-full h-12 px-4 bg-yellow-500 text-slate-900 font-semibold rounded-lg cursor-pointer hover:bg-yellow-400 transition-colors">
            {uploading ? 'Uploading...' : '+ Upload CSV'}
          </div>
          <input
            type="file"
            accept=".csv"
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Loaded Tables */}
      <div>
        <h2 className="text-lg font-semibold text-yellow-500 mb-3">
          Loaded Tables
        </h2>
        <div className="space-y-2">
          {tables.length === 0 ? (
            <p className="text-slate-400 text-sm italic">No tables loaded</p>
          ) : (
            tables.map((table) => (
              <div
                key={table}
                className="flex items-center justify-between p-2 bg-slate-700/50 rounded group"
              >
                <button
                  onClick={() => handleSelectTable(table)}
                  className="flex-1 text-left text-sm text-white hover:text-yellow-500 transition-colors"
                >
                  {table}
                </button>
                <button
                  onClick={() => handleRemoveTable(table)}
                  className="px-2 py-1 text-xs bg-slate-600 text-white rounded hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-all"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
