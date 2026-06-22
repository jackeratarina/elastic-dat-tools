"use client";

import React, { useState } from "react";

export interface SearchResult {
  took: number;
  timed_out: boolean;
  hits: {
    total: {
      value: number;
      relation: string;
    };
    hits: Array<{
      _index: string;
      _id: string;
      _score: number;
      _source: Record<string, unknown>;
    }>;
  };
}

interface ResultsTableProps {
  result: SearchResult | null;
  loading: boolean;
  error: string | null;
}

export function ResultsTable({ result, loading, error }: ResultsTableProps) {
  const [view, setView] = useState<"table" | "json">("table");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-slate-400">Running search...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-900/50 border border-red-700 rounded-lg">
        <p className="text-red-200">{error}</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center py-12 text-slate-400">
        Run a search to see results
      </div>
    );
  }

  const hits = result.hits?.hits || [];
  const totalHits = result.hits?.total?.value || 0;

  // Extract all unique _source fields across all hits
  const allFields = new Set<string>();
  hits.forEach((hit) => {
    if (hit._source) {
      Object.keys(hit._source).forEach((key) => allFields.add(key));
    }
  });
  const fieldList = Array.from(allFields);

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 text-sm">
          <span className="text-slate-300">
            {totalHits.toLocaleString()} hits
          </span>
          <span className="text-slate-500">
            {result.took}ms
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setView("table")}
            className={`px-3 py-1 text-sm rounded transition-colors ${
              view === "table"
                ? "bg-blue-600 text-white"
                : "bg-slate-700 text-slate-300 hover:bg-slate-600"
            }`}
          >
            Table
          </button>
          <button
            onClick={() => setView("json")}
            className={`px-3 py-1 text-sm rounded transition-colors ${
              view === "json"
                ? "bg-blue-600 text-white"
                : "bg-slate-700 text-slate-300 hover:bg-slate-600"
            }`}
          >
            JSON
          </button>
        </div>
      </div>

      {/* Table View */}
      {view === "table" && (
        <div className="overflow-x-auto">
          {hits.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              No results found
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="px-4 py-3 text-sm font-medium text-slate-400 w-10"></th>
                  <th className="px-4 py-3 text-sm font-medium text-slate-400">_id</th>
                  <th className="px-4 py-3 text-sm font-medium text-slate-400">_score</th>
                  {fieldList.map((field) => (
                    <th key={field} className="px-4 py-3 text-sm font-medium text-slate-400">
                      {field}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hits.map((hit, idx) => (
                  <React.Fragment key={hit._id}>
                    <tr
                      className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors"
                      style={{ cursor: "pointer" }}
                      onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}
                    >
                      <td className="px-4 py-3">
                        <svg
                          className={`w-4 h-4 text-slate-400 transition-transform ${
                            expandedRow === idx ? "rotate-90" : ""
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </td>
                      <td className="px-4 py-3 text-white font-mono text-sm">{hit._id}</td>
                      <td className="px-4 py-3 text-slate-300 text-sm">{hit._score}</td>
                      {fieldList.map((field) => (
                        <td key={field} className="px-4 py-3 text-slate-300 text-sm max-w-xs truncate">
                          {formatValue(hit._source[field])}
                        </td>
                      ))}
                    </tr>

                    {expandedRow === idx && (
                      <tr className="bg-slate-700/50">
                        <td colSpan={fieldList.length + 3} className="px-4 py-3">
                          <pre className="text-xs text-slate-300 overflow-x-auto">
                            {JSON.stringify(hit._source, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* JSON View */}
      {view === "json" && (
        <div className="bg-slate-800 rounded-lg p-4 overflow-x-auto">
          <pre className="text-sm text-slate-300">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

function formatValue(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "";
  if (typeof value === "object") {
    if (Array.isArray(value)) return `[${value.length}]`;
    return "[object]";
  }
  return String(value);
}
