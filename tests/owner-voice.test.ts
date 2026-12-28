import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { POST } from "../src/app/api/voice-copy/route";
import { tracedFetch, traceRoute } from "../src/lib/tracing";
import copies from "../examples/day-4/owner-voice.json";
import payments from "../examples/day-4/payments.json";

const hash = (file: string) => createHash("sha256").update(readFileSync("public/calls/"+file+".wav")).digest("hex");

test("Both payment outcomes and the saved voice turns have successful receipts", () => {
  assert.deepEqual(payments.map(p=>[p.calls[0].status,p.output.prism.choice,p.output.balanceINR,p.output.contacted]),
    [[200,"matched",5000,false],[200,"missing",10000,false]]);
  for (const [id, line] of [["diallo","preview"],["kannada","hello"],["follow-up","reference"]]) {
    assert.equal(copies.find(c=>c.input.line===line)?.output.sha256, hash(id));
  }
  for (const item of copies) {
    assert.equal(item.http,200);
    assert.equal(item.output.contacted,false);
    assert.equal(item.input.allowExampleVoice,true);
    assert.deepEqual(item.calls.map(c=>[c.path,c.status]),[[item.output.who==="Meera"?"/text-to-speech":"/voices/clone",200]]);
  }
});

test("Only the approved actor and fixed lines can be used, and the receipt hides the voice", async t => {
  const env=process.env, saved=globalThis.fetch;
  t.after(()=>{ process.env=env;globalThis.fetch=saved; });
  process.env={NODE_ENV:"test",SARVAM_DEMO_ENABLED:"true",SARVAM_API_KEY:"offline"};
  const sent:Request[]=[];
  globalThis.fetch=async(url,init)=>{
    sent.push(new Request(url,init));
    return Response.json({audio_b64: readFileSync("public/calls/kannada.wav").toString("base64")});
  };
  const go=(extra:object)=>POST(new Request("http://127.0.0.1:5312/api/voice-copy",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({live:true,consent:true,line:"hello",allowExampleVoice:true,...extra})}));
  for (const fields of [{consent:false},{live:false},{allowExampleVoice:false},{line:"toString"},
    {line:"__proto__"},{line:""},{text:"other"},{ref_audio:"other"},{voice_id:"other"}]) {
    assert.ok((await go(fields)).status>=400);
  }
  assert.equal(sent.length,0);
  const res=await go({});
  assert.equal(res.status,200);
  assert.equal(sent.length,1);
  assert.equal(sent[0].url,"https://api.sarvam.ai/voices/clone");
  const form=await sent[0].formData();
  assert.ok(!form.has("voice_id"));
  assert.equal(form.get("language_code"),"kn-IN");
  const ref=form.get("ref_audio") as File;
  assert.equal(createHash("sha256").update(new Uint8Array(await ref.arrayBuffer())).digest("hex"),hash("quote"));
  const receipt=res.headers.get("X-Sarvam-Calls")!;
  assert.equal(JSON.parse(receipt)[0].path,"/voices/clone");
  assert.doesNotMatch(receipt,/offline|ref_audio|voice_id|owner|text/);
  const trace=traceRoute(async()=>tracedFetch("https://api.sarvam.ai/voices/clone/private?token=hidden",{}));
  const redacted=(await trace(new Request("http://localhost"))).headers.get("X-Sarvam-Calls")!;
  assert.equal(JSON.parse(redacted)[0].path,"/{redacted}");
  assert.doesNotMatch(redacted,/private|hidden/);
});
