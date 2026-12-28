import { approvedBody, CallError, failure } from "@/lib/calls";
import { traceRoute } from "@/lib/tracing";
import { scene, hearLine } from "@/lib/call-lines";

export const runtime = "nodejs";
export const POST = traceRoute(async request=>{
  try {
    const {key,body}=await approvedBody(request);
    if(Object.keys(body).length!==4) throw new CallError("Pick a line from the two included conversations.");
    return Response.json(await hearLine(key,scene(body.scene),body.index),{headers:{"Cache-Control":"no-store"}});
  } catch(e) {return failure(e)}
});
