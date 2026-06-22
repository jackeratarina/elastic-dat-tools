"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DslEditor } from "@/components/DslEditor";
import { ResultsTable, type SearchResult } from "@/components/ResultsTable";
import { QueryBuilder } from "@/components/QueryBuilder";
import { Navigation } from "@/components/Navigation";
import { FieldSidebar } from "@/components/FieldSidebar";
import { DocumentList } from "@/components/DocumentList";
import type { QueryBuilderState } from "@/lib/query-builder";
import { readEsConfig } from "@/lib/storage";

const DEFAULT_DSL = {
  query: {
    match_all: {},
  },
  size: 10,
};

const DEFAULT_QUERY_BUILDER_STATE: QueryBuilderState = {
  query: "",
  filters: [],
  sort: [{ field: "@timestamp", order: "desc" }],
  size: 10,
  from: 0,
};

type EditorMode = "builder" | "dsl";
type ResultView = "table" | "documents";

export default function DiscoverPage() {
  const router = useRouter();
  const [indexName, setIndexName] = useState("");
  const [dsl, setDsl] = useState(JSON.stringify(DEFAULT_DSL, null, 2));
  const [queryBuilderState, setQueryBuilderState] = useState(DEFAULT_QUERY_BUILDER_STATE);
  const [editorMode, setEditorMode] = useState<EditorMode>("builder");
  const [resultView, setResultView] = useState<ResultView>("documents");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<ReturnType<typeof readEsConfig>>(null);
  const [showSidebar, setShowSidebar] = useState(true);

  useEffect(() => {
    const storedConfig = readEsConfig();
    if (!storedConfig) {
      router.push("/connect");
      return;
    }

    setConfig(storedConfig);
    setIndexName(storedConfig.defaultIndex || "");
  }, [router]);

  const handleRunSearch = async (searchDsl?: string) => {
    const dslToUse = searchDsl || dsl;

    if (!config || !indexName) {
      setError("Please enter an index name");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      let parsedDsl: Record<string, unknown>;
      try {
        parsedDsl = JSON.parse(dslToUse);
      } catch (e) {
        setError("Invalid JSON in DSL");
        setLoading(false);
        return;
      }

      const response = await fetch("/api/es/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          index: indexName,
          body: parsedDsl,
        }),
      });

      const searchResult = await response.json();

      if (searchResult.ok) {
        setResult(searchResult.data);
      } else {
        setError(searchResult.reason || "Search failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const handleCompileFromBuilder = (compiledDsl: Record<string, unknown>) => {
    const dslString = JSON.stringify(compiledDsl, null, 2);
    setDsl(dslString);
    setEditorMode("dsl");
    handleRunSearch(dslString);
  };

  const handleFieldClick = (field: string, operator: string, value?: string) => {
    // Add filter from field sidebar
    const newFilter = {
      id: Math.random().toString(36).substring(7),
      field,
      operator: operator as any,
      ...(value !== undefined && { value }),
    };

    setQueryBuilderState({
      ...queryBuilderState,
      filters: [...queryBuilderState.filters, newFilter],
    });

    // Compile and run
    const { compileQueryBuilderToDSL } = require("@/lib/query-builder");
    const updatedState = {
      ...queryBuilderState,
      filters: [...queryBuilderState.filters, newFilter],
    };
    const compiledDsl = compileQueryBuilderToDSL(updatedState);
    handleCompileFromBuilder(compiledDsl);
  };

  const handleFieldValueClick = (field: string, value: string | number | boolean, operator: string) => {
    handleFieldClick(field, operator, String(value));
  };

  const handleRemoveFilter = (filterId: string) => {
    const updatedState = {
      ...queryBuilderState,
      filters: queryBuilderState.filters.filter((f) => f.id !== filterId),
    };
    setQueryBuilderState(updatedState);

    // Re-compile and run
    const { compileQueryBuilderToDSL } = require("@/lib/query-builder");
    const compiledDsl = compileQueryBuilderToDSL(updatedState);
    handleCompileFromBuilder(compiledDsl);
  };

  const formatDsl = () => {
    try {
      const parsed = JSON.parse(dsl);
      setDsl(JSON.stringify(parsed, null, 2));
    } catch {
      // Invalid JSON, can't format
    }
  };

  const resetToDefault = () => {
    setDsl(JSON.stringify(DEFAULT_DSL, null, 2));
  };

  const hits = result?.hits?.hits || [];

  return (
    <main className="min-h-screen bg-slate-900">
      <Navigation currentPath="/discover" />

      {/* Content */}
      <div className="flex">
        {/* Main Content */}
        <div className={`flex-1 transition-all ${showSidebar ? "mr-0" : ""}`}>
          <div className="max-w-full px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-white mb-2">Discover</h1>
              <p className="text-slate-400">
                Search your Elasticsearch indices using the query builder or raw DSL
              </p>
            </div>

            {/* Search Controls */}
            <div className="space-y-4">
              {/* Index Input & Actions */}
              <div className="flex items-end space-x-4">
                <div className="flex-1">
                  <label htmlFor="index" className="block text-sm font-medium text-slate-300 mb-1">
                    Index Pattern
                  </label>
                  <input
                    id="index"
                    type="text"
                    placeholder="logs-*"
                    value={indexName}
                    onChange={(e) => setIndexName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                  title="Toggle field sidebar"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <button
                  onClick={() => handleRunSearch()}
                  disabled={loading || !indexName}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Running..." : "Run Search"}
                </button>
              </div>

              {/* Active Filters */}
              {queryBuilderState.filters.length > 0 && (
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-300">Active Filters</span>
                    <button
                      onClick={() => {
                        setQueryBuilderState({ ...queryBuilderState, filters: [] });
                        handleRunSearch();
                      }}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {queryBuilderState.filters.map((filter) => (
                      <span
                        key={filter.id}
                        className="inline-flex items-center px-2 py-1 bg-blue-900/30 text-blue-300 rounded text-sm"
                      >
                        <span className="font-mono">{filter.field}</span>
                        <span className="mx-1 text-slate-400">
                          {filter.operator === "is" ? "=" : filter.operator}
                        </span>
                        <span>{filter.value}</span>
                        <button
                          onClick={() => handleRemoveFilter(filter.id)}
                          className="ml-1 text-slate-400 hover:text-white"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Editor Mode Tabs */}
              <div className="flex items-center space-x-2 border-b border-slate-700">
                <button
                  onClick={() => setEditorMode("builder")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    editorMode === "builder"
                      ? "text-blue-400 border-b-2 border-blue-400"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Query Builder
                </button>
                <button
                  onClick={() => setEditorMode("dsl")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    editorMode === "dsl"
                      ? "text-blue-400 border-b-2 border-blue-400"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Raw DSL
                </button>
              </div>

              {/* Editor Content */}
              {editorMode === "builder" ? (
                <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  <QueryBuilder
                    state={queryBuilderState}
                    onChange={setQueryBuilderState}
                    onCompile={handleCompileFromBuilder}
                  />
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-slate-300">
                      Query DSL
                    </label>
                    <div className="flex space-x-2">
                      <button
                        onClick={formatDsl}
                        className="text-sm text-slate-400 hover:text-white transition-colors"
                      >
                        Format
                      </button>
                      <button
                        onClick={resetToDefault}
                        className="text-sm text-slate-400 hover:text-white transition-colors"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <DslEditor value={dsl} onChange={setDsl} />
                </div>
              )}

              {/* Results View Toggle */}
              {result && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-slate-400">
                      {result.hits.total.value.toLocaleString()} hits ({result.took}ms)
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setResultView("documents")}
                      className={`px-3 py-1 text-sm rounded transition-colors ${
                        resultView === "documents"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                      }`}
                    >
                      Documents
                    </button>
                    <button
                      onClick={() => setResultView("table")}
                      className={`px-3 py-1 text-sm rounded transition-colors ${
                        resultView === "table"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                      }`}
                    >
                      Table
                    </button>
                  </div>
                </div>
              )}

              {/* Results */}
              {resultView === "documents" ? (
                <DocumentList
                  documents={hits}
                  onFieldValueClick={handleFieldValueClick}
                  loading={loading}
                />
              ) : (
                <ResultsTable result={result} loading={loading} error={error} />
              )}
            </div>
          </div>
        </div>

        {/* Field Sidebar */}
        {showSidebar && (
          <FieldSidebar
            indexName={indexName}
            onFieldClick={handleFieldClick}
            activeFilters={queryBuilderState.filters}
          />
        )}
      </div>
    </main>
  );
}
