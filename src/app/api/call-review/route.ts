import { approvedBody, CallError, failure } from "@/lib/calls";
import { scene } from "@/lib/call-lines";
import { reviewConversation } from "@/lib/call-review";
import { traceRoute } from "@/lib/tracing";
export const runtime = "nodejs";
export const POST = traceRoute(async request=>{
  try {
    const {key,body}=await approvedBody(request);
    if(Object.keys(body).length!==3) throw new CallError("Only the two practice conversations are supported.");
    return Response.json(await reviewConversation(key,scene(body.scene)),{headers:{"Cache-Control":"no-store"}});
  } catch(e) {return failure(e)}
});
