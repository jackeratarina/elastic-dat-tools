"use client";

import React, { useState } from "react";
import type {
  Filter,
  Operator,
  QueryBuilderState,
  SortField,
} from "@/lib/query-builder";
import {
  compileQueryBuilderToDSL,
  getOperatorLabel,
  getMultiValueOperators,
  getNoValueOperators,
  getSingleValueOperators,
  parseValue,
} from "@/lib/query-builder";

interface QueryBuilderProps {
  state: QueryBuilderState;
  onChange: (state: QueryBuilderState) => void;
  onCompile: (dsl: Record<string, unknown>) => void;
}

export function QueryBuilder({ state, onChange, onCompile }: QueryBuilderProps) {
  const [newFilterField, setNewFilterField] = useState("");
  const [newFilterOperator, setNewFilterOperator] = useState<Operator>("is");
  const [newFilterValue, setNewFilterValue] = useState("");
  const [newFilterValues, setNewFilterValues] = useState<string>("");

  const addFilter = () => {
    if (!newFilterField.trim()) return;

    const operator = newFilterOperator;
    let filter: Filter;

    if (getNoValueOperators().includes(operator)) {
      filter = {
        id: Math.random().toString(36).substring(7),
        field: newFilterField,
        operator,
      };
    } else if (getMultiValueOperators().includes(operator)) {
      const values = newFilterValues
        .split(",")
        .map((v) => v.trim())
        .filter((v) => v.length > 0)
        .map(parseValue);

      if (values.length === 0) return;

      filter = {
        id: Math.random().toString(36).substring(7),
        field: newFilterField,
        operator,
        values,
      };
    } else {
      const value = parseValue(newFilterValue);
      filter = {
        id: Math.random().toString(36).substring(7),
        field: newFilterField,
        operator,
        value,
      };
    }

    onChange({
      ...state,
      filters: [...state.filters, filter],
    });

    // Reset inputs
    setNewFilterField("");
    setNewFilterValue("");
    setNewFilterValues("");
  };

  const removeFilter = (id: string) => {
    onChange({
      ...state,
      filters: state.filters.filter((f) => f.id !== id),
    });
  };

  const addSort = () => {
    const field = prompt("Enter field name to sort by:");
    if (!field) return;

    const sort: SortField = {
      field,
      order: "desc",
    };

    onChange({
      ...state,
      sort: [...(state.sort || []), sort],
    });
  };

  const removeSort = (field: string) => {
    onChange({
      ...state,
      sort: state.sort?.filter((s) => s.field !== field),
    });
  };

  const toggleSortOrder = (field: string) => {
    onChange({
      ...state,
      sort: state.sort?.map((s) =>
        s.field === field ? { ...s, order: s.order === "asc" ? "desc" : "asc" } : s
      ),
    });
  };

  const handleCompile = () => {
    const dsl = compileQueryBuilderToDSL(state);
    onCompile(dsl);
  };

  const operatorRequiresValue = !getNoValueOperators().includes(newFilterOperator);
  const operatorRequiresMultiValues = getMultiValueOperators().includes(newFilterOperator);

  return (
    <div className="space-y-6">
      {/* Free-text search */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Search Query
        </label>
        <input
          type="text"
          placeholder="Enter search terms..."
          value={state.query || ""}
          onChange={(e) => onChange({ ...state, query: e.target.value })}
          className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Filters */}
      <div>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Filters</h3>

        {/* Existing filters */}
        {state.filters.length > 0 && (
          <div className="space-y-2 mb-3">
            {state.filters.map((filter) => (
              <div
                key={filter.id}
                className="flex items-center justify-between bg-slate-700/50 rounded-lg px-3 py-2"
              >
                <span className="text-sm text-slate-300">
                  <span className="font-mono text-white">{filter.field}</span>{" "}
                  <span className="text-slate-400">{getOperatorLabel(filter.operator)}</span>{" "}
                  {filter.value !== undefined && (
                    <span className="text-white">{String(filter.value)}</span>
                  )}
                  {filter.values && (
                    <span className="text-white">[{filter.values.join(", ")}]</span>
                  )}
                </span>
                <button
                  onClick={() => removeFilter(filter.id)}
                  className="text-slate-400 hover:text-red-400 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add filter form */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            placeholder="Field name"
            value={newFilterField}
            onChange={(e) => setNewFilterField(e.target.value)}
            className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />

          <select
            value={newFilterOperator}
            onChange={(e) => setNewFilterOperator(e.target.value as Operator)}
            className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="is">is</option>
            <option value="is_not">is not</option>
            <option value="exists">exists</option>
            <option value="not_exists">does not exist</option>
            <option value="gt">{'>'}</option>
            <option value="gte">{'>='}</option>
            <option value="lt">{'<'}</option>
            <option value="lte">{'<='}</option>
            <option value="in">in</option>
            <option value="not_in">not in</option>
          </select>

          {operatorRequiresMultiValues ? (
            <input
              type="text"
              placeholder="value1, value2, ..."
              value={newFilterValues}
              onChange={(e) => setNewFilterValues(e.target.value)}
              className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          ) : operatorRequiresValue ? (
            <input
              type="text"
              placeholder="Value"
              value={newFilterValue}
              onChange={(e) => setNewFilterValue(e.target.value)}
              className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          ) : (
            <div className="px-3 py-2 text-sm text-slate-500">No value needed</div>
          )}

          <button
            onClick={addFilter}
            disabled={!newFilterField.trim()}
            className="px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            Add Filter
          </button>
        </div>
      </div>

      {/* Sort */}
      <div>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Sort</h3>

        {state.sort && state.sort.length > 0 ? (
          <div className="space-y-2 mb-3">
            {state.sort.map((sort) => (
              <div
                key={sort.field}
                className="flex items-center justify-between bg-slate-700/50 rounded-lg px-3 py-2"
              >
                <button
                  onClick={() => toggleSortOrder(sort.field)}
                  className="flex items-center space-x-2 text-sm text-slate-300 hover:text-white transition-colors"
                >
                  <span className="font-mono">{sort.field}</span>
                  <span className="text-slate-400">{sort.order === "asc" ? "↑" : "↓"}</span>
                </button>
                <button
                  onClick={() => removeSort(sort.field)}
                  className="text-slate-400 hover:text-red-400 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-slate-500 mb-3">No sort fields added</div>
        )}

        <button
          onClick={addSort}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors text-sm"
        >
          Add Sort Field
        </button>
      </div>

      {/* Pagination */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Size</label>
          <input
            type="number"
            min="1"
            max="10000"
            value={state.size || 10}
            onChange={(e) => onChange({ ...state, size: parseInt(e.target.value) || 10 })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">From</label>
          <input
            type="number"
            min="0"
            value={state.from || 0}
            onChange={(e) => onChange({ ...state, from: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Compile button */}
      <button
        onClick={handleCompile}
        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
      >
        Compile to DSL
      </button>
    </div>
  );
}
