"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IndexTable, type IndexInfo } from "@/components/IndexTable";
import { Navigation } from "@/components/Navigation";
import { readEsConfig } from "@/lib/storage";

export default function IndicesPage() {
  const router = useRouter();
  const [indices, setIndices] = useState<IndexInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Redirect to connect if not connected
    const config = readEsConfig();
    if (!config) {
      router.push("/connect");
      return;
    }

    fetchIndices(config);
  }, [router]);

  const fetchIndices = async (config: unknown) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/es/indices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });

      const result = await response.json();

      if (result.ok) {
        setIndices(result.data);
      } else {
        setError(result.reason || "Failed to fetch indices");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch indices");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-900">
      <Navigation currentPath="/indices" />

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">Indices</h1>
          <p className="text-slate-400">
            {loading ? "Loading..." : `${indices.length} index${indices.length !== 1 ? "es" : ""} found`}
          </p>
        </div>

        <IndexTable indices={indices} loading={loading} error={error} />
      </div>
    </main>
  );
}
