Es explorer plan · MD
# Elasticsearch Explorer — Build Plan

A lightweight web app to connect to an Elasticsearch cluster, persist the connection config for the browser session, discover indices, and run searches — with **all ES traffic proxied through the server tier** so the browser never talks to ES directly (no CORS).

---

## 1. Goal & Core Constraints

| Requirement | Decision |
|---|---|
| Consume ES connection config | User enters endpoint + auth in a setup screen |
| Persist for the session | Store config in `localStorage` (or `sessionStorage`), read into a connection context |
| Discover indices | `_cat/indices`, `_aliases`, `_mapping`, `_resolve/index` |
| Search tools | Query builder (match / bool / range) + raw DSL editor + results table |
| Avoid CORS | Browser → **own Next.js server** → ES. Browser never calls ES origin |

### Important nuance on "SSR vs CSR"
CORS is avoided because the **fetch to Elasticsearch happens on the server**, not because a page is server-rendered. A CSR page that calls a *same-origin* `/api/es/*` route — which then fetches ES server-side — also avoids CORS. So the real architectural lever is a **server proxy tier**, which Next.js Route Handlers / Server Actions give us. Page-level SSR is then a free bonus (faster first paint, no client-side ES SDK).

---

## 2. Architecture

```mermaid
flowchart LR
    A[Browser UI] -->|config from localStorage<br/>sent per request| B[Next.js Route Handlers<br/>/api/es/*]
    B -->|server-side fetch<br/>+ auth header| C[(Elasticsearch<br/>Cluster)]
    C --> B --> A
    A -.->|reads/writes| D[localStorage<br/>connection config]
```

- **Stateless server**: the server holds no credentials at rest. Each request from the browser carries the config (pulled from `localStorage`); the route handler uses it to build the upstream ES call, then discards it.
- **Single trust boundary**: only the Next.js server speaks to ES. Origins/credentials never leak to a third origin in the browser.
---

## 3. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router)** | Route Handlers = built-in server proxy; SSR pages |
| ES access (server) | `fetch` to ES REST API (or `@elastic/elasticsearch`) | Raw `fetch` keeps it dependency-light and transparent |
| UI | React + Tailwind | Fast to build forms/tables |
| State | React Context for connection; TanStack Query for data fetching | Cache + loading/error states |
| Editor | Monaco / CodeMirror | Raw DSL editing with JSON highlighting |
| Validation | Zod | Validate config + request bodies on the server |

---

## 4. Config & Session Storage

### 4.1 Config schema
```ts
type EsConfig = {
  endpoint: string;            // https://host:9200
  auth:
    | { type: "apiKey"; apiKey: string }
    | { type: "basic"; username: string; password: string }
    | { type: "bearer"; token: string }
    | { type: "none" };
  verifyTls?: boolean;         // server-side TLS verification toggle
  defaultIndex?: string;       // e.g. "logs-*"
};
```

### 4.2 Storage decision
- `localStorage` → survives tab close/reopen (true "session" across reloads).
- `sessionStorage` → cleared on tab close (better for credentials).
- **Recommendation:** default to `sessionStorage` for anything containing secrets; offer `localStorage` only for the non-secret parts (endpoint, defaultIndex). See §8.
### 4.3 Storage key
```
es-explorer:connection   // JSON-serialized EsConfig
```

### 4.4 Client flow
1. On load, `ConnectionProvider` reads the key → hydrates context.
2. If empty/invalid → redirect to `/connect`.
3. Every API call attaches config in the request body (or an `x-es-config` header, base64-encoded JSON).
---

## 5. Server Proxy API (Route Handlers)

All under `/app/api/es/`. Each handler: validate body → build ES request → fetch server-side → normalize response.

| Route | Method | Purpose | Upstream ES |
|---|---|---|---|
| `/api/es/ping` | POST | Test connection / cluster health | `GET /` , `GET /_cluster/health` |
| `/api/es/indices` | POST | List indices for discovery | `GET /_cat/indices?format=json&bytes=b` |
| `/api/es/aliases` | POST | List aliases + data streams | `GET /_aliases`, `GET /_resolve/index/*` |
| `/api/es/mapping` | POST | Field list for an index | `GET /{index}/_mapping` |
| `/api/es/search` | POST | Run a search | `POST /{index}/_search` |
| `/api/es/count` | POST | Doc count for a query | `POST /{index}/_count` |

### 5.1 Shared request shape
```ts
type EsProxyRequest<TBody = unknown> = {
  config: EsConfig;     // pulled from storage by the client
  index?: string;
  body?: TBody;         // ES DSL for search/count
};
```

### 5.2 Auth header construction (server-side only)
| Auth type | Header |
|---|---|
| apiKey | `Authorization: ApiKey <base64 id:key>` |
| basic | `Authorization: Basic <base64 user:pass>` |
| bearer | `Authorization: Bearer <token>` |

### 5.3 Error normalization
Map ES error envelope + HTTP status into a consistent shape so the UI can render meaningfully:
```ts
{ ok: false, status: 401, type: "security_exception", reason: "..." }
```

---

## 6. Features

### 6.1 Connect screen (`/connect`)
- Form: endpoint, auth type, credentials, default index, TLS verify toggle.
- **Test connection** button → `/api/es/ping`; show cluster name, version, health (green/yellow/red).
- On success → persist to storage → route to `/discover`.
### 6.2 Index discovery (`/indices`)
- Table from `/api/es/indices`: name, health, status, docs.count, store.size, pri/rep.
- Columns sortable + free-text filter; toggle to hide system indices (`.`-prefixed).
- Merge alias + data-stream info from `/api/es/aliases` / `_resolve`.
- Click an index → drawer with mapping (field name + type, flattened) from `/api/es/mapping`.
### 6.3 Discover / Search (`/discover`)
Two modes, same results pane:

**Mode A — Query builder**
- Index/alias selector (defaults to `defaultIndex`).
- Free-text box → `multi_match` or `query_string`.
- Filter rows: field + operator (`is`, `is not`, `exists`, `range`, `in`) → compiled to a `bool` query (`must` / `filter` / `must_not`).
- Time range picker → `range` on a chosen date field.
- Sort field + direction; page size; `_source` field selection.
**Mode B — Raw DSL**
- Monaco editor seeded with the builder's compiled DSL (builder → DSL is one-way handoff to keep it sane).
- "Run" sends body verbatim to `/api/es/search`.
**Results pane (shared)**
- Hit count + took (ms).
- Table view (selected `_source` fields) ⇄ JSON view toggle.
- Expand a row → full document JSON.
- Pagination: `from`/`size` for shallow paging; `search_after` for deep paging.
### 6.4 Search tools supported
| Tool | DSL it produces |
|---|---|
| Full-text | `match`, `multi_match`, `query_string` |
| Exact / keyword | `term`, `terms` |
| Range | `range` (numeric + date) |
| Existence | `exists` |
| Boolean compose | `bool` (must/filter/should/must_not) |
| Sort | `sort: [{ field: { order } }]` |
| Field projection | `_source` includes/excludes |
| Deep paging | `search_after` + `pit` (optional v2) |
| Aggregations | terms/date_histogram (optional v2) |

---

## 7. Project Structure

```
app/
  connect/page.tsx              # connection setup (CSR form)
  indices/page.tsx              # index discovery (SSR shell + client table)
  discover/page.tsx             # search UI
  api/es/
    ping/route.ts
    indices/route.ts
    aliases/route.ts
    mapping/route.ts
    search/route.ts
    count/route.ts
lib/
  es/client.ts                  # server-side: build headers + fetch ES
  es/schema.ts                  # zod schemas for config + requests
  es/normalize.ts               # error/response normalization
  storage.ts                    # client: read/write config from storage
  query-builder.ts              # builder state -> ES DSL compiler
components/
  ConnectionProvider.tsx
  IndexTable.tsx
  MappingDrawer.tsx
  QueryBuilder.tsx
  ResultsTable.tsx
  DslEditor.tsx
```

---

## 8. Security Considerations

> Storing credentials client-side is the main risk surface — worth being explicit since this drives several design choices.

- **localStorage/sessionStorage is readable by any JS in the origin** → an XSS bug exposes ES credentials. Mitigations:
  - Prefer `sessionStorage` for secrets; strict CSP; no untrusted third-party scripts.
  - Consider a v2 where the server holds an **encrypted, httpOnly-cookie session** instead of shipping creds from storage on every call.
- **Server-side request forgery (SSRF):** the proxy fetches an arbitrary user-supplied `endpoint`. If this app is multi-user/public, all-list permitted ES hosts or run the proxy in a network segment that can only reach the intended cluster.
- **TLS verification:** the `verifyTls` toggle must default **on**. Disabling it (self-signed dev clusters) should be explicit and ideally dev-only.
- **No credential logging:** ensure route handlers never log the `config` object or `Authorization` header.
- **Least-privilege ES key:** recommend users supply a read-only API key scoped to the indices they need.
- **Same-origin only:** the proxy routes should reject cross-origin calls / enforce a CSRF token if cookies are ever introduced.
---

## 9. Implementation Phases

| Phase | Deliverable |
|---|---|
| **0 — Scaffold** | Next.js + Tailwind + TanStack Query; storage helpers; `ConnectionProvider` |
| **1 — Connect** | `/connect` form + `/api/es/ping`; persist config; redirect guard |
| **2 — Discovery** | `/api/es/indices` + `/api/es/mapping`; index table + mapping drawer |
| **3 — Search core** | `/api/es/search`; raw DSL editor + results table (JSON view) |
| **4 — Query builder** | Builder UI → DSL compiler; filters, sort, time range, field projection |
| **5 — Polish** | Deep paging (`search_after`), error UX, system-index toggle, count badge |
| **6 — Hardening (opt.)** | httpOnly-cookie session, SSRF allow-list, CSP, aggregations |

---

## 10. Open Decisions

- `localStorage` vs `sessionStorage` for secrets → recommend `sessionStorage` (see §8).
- Config-per-request vs server session cookie → request-carried for v1 (stateless, simple); cookie session for hardened v2.
- Raw `fetch` vs `@elastic/elasticsearch` on the server → raw `fetch` for transparency and zero version-coupling to the cluster.
