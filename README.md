# Elasticsearch Explorer

A lightweight web application to connect to Elasticsearch clusters, discover indices, and run searches. Built with Next.js, TypeScript, and Tailwind CSS.

## Features

- 🔐 **Secure Connection** - Connect with API Key, Basic Auth, or Bearer Token
- 🔍 **Index Discovery** - Browse all indices with health status and document counts
- 📄 **Document Viewing** - View documents in table or folder-style expandable list
- 🔎 **Advanced Filtering** - Filter by field names and search queries
- 📊 **Data Table View** - Sortable columns with pagination
- 🔧 **Query Builder** - Visual builder for Elasticsearch queries
- 💻 **Raw DSL Editor** - Monaco-powered editor for raw Elasticsearch DSL
- 🔗 **URL State** - Share filtered views via URL parameters
- 🌐 **No CORS Issues** - All ES traffic proxied through Next.js server

## Screenshots

### Index Discovery
Browse all indices with health indicators and quick access to documents.

### Document Table
Paginated data table with sortable columns and color-coded values.

### Query Builder
Visual interface for building Elasticsearch queries with filters and sorting.

## Installation

```bash
npm install
```

## Usage

1. Start the development server:
```bash
npm run dev
```

2. Open [http://localhost:3000](http://localhost:3000) in your browser

3. Click "Get Started" and enter your Elasticsearch connection details

## Deployment

```bash
npm run build
npm start
```

## Architecture

- **Frontend**: Next.js 15 with App Router, React, Tailwind CSS
- **State Management**: React Context + TanStack Query
- **Code Editor**: Monaco Editor for DSL editing
- **ES Access**: Server-side proxy via Next.js Route Handlers
- **Validation**: Zod schemas for type safety

## Security Notes

- Credentials are stored in `sessionStorage` (cleared on tab close)
- All Elasticsearch requests are proxied through the server
- The browser never communicates directly with Elasticsearch
- TLS verification is enabled by default

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State**: React Context + TanStack Query
- **Editor**: Monaco Editor
- **Validation**: Zod

## License

MIT

## Author

Built with ❤️ using Claude Code
