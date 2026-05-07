// Lovable preview shim. The real app is an Expo/React Native project at
// artifacts/sehatai-coach/ which cannot run inside this iframe sandbox.
// This tiny HTTP server just renders setup instructions on whatever
// --port the Lovable harness passes in.
import http from "node:http";

const portIdx = process.argv.indexOf("--port");
const port = Number(portIdx > -1 ? process.argv[portIdx + 1] : process.env.PORT || 8080);

const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>SehatAI Coach — setup</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root{color-scheme:dark}
  body{margin:0;font:15px/1.55 -apple-system,Segoe UI,Inter,sans-serif;background:#0b1220;color:#e6edf3;padding:32px;max-width:760px;margin:auto}
  h1{font-size:22px;margin:0 0 6px;color:#7ee787}
  h2{font-size:15px;margin:24px 0 8px;color:#a5d6ff;text-transform:uppercase;letter-spacing:.05em}
  code,pre{background:#161b22;border:1px solid #30363d;border-radius:6px}
  code{padding:2px 6px}
  pre{padding:14px;overflow:auto}
  .muted{color:#8b949e}
  .pill{display:inline-block;padding:2px 8px;border-radius:999px;background:#1f6feb33;color:#79c0ff;font-size:12px;margin-left:6px}
</style></head><body>
<h1>SehatAI Coach <span class="pill">Expo / React Native</span></h1>
<p class="muted">This monorepo targets iOS, Android and Expo Web — it can't run inside the Lovable preview iframe (which only hosts a single Vite dev server). Run it on Replit, your laptop, or a phone using the commands below.</p>

<h2>1. Install</h2>
<pre>corepack enable
pnpm install</pre>

<h2>2. Required env vars</h2>
<pre>DATABASE_URL=postgres://...
SESSION_SECRET=change-me
AI_INTEGRATIONS_OPENAI_BASE_URL=...
AI_INTEGRATIONS_OPENAI_API_KEY=...
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
PORT=3000           # api-server</pre>

<h2>3. Run the API</h2>
<pre>pnpm dev:api
# → Express on http://localhost:3000</pre>

<h2>4. Run the mobile app</h2>
<pre># Expo Web (browser):
pnpm dev:app
# → Metro on http://localhost:8081, web on http://localhost:8081

# On a real phone: install "Expo Go", scan the QR shown by Metro.

# Native simulators (your machine only):
cd artifacts/sehatai-coach
pnpm exec expo run:ios       # needs Xcode
pnpm exec expo run:android   # needs Android Studio</pre>

<h2>Why not in this preview?</h2>
<p class="muted">Lovable's preview proxies a single Vite/Express port. Expo's Metro bundler, the React Native runtime, and the API server need separate ports + a websocket connection back to the device, which the iframe sandbox doesn't expose. The code itself is fine — it just needs a host that can run Metro (Replit, your laptop, EAS).</p>
</body></html>`;

http.createServer((_req, res) => {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
}).listen(port, "0.0.0.0", () => console.log(`preview shim on :${port}`));
