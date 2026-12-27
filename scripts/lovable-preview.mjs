// Lovable preview server for the AI Nutrition Companion phone app.
//
// The app (artifacts/nutrition-companion) is a native Expo / React Native
// project. The preview pane is a browser, so this server shows the app's
// web export inside a phone-sized frame. It is a quick look, not the native
// build: run `expo start` and open it on a device for the real thing.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, "../artifacts/nutrition-companion");
const webRoot = "/tmp/nc-web";
const buildLog = "/tmp/nc-preview-build.log";

const portIdx = process.argv.indexOf("--port");
const port = Number(portIdx > -1 ? process.argv[portIdx + 1] : process.env.PORT || 8080);

let building = false;
let queued = false;
let failed = false;

function build() {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  const log = fs.openSync(buildLog, "w");
  const child = spawn("bash", [path.join(here, "build-mobile-preview.sh")], { stdio: ["ignore", log, log] });
  child.on("exit", (code) => {
    fs.closeSync(log);
    building = false;
    failed = code !== 0;
    console.log(failed ? `mobile preview build failed (see ${buildLog})` : "mobile preview built");
    if (queued) {
      queued = false;
      build();
    }
  });
}

// Rebuild when the app's source changes.
let timer;
for (const dir of ["app", "src", "assets"]) {
  try {
    fs.watch(path.join(appDir, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(build, 2000);
    });
  } catch {
    // Watching is a convenience; a restart rebuilds too.
  }
}
build();

const isReady = () => fs.existsSync(path.join(webRoot, "index.html"));

const shell = (body, refresh = false) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${refresh ? '<meta http-equiv="refresh" content="4">' : ""}
<title>AI Nutrition Companion</title>
<style>
  html,body{height:100%;margin:0}
  body{font:15px/1.5 -apple-system,"Segoe UI",Inter,sans-serif;background:#F3EFE6;color:#232826;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}
  .phone{width:390px;height:844px;border-radius:44px;border:10px solid #143628;background:#FAF7F1;overflow:hidden;box-shadow:0 30px 60px -20px rgba(20,54,40,.35);transform-origin:center center;flex:none}
  .phone iframe{width:100%;height:100%;border:0;display:block}
  .note{position:fixed;bottom:8px;left:0;right:0;text-align:center;font-size:12px;color:#6B736F}
  .msg{max-width:420px;padding:32px;text-align:center}
  .msg h1{font-size:20px;color:#1F4D3A;margin:0 0 8px}
  .msg p{color:#6B736F;margin:0}
  @media (max-width:520px){.phone{width:100%;height:100%;border:0;border-radius:0;transform:none!important}.note{display:none}}
</style></head><body>${body}</body></html>`;

const framePage = () =>
  shell(`<div class="phone" id="phone"><iframe src="/?app=1" title="AI Nutrition Companion"></iframe></div>
<div class="note">Web preview of the phone app · the native build runs with Expo on a device</div>
<script>
  const phone = document.getElementById("phone");
  const fit = () => {
    const scale = Math.min(1, (window.innerHeight - 56) / 864, (window.innerWidth - 24) / 410);
    phone.style.transform = window.innerWidth > 520 ? "scale(" + scale + ")" : "";
  };
  addEventListener("resize", fit); fit();
</script>`);

const waitingPage = () =>
  shell(
    `<div class="msg"><h1>Preparing the app preview…</h1><p>The phone app is being bundled for the browser. This takes about a minute the first time and the page refreshes by itself.</p></div>`,
    true,
  );

const failedPage = () =>
  shell(
    `<div class="msg"><h1>The preview couldn't be built</h1><p>The app's code has an error that stops it from bundling. Details are in ${buildLog}.</p></div>`,
    true,
  );

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const send = (html) => {
      res.writeHead(200, { "Content-Type": types[".html"], "Cache-Control": "no-store" });
      res.end(html);
    };

    // Inside the phone frame the app itself is served, even when it navigates to "/" without the marker.
    const inFrame = req.headers["sec-fetch-dest"] === "iframe";
    if (url.pathname === "/" && !url.searchParams.has("app") && !inFrame) {
      return send(isReady() ? framePage() : failed ? failedPage() : waitingPage());
    }
    if (!isReady()) return send(failed ? failedPage() : waitingPage());

    let file = path.join(webRoot, decodeURIComponent(url.pathname));
    if (!file.startsWith(webRoot) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(webRoot, "index.html");
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () => console.log(`preview on :${port}`));
