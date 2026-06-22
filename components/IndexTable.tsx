"use client";

import React, { useState } from "react";
import Link from "next/link";

export interface IndexInfo {
  index: string;
  health: string;
  status: string;
  "docs.count": string;
  "store.size": string;
  pri: string;
  rep: string;
}

interface IndexTableProps {
  indices: IndexInfo[];
  loading?: boolean;
  error?: string | null;
}

const healthColors = {
  green: "text-green-400",
  yellow: "text-yellow-400",
  red: "text-red-400",
};

const statusColors = {
  open: "bg-green-900/30 text-green-300 border-green-700",
  close: "bg-slate-700 text-slate-300 border-slate-600",
};

export function IndexTable({ indices, loading, error }: IndexTableProps) {
  const [hideSystemIndices, setHideSystemIndices] = useState(true);
  const [filter, setFilter] = useState("");

  const filteredIndices = indices.filter((idx) => {
    if (hideSystemIndices && idx.index.startsWith(".")) {
      return false;
    }
    if (filter && !idx.index.toLowerCase().includes(filter.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Filter indices..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <label className="flex items-center text-sm text-slate-300">
          <input
            type="checkbox"
            checked={hideSystemIndices}
            onChange={(e) => setHideSystemIndices(e.target.checked)}
            className="w-4 h-4 mr-2 text-blue-600 bg-slate-700 border-slate-600 rounded focus:ring-blue-500"
          />
          Hide system indices
        </label>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-900/50 border border-red-700 rounded-lg">
          <p className="text-red-200">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* Table */}
      {!loading && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Index</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Health</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Status</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Docs</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Size</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Pri/Rep</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredIndices.map((idx) => (
                <tr
                  key={idx.index}
                  className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors"
                >
                  <td className="px-4 py-3 text-white font-mono text-sm">{idx.index}</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${healthColors[idx.health as keyof typeof healthColors] || "text-slate-400"}`}>
                      {idx.health}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded border ${statusColors[idx.status as keyof typeof statusColors] || statusColors.close}`}>
                      {idx.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{idx["docs.count"]}</td>
                  <td className="px-4 py-3 text-slate-300">{idx["store.size"]}</td>
                  <td className="px-4 py-3 text-slate-300">{idx.pri}/{idx.rep}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/indices/${encodeURIComponent(idx.index)}`}
                      className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                    >
                      View Documents
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredIndices.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              {indices.length === 0 ? "No indices found" : "No indices match your filter"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
