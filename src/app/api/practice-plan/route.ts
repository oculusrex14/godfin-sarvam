import { approvedBody, CallError, failure, provider } from "@/lib/calls";
import { traceRoute } from "@/lib/tracing";
import { evidence } from "@/lib/day-5-case";
import { checkedDraft, isPreset } from "@/lib/tax-plan";

export const runtime = "nodejs";
const model = "glm5.3";
const amount = { type:"integer", minimum:0 };
const properties = {
  optOut:{type:"string",enum:["Y","N"]}, gross:amount, hra:amount, savings:amount,
  evInterest:amount, tdsA:amount, tdsB:amount, stopAt:{type:"string",enum:["hold","review"]},
};
type ToolCall = { function?: { name?: string; arguments?: string } };
type ToolReply = { choices?: Array<{ message?: { tool_calls?: ToolCall[] } }> };

export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    const preset = body.preset;
    if (!isPreset(preset) || Object.keys(body).length !== 3) throw new CallError("Choose one practice return.",400);
    const {first,second} = evidence(preset.endsWith("-hold") ? "missing" : "matched");
    const chosen = preset.startsWith("old") ? "old" : "new";
    const fields = {chosen, jobs:[first,second], approved:chosen==="old"
      ? {hra:300000,employeePF:50000,deposit:100000,evInterest:100000} : {}};
    const answer = await provider<ToolReply>(key,"/v2/chat/completions",{
      method:"POST",signal:AbortSignal.any([request.signal,AbortSignal.timeout(60000)]),
      body:JSON.stringify({
        model, max_tokens:2048, reasoning_effort:"high", parallel_tool_calls:false, tool_choice:"required",
        messages:[
          {role:"system",content:"Prepare one fixed practice return. Call prepare_draft once. optOut asks whether to leave the NEW regime (Y for old, N for new). Add both salaries for gross. Combine approved employeePF and deposit as savings. Fill only approved exemptions and deductions, using zero for absent fields. Compare each job’s form16 to its form26as. For tdsA and tdsB use the verified credit, zero for any missing or unequal record. stopAt hold on any mismatch, review otherwise. Never file."},
          {role:"user",content:JSON.stringify(fields)},
        ],
        tools:[{type:"function",function:{name:"prepare_draft",description:"Propose only the permitted fields in the signed-in practice form.",
          parameters:{type:"object",additionalProperties:false,required:Object.keys(properties),properties}}}],
      }),
    });
    const calls = answer.choices?.[0]?.message?.tool_calls;
    const fn = calls?.[0]?.function;
    if (answer.choices?.length!==1 || calls?.length!==1 || fn?.name!=="prepare_draft" ||
        typeof fn.arguments!=="string" || fn.arguments.length>1024) {
      throw new CallError("Expected one form proposal. Nothing was applied.",502);
    }
    try {
      const draft = checkedDraft(preset, JSON.parse(fn.arguments));
      return Response.json({preset,model,tool:fn.name,draft},{headers:{"Cache-Control":"no-store"}});
    } catch {
      throw new CallError("The proposed entries failed a record check. The form is unchanged.",502);
    }
  } catch (error) {return failure(error)}
});
