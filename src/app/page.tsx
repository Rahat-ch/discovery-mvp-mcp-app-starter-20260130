"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";
import { z } from "zod";
import styles from "./page.module.css";

const SlugSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/i, "Use letters, numbers, and dashes only");

const ToolNameSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_\-]+$/, "Use letters/numbers/_/- only");

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function toKebab(s: string) {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export default function Home() {
  const [appTitle, setAppTitle] = useState("Tiny Form App");
  const [toolName, setToolName] = useState("tiny_form");
  const [description, setDescription] = useState(
    "An example MCP App UI: a small form that sends data back to the host."
  );
  const [specVersion, setSpecVersion] = useState("2026-01-26");

  const [uiHtml, setUiHtml] = useState(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>MCP App</title>
    <style>
      :root { font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; }
      body { margin: 0; padding: 16px; }
      .card { max-width: 720px; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; }
      label { display: block; font-size: 12px; color: #374151; margin: 12px 0 6px; }
      input, textarea { width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 10px; font-size: 14px; }
      button { margin-top: 12px; padding: 10px 12px; border: 0; border-radius: 10px; background: #111827; color: white; cursor: pointer; }
      pre { background: #0b1020; color: #e5e7eb; padding: 12px; border-radius: 12px; overflow: auto; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2 style="margin:0 0 6px">Tiny MCP App UI</h2>
      <div style="color:#6b7280; font-size: 13px">This UI runs in a sandboxed iframe inside an MCP host. Click the button to send data back.</div>

      <label>Message</label>
      <input id="message" placeholder="Hello from the UI" />

      <button id="send">Send to host</button>

      <label>Last event received</label>
      <pre id="log">(waiting)</pre>
    </div>

    <script>
      // Minimal host bridge wiring.
      // Hosts differ; the MCP Apps spec defines a message bridge between host <-> iframe.
      // This template uses postMessage and expects the host to deliver messages to the iframe.

      const log = document.getElementById('log');
      const btn = document.getElementById('send');
      const input = document.getElementById('message');

      function safeStringify(obj) {
        try { return JSON.stringify(obj, null, 2); } catch { return String(obj); }
      }

      window.addEventListener('message', (event) => {
        // IMPORTANT: In a real host, validate origin + message schema.
        log.textContent = safeStringify(event.data);
      });

      btn.addEventListener('click', () => {
        const payload = { type: 'mcpApp.uiEvent', name: 'submit', data: { message: input.value } };
        window.parent.postMessage(payload, '*');
      });
    </script>
  </body>
</html>`);

  const [inputSchema, setInputSchema] = useState(`{
  "type": "object",
  "properties": {
    "name": { "type": "string" }
  },
  "required": ["name"]
}`);

  const [outputSchema, setOutputSchema] = useState(`{
  "type": "object",
  "properties": {
    "ok": { "type": "boolean" },
    "echo": { "type": "string" }
  },
  "required": ["ok", "echo"]
}`);

  const derivedSlug = useMemo(() => toKebab(appTitle) || "mcp-app", [appTitle]);

  const errors = useMemo(() => {
    const out: string[] = [];

    const slugRes = SlugSchema.safeParse(derivedSlug);
    if (!slugRes.success) out.push(`App slug: ${slugRes.error.issues[0]?.message}`);

    const toolRes = ToolNameSchema.safeParse(toolName);
    if (!toolRes.success) out.push(`Tool name: ${toolRes.error.issues[0]?.message}`);

    try {
      JSON.parse(inputSchema);
    } catch {
      out.push("Input schema: invalid JSON");
    }

    try {
      JSON.parse(outputSchema);
    } catch {
      out.push("Output schema: invalid JSON");
    }

    if (!uiHtml.includes("<!doctype") && !uiHtml.includes("<html")) {
      out.push("UI HTML: looks incomplete (expected full HTML doc)");
    }

    return out;
  }, [derivedSlug, toolName, inputSchema, outputSchema, uiHtml]);

  async function onDownloadStarter() {
    if (errors.length) return;

    const zip = new JSZip();
    const base = `${derivedSlug}-starter`;

    const readme = [
      `# ${appTitle} - MCP Apps Starter`,
      "",
      "This is a generated starter kit for an **MCP App** UI + a sample server stub.",
      "",
      "## What you get",
      "- ui/mcp-app.html: a single-file UI that can be served as a ui:// resource",
      "- server/server.ts: a commented server stub showing where to plug in MCP + UI resources",
      "",
      "## Notes",
      `- Spec version targeted: **${specVersion}**`,
      "- This is intentionally minimal and host-agnostic. Different MCP hosts wire the UI bridge slightly differently.",
      "",
      "## Next steps",
      "- Swap in the official SDK: https://github.com/modelcontextprotocol/ext-apps",
      "- Replace postMessage('*') with the host's recommended bridge + origin validation",
      "",
    ].join("\n");

    const serverTs = `/**\n * Sample MCP server stub for an MCP App.\n *\n * This file is intentionally *not* a fully working MCP server implementation, because\n * hosts + transports vary and you may want stdio vs HTTP.\n *\n * Start here:\n * - MCP Apps spec: https://github.com/modelcontextprotocol/ext-apps\n * - @modelcontextprotocol/sdk\n * - @modelcontextprotocol/ext-apps\n */\n\n// Pseudocode outline:\n// 1) Create MCP server\n// 2) Register a tool named: ${toolName}\n// 3) Expose a ui:// resource that serves ui/mcp-app.html\n// 4) When the tool is called, return tool data AND a reference to the UI resource\n\nexport const TOOL = {\n  name: ${JSON.stringify(toolName)},\n  description: ${JSON.stringify(description)},\n  inputSchema: ${inputSchema.trim()},\n  outputSchema: ${outputSchema.trim()},\n};\n\n// Tip: validate UI<->host messages carefully. Never trust postMessage blindly.\n`;

    const toolJson = {
      name: toolName,
      description,
      inputSchema: JSON.parse(inputSchema),
      outputSchema: JSON.parse(outputSchema),
      uiResource: "ui://mcp-app.html",
      specVersion,
    };

    zip.file(`${base}/README.md`, readme);
    zip.file(`${base}/ui/mcp-app.html`, uiHtml);
    zip.file(`${base}/server/server.ts`, serverTs);
    zip.file(`${base}/tool.json`, JSON.stringify(toolJson, null, 2) + "\n");

    const content = await zip.generateAsync({ type: "blob" });
    downloadBlob(`${base}.zip`, content);
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <header className={styles.header}>
          <h1>MCP Apps Starter Generator</h1>
          <p>
            High-signal trend: <strong>MCP Apps</strong> (interactive UIs embedded in
            conversational MCP hosts). Paste minimal details, get a tiny starter kit.
          </p>
          <p className={styles.meta}>
            Tip: this generator produces files locally in your browser. No data is
            uploaded.
          </p>
        </header>

        <section className={styles.grid}>
          <div className={styles.card}>
            <h2>App metadata</h2>

            <label>
              App title
              <input value={appTitle} onChange={(e) => setAppTitle(e.target.value)} />
            </label>

            <label>
              Tool name
              <input value={toolName} onChange={(e) => setToolName(e.target.value)} />
            </label>

            <label>
              One-line description
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label>
              Spec version
              <select
                value={specVersion}
                onChange={(e) => setSpecVersion(e.target.value)}
              >
                <option value="2026-01-26">2026-01-26 (stable)</option>
                <option value="draft">draft</option>
              </select>
            </label>

            <div className={styles.kv}>
              <div>
                <div className={styles.k}>Derived slug</div>
                <div className={styles.v}>{derivedSlug}</div>
              </div>
              <div>
                <div className={styles.k}>UI resource</div>
                <div className={styles.v}>ui://mcp-app.html</div>
              </div>
            </div>

            <button
              className={styles.primary}
              disabled={errors.length > 0}
              onClick={onDownloadStarter}
            >
              Download starter zip
            </button>

            {errors.length > 0 ? (
              <div className={styles.errors}>
                <div className={styles.errorsTitle}>Fix these first:</div>
                <ul>
                  {errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className={styles.ok}>Looks good.</div>
            )}
          </div>

          <div className={styles.card}>
            <h2>Tool schemas</h2>
            <label>
              Input schema (JSON)
              <textarea
                value={inputSchema}
                onChange={(e) => setInputSchema(e.target.value)}
                rows={10}
              />
            </label>

            <label>
              Output schema (JSON)
              <textarea
                value={outputSchema}
                onChange={(e) => setOutputSchema(e.target.value)}
                rows={10}
              />
            </label>
          </div>

          <div className={styles.cardWide}>
            <h2>UI HTML (single file)</h2>
            <p className={styles.small}>
              Keep it to one HTML file so it’s easy to serve as a 
              <code>ui://</code> resource.
            </p>
            <textarea value={uiHtml} onChange={(e) => setUiHtml(e.target.value)} rows={24} />
          </div>
        </section>

        <footer className={styles.footer}>
          <a href="https://github.com/modelcontextprotocol/ext-apps" target="_blank" rel="noreferrer">
            Spec + SDK: modelcontextprotocol/ext-apps
          </a>
        </footer>
      </main>
    </div>
  );
}
