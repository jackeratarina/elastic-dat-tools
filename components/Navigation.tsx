"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface NavigationProps {
  currentPath: string;
}

export function Navigation({ currentPath }: NavigationProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleDisconnect = () => {
    sessionStorage.clear();
    router.push("/connect");
  };

  const navItems = [
    { href: "/indices", label: "Indices" },
    { href: "/discover", label: "Discover" },
  ];

  return (
    <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and nav */}
          <div className="flex items-center space-x-4">
            <Link href="/" className="text-white font-semibold text-lg">
              ES Explorer
            </Link>

            {/* Desktop nav */}
            <nav className="hidden sm:flex space-x-4">
              {navItems.map((item) => {
                const isActive = currentPath === item.href || currentPath.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? "text-blue-400 bg-slate-700/50"
                        : "text-slate-300 hover:text-white hover:bg-slate-700/30"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop actions */}
          <div className="hidden sm:flex items-center space-x-4">
            <div className="flex items-center text-sm">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              <span className="text-slate-300">Connected</span>
            </div>
            <button
              onClick={handleDisconnect}
              className="text-sm text-slate-400 hover:text-white transition-colors"
            >
              Disconnect
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="sm:hidden py-4 space-y-2 border-t border-slate-700">
            {navItems.map((item) => {
              const isActive = currentPath === item.href || currentPath.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "text-blue-400 bg-slate-700/50"
                      : "text-slate-300 hover:text-white hover:bg-slate-700/30"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="flex items-center justify-between px-3 py-2">
              <div className="flex items-center text-sm">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                <span className="text-slate-300">Connected</span>
              </div>
              <button
                onClick={handleDisconnect}
                className="text-sm text-slate-400 hover:text-white transition-colors"
              >
                Disconnect
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
