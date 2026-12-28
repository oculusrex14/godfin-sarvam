import { AsyncLocalStorage } from "node:async_hooks";

type Trace = {method: string; path: string; model?: string; status: number; ms: number};
const requests = new AsyncLocalStorage<Trace[]>();

// Each route gets its own short receipt. Never log a URL query, body, identifier or key.
export function traceRoute(handler: (r: Request) => Promise<Response>) {
  return async (request: Request) => requests.run([], async () => {
    const response = await handler(request);
    response.headers.set("X-Sarvam-Calls", JSON.stringify(requests.getStore()));
    return response;
  });
}

export function recordCall(row: Trace) {
  const log = requests.getStore();
  if (!log || log.length >= 32) return;
  log.push(row);
}

export async function tracedFetch(url: string, init: RequestInit) {
  const start = Date.now();
  const response = await fetch(url, init);
  let model: unknown;
  if (typeof init.body === "string") {
    try { model = JSON.parse(init.body)?.model; } catch { /* Not a model request. */ }
  } else if (init.body instanceof FormData) model = init.body.get("model");
  const path = new URL(url).pathname.replace(/(\/job\/)[^/]+\/(status|results)$/, "$1{id}/$2")
    .replace(/^(\/dubbing\/jobs\/)[^/]+\//, "$1{id}/");
  const safe = /^\/(?:doc-ai\/v1\/job\/(?:extract|\{id\}\/(?:status|results))|speech-to-text|text-to-speech|voices\/clone|translate|v2\/chat\/completions|v2\/(?:dictate|systemone)|dubbing\/jobs(?:\/\{id\}\/(?:live-status|start|export-status))?)$/.test(path);
  recordCall({ method: init.method ?? "GET", path: safe ? path : "/{redacted}",
    ...(typeof model === "string" && /^[\w.:-]{1,48}$/.test(model) ? {model} : {}),
    status: response.status, ms: Date.now() - start });
  return response;
}
