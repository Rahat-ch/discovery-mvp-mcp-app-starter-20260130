# MCP Apps Starter Generator (Daily Discovery MVP)

A tiny Next.js app that generates a minimal **MCP Apps** starter kit (UI + server stub) as a zip.

## What it does
- Lets you enter:
  - App title + tool name
  - 1-line description
  - JSON input/output schemas
  - A single-file HTML UI (intended for a `ui://` resource)
- Validates the basics (slug/tool name + schema JSON)
- Generates and downloads a zip containing:
  - `ui/mcp-app.html`
  - `server/server.ts` (commented stub)
  - `tool.json`
  - `README.md`

## Why this exists
MCP Apps are trending because they standardize **interactive UIs embedded in conversational MCP clients** (charts, forms, media, etc.). This tool helps you spin up a minimal skeleton fast.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## What it uses
- Next.js (App Router)
- TypeScript
- jszip (client-side zip generation)
- zod (light validation)

## Limitations
- The generated `server/server.ts` is a **stub/pseudocode outline**, not a full working MCP server (hosts/transports vary).
- The default UI uses `postMessage('*')` for simplicity; real hosts should validate origin + message schema.

## What’s next
- Add an optional “Working server template” mode (stdio + `@modelcontextprotocol/sdk` + `@modelcontextprotocol/ext-apps`).
- Add a stricter lint pass for `tool.json` against a selected spec version.
- Add host presets (MCP-UI, basic-host) with correct bridge wiring.

## References
- Spec + SDK: https://github.com/modelcontextprotocol/ext-apps
