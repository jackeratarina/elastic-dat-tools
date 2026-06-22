"use client";

import React, { useState } from "react";

export interface DocumentItem {
  _index: string;
  _id: string;
  _score: number;
  _source: Record<string, unknown>;
}

interface DocumentListProps {
  documents: DocumentItem[];
  onFieldValueClick: (field: string, value: string | number | boolean, operator: string) => void;
  loading: boolean;
}

interface DocumentNode {
  key: string;
  value: unknown;
  type: "primitive" | "object" | "array";
  level: number;
  path: string;
}

function renderNodeValue(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    // Truncate long strings
    return value.length > 50 ? `${value.substring(0, 50)}...` : value;
  }
  if (Array.isArray(value)) return `[${value.length} items]`;
  if (typeof value === "object") return "{object}";
  return String(value);
}

function getValueType(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
  if (typeof value === "string") {
    // Try to detect if it's a date
    if (!isNaN(Date.parse(value)) && value.match(/^\d{4}-\d{2}-\d{2}/)) return "date";
    return "text";
  }
  if (Array.isArray(value)) return "array";
  return "object";
}

export function DocumentList({ documents, onFieldValueClick, loading }: DocumentListProps) {
  const [expandedDocs, setExpandedDocs] = useState<Set<string>>(new Set());

  const toggleDoc = (id: string) => {
    const newExpanded = new Set(expandedDocs);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedDocs(newExpanded);
  };

  const flattenDocument = (doc: DocumentItem, prefix = ""): DocumentNode[] => {
    const nodes: DocumentNode[] = [];

    const traverse = (obj: unknown, path = "", level = 0) => {
      if (obj === null || obj === undefined) {
        nodes.push({
          key: path,
          value: obj,
          type: "primitive",
          level,
          path,
        });
        return;
      }

      if (Array.isArray(obj)) {
        nodes.push({
          key: path,
          value: obj,
          type: "array",
          level,
          path,
        });
        obj.forEach((item, idx) => {
          traverse(item, `${path}[${idx}]`, level + 1);
        });
        return;
      }

      if (typeof obj === "object") {
        nodes.push({
          key: path,
          value: obj,
          type: "object",
          level,
          path,
        });
        for (const [key, val] of Object.entries(obj)) {
          traverse(val, path ? `${path}.${key}` : key, level + 1);
        }
        return;
      }

      nodes.push({
        key: path,
        value: obj,
        type: "primitive",
        level,
        path,
      });
    };

    traverse(doc._source, prefix, 0);
    return nodes;
  };

  const handleValueClick = (path: string, value: unknown) => {
    if (value === null || value === undefined || typeof value === "object") {
      return; // Don't filter by complex values
    }
    onFieldValueClick(path, value as string | number | boolean, "is");
  };

  const getTypeColor = (type: string): string => {
    const colors: Record<string, string> = {
      text: "text-slate-300",
      keyword: "text-purple-400",
      integer: "text-green-400",
      number: "text-yellow-400",
      date: "text-orange-400",
      boolean: "text-red-400",
      array: "text-blue-400",
      object: "text-slate-500",
      null: "text-slate-600",
      undefined: "text-slate-600",
    };
    return colors[type] || "text-slate-300";
  };

  const getTypeIcon = (type: string): string => {
    const icons: Record<string, string> = {
      array: "▤",
      object: "▤",
      boolean: "⊕",
      date: "📅",
      number: "#",
    };
    return icons[type] || "";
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
        <p>No documents found</p>
        <p className="text-sm mt-2">Run a search to see documents</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => {
        const isExpanded = expandedDocs.has(doc._id);
        const nodes = flattenDocument(doc);

        return (
          <div
            key={doc._id}
            className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden"
          >
            {/* Document Header */}
            <div
              className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-slate-700/50 transition-colors"
              onClick={() => toggleDoc(doc._id)}
            >
              <div className="flex items-center space-x-3">
                <svg
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    isExpanded ? "rotate-90" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                <div className="flex items-center space-x-4 text-sm">
                  <span className="text-slate-400">_id:</span>
                  <span className="font-mono text-blue-400">{doc._id}</span>
                  <span className="text-slate-500">|</span>
                  <span className="text-slate-400">_score:</span>
                  <span className="text-green-400">{doc._score.toFixed(3)}</span>
                  <span className="text-slate-500">|</span>
                  <span className="text-slate-400">_index:</span>
                  <span className="text-slate-300">{doc._index}</span>
                </div>
              </div>
              <div className="text-xs text-slate-500">
                {Object.keys(doc._source).length} fields
              </div>
            </div>

            {/* Document Content (expanded view) */}
            {isExpanded && (
              <div className="border-t border-slate-700">
                <div className="max-h-96 overflow-y-auto">
                  {nodes.map((node, idx) => {
                    if (node.type === "object" || node.type === "array") {
                      // Show container node
                      const containerKey = `${doc._id}-${idx}`;
                      return (
                        <div
                          key={containerKey}
                          className="px-4 py-1 hover:bg-slate-700/30"
                          style={{ paddingLeft: `${12 + node.level * 16}px` }}
                        >
                          <span className="text-slate-500 font-mono text-sm">
                            {node.key}:
                          </span>
                          <span className="ml-2 text-slate-400 text-sm">
                            {node.type === "array"
                              ? `[${(node.value as unknown[]).length} items]`
                              : "{object}"}
                          </span>
                        </div>
                      );
                    }

                    // Show primitive value node
                    const valueType = getValueType(node.value);
                    const isClickable = valueType !== "undefined" && valueType !== "null";

                    return (
                      <div
                        key={`${doc._id}-${idx}`}
                        className={`px-4 py-1 hover:bg-slate-700/30 transition-colors ${
                          isClickable ? "cursor-pointer" : ""
                        }`}
                        style={{ paddingLeft: `${12 + node.level * 16}px` }}
                        onClick={() =>
                          isClickable && handleValueClick(node.key, node.value)
                        }
                        title={isClickable ? `Click to filter by ${node.key} = ${renderNodeValue(node.value)}` : node.key}
                      >
                        <span className="text-slate-500 font-mono text-sm">
                          {node.key}:
                        </span>
                        <span className={`ml-2 text-sm ${getTypeColor(valueType)}`}>
                          {getTypeIcon(valueType)} {renderNodeValue(node.value)}
                        </span>
                        {isClickable && (
                          <span className="ml-2 text-xs text-slate-600">
                            🔍
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
