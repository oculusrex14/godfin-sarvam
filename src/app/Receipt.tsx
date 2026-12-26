export type Call = {method:string;path:string;model?:string;status:number;ms:number};
export function Receipt({calls}:{calls:Call[]}) {
  return calls.length ? <details className="receipt" open>
    <summary>Provider calls · {calls.length}</summary>
    <ol>{calls.map((call,i) => <li key={i}>
      <strong>{call.status}</strong><code>{call.method} {call.path}</code>
      {call.model && <b>{call.model}</b>}<small>{call.ms} ms</small>
    </li>)}</ol>
  </details> : null;
}

export async function run<T>(path: string, body: FormData | Record<string, unknown>) {
  const http = await fetch(path, {method: "POST", redirect: "error",
    ...(body instanceof FormData ? {body} : {headers: {"Content-Type":"application/json"}, body:JSON.stringify(body)}),
  });
  const result = await http.json();
  if (!http.ok) throw Error(result.error?.message || result.error || "Could not finish. Please retry.");
  const calls: Call[] = JSON.parse(http.headers.get("X-Sarvam-Calls") || "[]");
  if (!calls.length) throw Error("No provider call was recorded.");
  return {result: result as T, calls};
}
