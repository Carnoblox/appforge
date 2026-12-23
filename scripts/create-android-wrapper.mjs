import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const outputDir = new URL("../dist/", import.meta.url);
const env = process.env;
const appName = required("APP_NAME", "Meu aplicativo");
const sourceUrl = validateUrl(env.APP_SOURCE_URL || "");
const orientation = ["user", "portrait", "landscape"].includes(
  env.APP_ORIENTATION
)
  ? env.APP_ORIENTATION
  : "user";
const primaryColor = /^#[0-9a-f]{6}$/i.test(env.APP_PRIMARY_COLOR || "")
  ? env.APP_PRIMARY_COLOR
  : "#5d5cf6";
const fullscreen = env.APP_FULLSCREEN === "true";
const cache = env.APP_CACHE === "true";
const offlinePage = env.APP_OFFLINE_PAGE === "true";
const config = {
  appName,
  sourceUrl,
  orientation,
  fullscreen,
  cache,
  offlinePage,
  primaryColor,
  updateMode: env.APP_UPDATE_MODE === "frozen" ? "frozen" : "live",
};

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await writeFile(new URL("index.html", outputDir), createIndex(config));
await writeFile(
  new URL("appforge-manifest.json", outputDir),
  JSON.stringify(
    { appforge: "1.0", generatedAt: new Date().toISOString(), config },
    null,
    2
  )
);
await writeFile(
  new URL("README.md", outputDir),
  `# ${appName}\n\nAPK gerado pelo AppForge.\n\n- Fonte: ${sourceUrl}\n- Orientação: ${orientation}\n- Tela cheia: ${fullscreen ? "habilitada" : "desabilitada"}\n- Cache: ${cache ? "habilitado" : "desabilitado"}\n`
);
if (cache || offlinePage) {
  await writeFile(
    new URL("service-worker.js", outputDir),
    createServiceWorker(offlinePage)
  );
  if (offlinePage)
    await writeFile(
      new URL("offline.html", outputDir),
      createOfflinePage(appName)
    );
}

function required(name, fallback) {
  const value = env[name]?.trim();
  return value || fallback;
}

function validateUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    return url.toString();
  } catch {
    throw new Error("APP_SOURCE_URL precisa ser uma URL http(s) válida.");
  }
}

function escapeHtml(value) {
  return value.replace(
    /[&<>'"]/g,
    character =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        character
      ] || character
  );
}

function createIndex(app) {
  const source = escapeHtml(app.sourceUrl);
  const title = escapeHtml(app.appName);
  const orientationCss =
    app.orientation === "portrait"
      ? "min-width:320px;max-width:600px;margin:0 auto;"
      : app.orientation === "landscape"
        ? "min-width:600px;"
        : "";
  const fullscreenScript = app.fullscreen
    ? "document.documentElement.requestFullscreen?.().catch(()=>{});"
    : "";
  const workerScript =
    app.cache || app.offlinePage
      ? "if('serviceWorker' in navigator){navigator.serviceWorker.register('./service-worker.js').catch(()=>{});}"
      : "";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="${app.primaryColor}"><title>${title}</title><style>:root{color-scheme:light}*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#f7f8fc}body{${orientationCss}display:flex;flex-direction:column}header{height:52px;display:flex;align-items:center;padding:0 16px;background:${app.primaryColor};color:#fff;font:600 14px system-ui,sans-serif}main{flex:1;min-height:calc(100vh - 52px)}iframe{display:block;width:100%;height:calc(100vh - 52px);border:0;background:#fff}</style></head><body><header><strong>${title}</strong></header><main><iframe src="${source}" title="${title}" allow="fullscreen" referrerpolicy="no-referrer-when-downgrade"></iframe></main><script>${fullscreenScript}${workerScript}</script></body></html>`;
}

function createServiceWorker(useOfflinePage) {
  const fallback = useOfflinePage
    ? ".then(response => response || caches.match('./offline.html'))"
    : "";
  return `const CACHE_NAME='appforge-${Date.now()}';self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(['./','./index.html'${useOfflinePage ? ",'./offline.html'" : ""}])));self.skipWaiting()});self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));self.addEventListener('fetch',event=>event.respondWith(fetch(event.request).catch(()=>caches.match(event.request)${fallback})));`;
}

function createOfflinePage(name) {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(name)} offline</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;background:#f7f8fc;color:#182034"><main><h1>Você está offline</h1><p>O conteúdo salvo de ${escapeHtml(name)} aparecerá quando a conexão voltar.</p></main></body></html>`;
}
