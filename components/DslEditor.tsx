"use client";

import React from "react";
import Editor from "@monaco-editor/react";

interface DslEditorProps {
  value: string;
  onChange: (value: string) => void;
  height?: string;
}

export function DslEditor({ value, onChange, height = "400px" }: DslEditorProps) {
  return (
    <div className="border border-slate-600 rounded-lg overflow-hidden">
      <Editor
        height={height}
        defaultLanguage="json"
        value={value}
        onChange={(newValue) => onChange(newValue || "{}")}
        theme="vs-dark"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: "on",
        }}
      />
    </div>
  );
}
