"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { DocumentList } from "@/components/DocumentList";
import { DataTable } from "@/components/DataTable";
import { readEsConfig } from "@/lib/storage";

const DEFAULT_SIZE = 100; // Fetch more for client-side pagination
const PAGE_SIZE = 25; // Show per page

type ViewMode = "documents" | "table";

export default function IndexDetailPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const indexName = decodeURIComponent(params.index as string);

  // Initialize state from URL params
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [fieldFilter, setFieldFilter] = useState(() => searchParams.get("field") || "");
  const [config, setConfig] = useState<ReturnType<typeof readEsConfig>>(null);
  const [totalHits, setTotalHits] = useState(0);
  const [took, setTook] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    (searchParams.get("view") as ViewMode) || "table"
  );
  const [sortField, setSortField] = useState(() => searchParams.get("sort") || "");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(() =>
    (searchParams.get("order") as "asc" | "desc") || "asc"
  );

  // Update URL when filters change
  const updateUrl = (params: Record<string, string | null | undefined>) => {
    const newParams = new URLSearchParams(searchParams.toString());

    Object.entries(params).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") {
        newParams.delete(key);
      } else {
        newParams.set(key, value);
      }
    });

    const queryString = newParams.toString();
    const newPath = queryString ? `/indices/${encodeURIComponent(indexName)}?${queryString}` : `/indices/${encodeURIComponent(indexName)}`;
    router.replace(newPath);
  };

  useEffect(() => {
    const storedConfig = readEsConfig();
    if (!storedConfig) {
      router.push("/connect");
      return;
    }

    setConfig(storedConfig);
  }, [router]);

  useEffect(() => {
    if (config && indexName) {
      fetchDocuments();
    }
  }, [config, indexName]);

  const fetchDocuments = async (searchQuery?: string, fieldSearch?: string) => {
    if (!config || !indexName) return;

    setLoading(true);
    setError(null);

    try {
      let dsl = {
        query: {
          match_all: {},
        },
        size: DEFAULT_SIZE,
        sort: [{ _doc: { order: "asc" } }],
      };

      // Use current state values if not provided
      const currentQuery = searchQuery !== undefined ? searchQuery : query;
      const currentFieldFilter = fieldSearch !== undefined ? fieldSearch : fieldFilter;

      // Add query filter if provided
      if (currentQuery && currentQuery.trim()) {
        dsl = {
          ...dsl,
          query: {
            query_string: {
              query: currentQuery,
              lenient: true,
            },
          },
        };
      }

      // Add field filter if provided
      if (currentFieldFilter && currentFieldFilter.trim()) {
        const fieldQuery = {
          wildcard: {
            [currentFieldFilter]: {
              value: "*",
            },
          },
        };

        if (currentQuery && currentQuery.trim()) {
          dsl = {
            ...dsl,
            query: {
              bool: {
                must: [dsl.query, fieldQuery],
              },
            },
          };
        } else {
          dsl = {
            ...dsl,
            query: fieldQuery,
          };
        }
      }

      const response = await fetch("/api/es/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          index: indexName,
          body: dsl,
        }),
      });

      const result = await response.json();

      if (result.ok) {
        setDocuments(result.data.hits.hits);
        setTotalHits(result.data.hits.total.value);
        setTook(result.data.took);
      } else {
        setError(result.reason || "Failed to fetch documents");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch documents");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ q: query, field: fieldFilter });
    fetchDocuments(query, fieldFilter);
  };

  const handleFieldValueClick = (field: string, value: string | number | boolean) => {
    const filterValue = `${field}:"${value}"`;
    setQuery(filterValue);
    updateUrl({ q: filterValue, field: fieldFilter || null });
    fetchDocuments(filterValue, fieldFilter);
  };

  const handleFieldFilterChange = (value: string) => {
    setFieldFilter(value);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
  };

  const handleClear = () => {
    setQuery("");
    setFieldFilter("");
    updateUrl({ q: null, field: null });
    fetchDocuments("", "");
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    updateUrl({ view: mode });
  };

  const handleSort = (field: string, order: "asc" | "desc") => {
    setSortField(field);
    setSortOrder(order);
    updateUrl({ sort: field, order });
  };

  return (
    <main className="min-h-screen bg-slate-900">
      <Navigation currentPath="/indices" />

      <div className="max-w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center space-x-2 text-sm mb-6">
          <Link href="/indices" className="text-slate-400 hover:text-white transition-colors">
            Indices
          </Link>
          <span className="text-slate-600">/</span>
          <span className="text-white font-mono">{indexName}</span>
        </div>

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">{indexName}</h1>
            <p className="text-slate-400">
              {loading ? "Loading..." : `${totalHits.toLocaleString()} documents (${took}ms)`}
            </p>
          </div>

          {/* View Toggle */}
          <div className="flex items-center space-x-2 bg-slate-800 rounded-lg p-1 border border-slate-700">
            <button
              onClick={() => handleViewModeChange("table")}
              className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
                viewMode === "table"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Table
            </button>
            <button
              onClick={() => handleViewModeChange("documents")}
              className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
                viewMode === "documents"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Documents
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700 mb-6">
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Full-text search */}
            <div>
              <label htmlFor="query" className="block text-sm font-medium text-slate-300 mb-1">
                Search Query
              </label>
              <input
                id="query"
                type="text"
                placeholder="field:value OR full text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Field filter */}
            <div>
              <label htmlFor="fieldFilter" className="block text-sm font-medium text-slate-300 mb-1">
                Field Filter
              </label>
              <input
                id="fieldFilter"
                type="text"
                placeholder="user.* or message"
                value={fieldFilter}
                onChange={(e) => handleFieldFilterChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Size */}
            <div>
              <label htmlFor="size" className="block text-sm font-medium text-slate-300 mb-1">
                Page Size
              </label>
              <select
                id="size"
                value={DEFAULT_SIZE}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
                <option value="500">500</option>
              </select>
            </div>

            {/* Actions */}
            <div className="flex items-end space-x-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {loading ? "Searching..." : "Search"}
              </button>
              {(query || fieldFilter) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm"
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-700 rounded-lg">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {/* Documents */}
        {viewMode === "table" ? (
          <DataTable
            documents={documents}
            loading={loading}
            onFieldValueClick={handleFieldValueClick}
            onSort={handleSort}
            sortField={sortField}
            sortOrder={sortOrder}
          />
        ) : (
          <DocumentList
            documents={documents}
            onFieldValueClick={(field, value, _op) => handleFieldValueClick(field, value)}
            loading={loading}
          />
        )}

        {/* Total count hint */}
        {documents.length > 0 && totalHits > DEFAULT_SIZE && (
          <div className="mt-4 text-center text-sm text-slate-400">
            Showing first {documents.length} of {totalHits.toLocaleString()} documents
            <span className="ml-2 text-slate-500">
              (Use search query to paginate through results)
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
