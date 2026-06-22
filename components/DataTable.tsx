"use client";

import React, { useState, useMemo } from "react";

export interface DocumentRow {
  _id: string;
  _index: string;
  _score: number;
  _source: Record<string, unknown>;
}

interface ColumnConfig {
  key: string;
  label: string;
  width?: string;
}

interface DataTableProps {
  documents: DocumentRow[];
  loading?: boolean;
  onFieldValueClick?: (field: string, value: string | number | boolean) => void;
  onSort?: (field: string, order: "asc" | "desc") => void;
  sortField?: string;
  sortOrder?: "asc" | "desc";
}

export function DataTable({
  documents,
  loading,
  onFieldValueClick,
  onSort,
  sortField,
  sortOrder,
}: DataTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  // Extract all unique fields from documents for columns
  const allFields = useMemo(() => {
    const fields = new Set<string>();
    documents.forEach((doc) => {
      Object.keys(doc._source).forEach((key) => fields.add(key));
    });
    return Array.from(fields).sort();
  }, [documents]);

  // Build columns - always show _id, _score, _index, then all source fields
  const columns: ColumnConfig[] = [
    { key: "_id", label: "_id", width: "120px" },
    { key: "_score", label: "_score", width: "80px" },
    ...allFields.map((field) => ({ key: field, label: field })),
  ];

  // Sort documents if sort is specified
  const sortedDocuments = useMemo(() => {
    if (!sortField) return documents;

    return [...documents].sort((a, b) => {
      let aVal: unknown, bVal: unknown;

      if (sortField === "_id") {
        aVal = a._id;
        bVal = b._id;
      } else if (sortField === "_score") {
        aVal = a._score;
        bVal = b._score;
      } else {
        aVal = a._source[sortField];
        bVal = b._source[sortField];
      }

      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal);
      const bStr = String(bVal);
      const comparison = aStr.localeCompare(bStr);
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [documents, sortField, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(sortedDocuments.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedDocuments = sortedDocuments.slice(startIndex, endIndex);

  const renderCellValue = (value: unknown, field: string): React.ReactNode => {
    if (value === null) return <span className="text-slate-600 italic">null</span>;
    if (value === undefined) return <span className="text-slate-600">—</span>;

    const strValue = String(value);

    // Truncate long strings
    if (strValue.length > 50) {
      return (
        <span className="text-slate-300" title={strValue}>
          {strValue.substring(0, 50)}...
        </span>
      );
    }

    // Color coding by type
    if (typeof value === "number") {
      return <span className="text-yellow-400">{strValue}</span>;
    }
    if (typeof value === "boolean") {
      return <span className={value ? "text-green-400" : "text-red-400"}>{strValue}</span>;
    }
    if (typeof value === "string") {
      // Try to detect if it's a date
      if (!isNaN(Date.parse(value)) && value.match(/^\d{4}-\d{2}-\d{2}/)) {
        return <span className="text-orange-400">{strValue}</span>;
      }
      return <span className="text-slate-300">{strValue}</span>;
    }
    if (Array.isArray(value)) {
      return <span className="text-blue-400">[{value.length}]</span>;
    }
    if (typeof value === "object") {
      return <span className="text-slate-500 italic">{Object.keys(value).length} fields</span>;
    }

    return <span className="text-slate-300">{strValue}</span>;
  };

  const handleCellClick = (field: string, value: unknown) => {
    if (
      !onFieldValueClick ||
      value === null ||
      value === undefined ||
      typeof value === "object"
    ) {
      return;
    }
    onFieldValueClick(field, value as string | number | boolean);
  };

  const handleSort = (field: string) => {
    if (!onSort) return;

    const newOrder = sortField === field && sortOrder === "asc" ? "desc" : "asc";
    onSort(field, newOrder);
  };

  const getSortIcon = (field: string) => {
    if (sortField !== field) return null;
    return sortOrder === "asc" ? " ↑" : " ↓";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <p>No documents to display</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="overflow-x-auto border border-slate-700 rounded-lg">
        <table className="w-full text-left">
          <thead className="bg-slate-800">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-700 whitespace-nowrap cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => handleSort(col.key)}
                  style={{ width: col.width }}
                  title="Click to sort"
                >
                  {col.label}
                  {getSortIcon(col.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-slate-900/50">
            {paginatedDocuments.map((doc, rowIdx) => (
              <tr
                key={doc._id}
                className={`border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors ${
                  rowIdx % 2 === 0 ? "" : "bg-slate-800/20"
                }`}
              >
                <td className="px-3 py-2 text-xs font-mono text-blue-400">{doc._id}</td>
                <td className="px-3 py-2 text-xs text-green-400">{doc._score?.toFixed(3) ?? "—"}</td>
                {allFields.map((field) => {
                  const value = doc._source[field];
                  return (
                    <td
                      key={field}
                      className="px-3 py-2 text-xs border-l border-slate-700/30 cursor-pointer hover:bg-slate-600/20"
                      onClick={() => handleCellClick(field, value)}
                      title="Click to filter by this value"
                    >
                      {renderCellValue(value, field)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-400">
          Showing {startIndex + 1}-{Math.min(endIndex, sortedDocuments.length)} of {sortedDocuments.length} documents
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm bg-slate-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
          >
            First
          </button>
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm bg-slate-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
          >
            Previous
          </button>

          <div className="flex items-center space-x-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 text-sm rounded ${
                    currentPage === pageNum
                      ? "bg-blue-600 text-white"
                      : "bg-slate-700 text-white hover:bg-slate-600"
                  } transition-colors`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 text-sm bg-slate-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
          >
            Next
          </button>
          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
            className="px-3 py-1 text-sm bg-slate-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
          >
            Last
          </button>
        </div>
      </div>
    </div>
  );
}
