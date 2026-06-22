"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { EsConfig } from "@/lib/es/schema";
import { writeEsConfig } from "@/lib/storage";

type AuthType = "apiKey" | "basic" | "bearer" | "none";

interface PingResponse {
  ok: true;
  data: {
    clusterName: string;
    version: string;
    health: string;
    numberOfNodes: number;
  };
}

interface ErrorResponse {
  ok: false;
  reason: string;
  type?: string;
  status: number;
}

type PingResult = PingResponse | ErrorResponse;

export default function ConnectPage() {
  const router = useRouter();
  const [authType, setAuthType] = useState<AuthType>("none");
  const [endpoint, setEndpoint] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [bearerToken, setBearerToken] = useState("");
  const [defaultIndex, setDefaultIndex] = useState("");
  const [verifyTls, setVerifyTls] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<PingResponse["data"] | null>(null);

  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    // Build config based on auth type
    const config: EsConfig = {
      endpoint,
      auth: {
        type: authType,
        ...(authType === "apiKey" && { apiKey }),
        ...(authType === "basic" && { username, password }),
        ...(authType === "bearer" && { token: bearerToken }),
      } as EsConfig["auth"],
      verifyTls,
      defaultIndex: defaultIndex || undefined,
    };

    try {
      const response = await fetch("/api/es/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });

      const result: PingResult = await response.json();

      if (result.ok) {
        setSuccess(result.data);
      } else {
        setError(`${result.type || "Error"}: ${result.reason}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect");
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();

    const config: EsConfig = {
      endpoint,
      auth: {
        type: authType,
        ...(authType === "apiKey" && { apiKey }),
        ...(authType === "basic" && { username, password }),
        ...(authType === "bearer" && { token: bearerToken }),
      } as EsConfig["auth"],
      verifyTls,
      defaultIndex: defaultIndex || undefined,
    };

    writeEsConfig(config);
    router.push("/indices");
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center text-slate-400 hover:text-white mb-6 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </Link>

        <div className="bg-slate-800 rounded-xl shadow-xl p-6 border border-slate-700">
          <h1 className="text-2xl font-bold text-white mb-6">Connect to Elasticsearch</h1>

          <form onSubmit={handleConnect} className="space-y-4">
            {/* Endpoint */}
            <div>
              <label htmlFor="endpoint" className="block text-sm font-medium text-slate-300 mb-1">
                Endpoint URL
              </label>
              <input
                id="endpoint"
                type="url"
                placeholder="https://your-es-host:9200"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Auth Type */}
            <div>
              <label htmlFor="authType" className="block text-sm font-medium text-slate-300 mb-1">
                Authentication
              </label>
              <select
                id="authType"
                value={authType}
                onChange={(e) => setAuthType(e.target.value as AuthType)}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="none">None (No Auth)</option>
                <option value="apiKey">API Key</option>
                <option value="basic">Basic Auth</option>
                <option value="bearer">Bearer Token</option>
              </select>
            </div>

            {/* API Key */}
            {authType === "apiKey" && (
              <div>
                <label htmlFor="apiKey" className="block text-sm font-medium text-slate-300 mb-1">
                  API Key
                </label>
                <input
                  id="apiKey"
                  type="password"
                  placeholder="base64:id:api_key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {/* Basic Auth */}
            {authType === "basic" && (
              <>
                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-slate-300 mb-1">
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    placeholder="elastic"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-1">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </>
            )}

            {/* Bearer Token */}
            {authType === "bearer" && (
              <div>
                <label htmlFor="bearerToken" className="block text-sm font-medium text-slate-300 mb-1">
                  Bearer Token
                </label>
                <input
                  id="bearerToken"
                  type="password"
                  placeholder="your_bearer_token"
                  value={bearerToken}
                  onChange={(e) => setBearerToken(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {/* Default Index */}
            <div>
              <label htmlFor="defaultIndex" className="block text-sm font-medium text-slate-300 mb-1">
                Default Index (optional)
              </label>
              <input
                id="defaultIndex"
                type="text"
                placeholder="logs-*"
                value={defaultIndex}
                onChange={(e) => setDefaultIndex(e.target.value)}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* TLS Verify Toggle */}
            <div className="flex items-center">
              <input
                id="verifyTls"
                type="checkbox"
                checked={verifyTls}
                onChange={(e) => setVerifyTls(e.target.checked)}
                className="w-4 h-4 text-blue-600 bg-slate-700 border-slate-600 rounded focus:ring-blue-500"
              />
              <label htmlFor="verifyTls" className="ml-2 text-sm text-slate-300">
                Verify TLS certificate
              </label>
            </div>

            {/* Test Connection Button */}
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={loading || !endpoint}
              className="w-full py-2 px-4 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Testing..." : "Test Connection"}
            </button>

            {/* Error / Success Messages */}
            {error && (
              <div className="p-3 bg-red-900/50 border border-red-700 rounded-lg">
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}

            {success && (
              <div className="p-3 bg-green-900/50 border border-green-700 rounded-lg">
                <p className="text-sm font-medium text-green-200">Connected successfully!</p>
                <p className="text-xs text-green-300 mt-1">
                  Cluster: {success.clusterName} | Version: {success.version} | Health: {success.health}
                </p>
              </div>
            )}

            {/* Connect Button */}
            <button
              type="submit"
              disabled={!endpoint}
              className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Connect & Continue
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
