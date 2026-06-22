"use client";

import React, { createContext, useContext } from "react";
import type { EsConfig } from "@/lib/es/schema";
import { readEsConfig } from "@/lib/storage";

interface ConnectionContextValue {
  config: EsConfig | null;
  isConnected: boolean;
}

const ConnectionContext = createContext<ConnectionContextValue>({
  config: null,
  isConnected: false,
});

export function useConnection() {
  return useContext(ConnectionContext);
}

interface ConnectionProviderProps {
  children: React.ReactNode;
}

export function ConnectionProvider({ children }: ConnectionProviderProps) {
  const [config, setConfig] = React.useState<EsConfig | null>(() => readEsConfig());

  const value: ConnectionContextValue = {
    config,
    isConnected: config !== null,
  };

  return (
    <ConnectionContext.Provider value={value}>
      {children}
    </ConnectionContext.Provider>
  );
}
