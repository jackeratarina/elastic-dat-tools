import type { EsAuth, EsConfig, EsResponse } from "./schema";

/**
 * Build Authorization header value from auth config
 */
export function buildAuthHeaders(auth: EsAuth): Record<string, string> {
  switch (auth.type) {
    case "apiKey":
      return { Authorization: `ApiKey ${auth.apiKey}` };
    case "basic":
      const credentials = btoa(`${auth.username}:${auth.password}`);
      return { Authorization: `Basic ${credentials}` };
    case "bearer":
      return { Authorization: `Bearer ${auth.token}` };
    case "none":
      return {};
  }
}

/**
 * Build fetch options for Elasticsearch request
 */
export function buildEsRequest(
  config: EsConfig,
  path: string,
  method: string = "GET",
  body?: unknown
): RequestInit {
  const url = `${config.endpoint}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...buildAuthHeaders(config.auth),
  };

  const options: RequestInit = {
    method,
    headers,
    // @ts-ignore - Node-specific option
    ignoreTLS: !config.verifyTls,
  };

  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  return { ...options, url };
}

/**
 * Make a fetch request to Elasticsearch and normalize the response
 */
export async function fetchEs(
  config: EsConfig,
  path: string,
  method: string = "GET",
  body?: unknown
): Promise<EsResponse> {
  try {
    const request = buildEsRequest(config, path, method, body);

    const response = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      // @ts-ignore - Node-specific option
      ignoreTLS: !config.verifyTls,
    });

    const responseBody = await response.json().catch(() => null);

    if (!response.ok) {
      // Normalize ES error format
      const error = responseBody?.error || {};
      return {
        ok: false,
        status: response.status,
        type: error.type || "unknown",
        reason: error.reason || response.statusText || "Request failed",
      };
    }

    return {
      ok: true,
      data: responseBody,
    };
  } catch (error) {
    // Network or other errors
    return {
      ok: false,
      status: 0,
      type: "network_error",
      reason: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
