"use client";

import React, { useState, useEffect } from "react";
import { readEsConfig } from "@/lib/storage";

export interface FieldInfo {
  name: string;
  type: string;
  searchable: boolean;
  aggregatable: boolean;
}

interface FieldSidebarProps {
  indexName: string;
  onFieldClick: (field: string, operator: string, value?: string) => void;
  activeFilters: Array<{ field: string; operator: string; value?: string }>;
}

export function FieldSidebar({ indexName, onFieldClick, activeFilters }: FieldSidebarProps) {
  const [fields, setFields] = useState<FieldInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (indexName) {
      fetchFields();
    }
  }, [indexName]);

  const fetchFields = async () => {
    const config = readEsConfig();
    if (!config || !indexName) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/es/field-caps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config, index: indexName }),
      });

      const result = await response.json();

      if (result.ok) {
        const fieldCaps = result.data;
        const fieldList: FieldInfo[] = [];

        // Extract fields from field_caps response
        if (fieldCaps.fields) {
          for (const [fieldName, fieldData] of Object.entries(fieldCaps.fields)) {
            const firstEntry = Array.isArray(fieldData) ? fieldData[0] : fieldData;
            fieldList.push({
              name: fieldName,
              type: (firstEntry as { type?: string })?.type || "unknown",
              searchable: (firstEntry as { searchable?: boolean })?.searchable || false,
              aggregatable: (firstEntry as { aggregatable?: boolean })?.aggregatable || false,
            });
          }
        }

        setFields(fieldList.sort((a, b) => a.name.localeCompare(b.name)));
      } else {
        setError(result.reason || "Failed to fetch fields");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch fields");
    } finally {
      setLoading(false);
    }
  };

  const filteredFields = fields.filter((f) =>
    f.name.toLowerCase().includes(filter.toLowerCase())
  );

  const isFieldActive = (fieldName: string) =>
    activeFilters.some((f) => f.field === fieldName);

  const getFieldTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      text: "text-blue-400",
      keyword: "text-purple-400",
      long: "text-green-400",
      integer: "text-green-400",
      double: "text-yellow-400",
      float: "text-yellow-400",
      date: "text-orange-400",
      boolean: "text-red-400",
      object: "text-slate-400",
      nested: "text-slate-400",
      ip: "text-cyan-400",
    };
    return colors[type] || "text-slate-300";
  };

  const handleFieldRightClick = (e: React.MouseEvent, fieldName: string) => {
    e.preventDefault();
    // Show context menu with filter options
    const menu = document.createElement("div");
    menu.className = "fixed bg-slate-800 border border-slate-600 rounded-lg shadow-xl py-1 z-50";
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;

    const options = [
      { label: "Filter by value...", action: () => onFieldClick(fieldName, "is", "") },
      { label: "Exists", action: () => onFieldClick(fieldName, "exists") },
      { label: "Does not exist", action: () => onFieldClick(fieldName, "not_exists") },
    ];

    options.forEach((opt) => {
      const item = document.createElement("button");
      item.className = "block w-full text-left px-4 py-2 text-sm text-white hover:bg-slate-700";
      item.textContent = opt.label;
      item.onclick = () => {
        opt.action();
        document.body.removeChild(menu);
      };
      menu.appendChild(item);
    });

    document.body.appendChild(menu);

    const closeMenu = (e: MouseEvent) => {
      if (!menu.contains(e.target as Node)) {
        document.body.removeChild(menu);
        document.removeEventListener("click", closeMenu);
      }
    };
    setTimeout(() => document.addEventListener("click", closeMenu), 0);
  };

  return (
    <div className="w-64 bg-slate-800 border-l border-slate-700 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <h3 className="text-sm font-semibold text-white mb-2">Fields</h3>
        <input
          type="text"
          placeholder="Filter fields..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full px-2 py-1 text-sm bg-slate-700 border border-slate-600 rounded text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 text-xs text-red-400">{error}</div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* Field List */}
      <div className="flex-1 overflow-y-auto">
        {filteredFields.length === 0 && !loading && (
          <div className="p-4 text-xs text-slate-500">
            {filter ? "No fields match your filter" : "Run a search to see available fields"}
          </div>
        )}

        {filteredFields.map((field) => (
          <div
            key={field.name}
            onContextMenu={(e) => handleFieldRightClick(e, field.name)}
            onClick={() => onFieldClick(field.name, "exists")}
            className={`flex items-center justify-between px-4 py-2 text-sm cursor-pointer transition-colors ${
              isFieldActive(field.name)
                ? "bg-blue-900/30 text-blue-300"
                : "text-slate-300 hover:bg-slate-700/50"
            }`}
            title={`Type: ${field.type}\nSearchable: ${field.searchable}\nAggregatable: ${field.aggregatable}`}
          >
            <span className="truncate font-mono">{field.name}</span>
            <span className={`ml-2 text-xs ${getFieldTypeColor(field.type)}`}>
              {field.type}
            </span>
          </div>
        ))}
      </div>

      {/* Footer hint */}
      <div className="p-2 border-t border-slate-700">
        <p className="text-xs text-slate-500 text-center">
          Right-click for more options
        </p>
      </div>
    </div>
  );
}
