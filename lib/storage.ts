import type { EsConfig } from "./es/schema";

const STORAGE_KEY = "es-explorer:connection";

/**
 * Read ES config from sessionStorage
 */
export function readEsConfig(): EsConfig | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const config = JSON.parse(stored) as EsConfig;
    return config;
  } catch {
    return null;
  }
}

/**
 * Write ES config to sessionStorage
 */
export function writeEsConfig(config: EsConfig): void {
  if (typeof window === "undefined") return;

  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

/**
 * Clear ES config from sessionStorage
 */
export function clearEsConfig(): void {
  if (typeof window === "undefined") return;

  sessionStorage.removeItem(STORAGE_KEY);
}
