import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { checkAmounts, checkTask, checkAdvice } from "../src/lib/call-review";
import { lineFor, scene } from "../src/lib/call-lines";
import { localPractice, practiceLine, practiceSettings } from "../src/lib/diallo-practice";
import { POST as session } from "../src/app/api/diallo-session/route";
import { POST as review } from "../src/app/api/call-review/route";
import { POST as hear } from "../src/app/api/call-line/route";
import receipts from "../examples/day-4/review.json";
import texts from "../examples/day-4/conversations.json";
import captions from "../examples/day-4/captions.json";
import lines from "../examples/day-4/voices.json";

const request = (body: object) => new Request("http://127.0.0.1:5312/api/test", {
  method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
});

test("Every practice request needs consent before opening a provider session",async()=>{
  for (const run of [session,review,hear]) {
    const res=await run(request({live:true,consent:false,scene:"invoice",action:"connect"}));
    assert.equal(res.status,403);
    assert.deepEqual(JSON.parse(res.headers.get("X-Sarvam-Calls")??"[]"),[]);
  }
  assert.throws(()=>localPractice(new Request("https://example.org/api")));
  assert.throws(()=>localPractice(new Request("http://localhost:5312/api",{headers:{origin:"http://elsewhere.test"}})));
  assert.doesNotThrow(()=>localPractice(new Request("http://localhost:5312/api",{
    headers:{host:"127.0.0.1:5312",origin:"http://127.0.0.1:5312"}})));
  assert.throws(()=>localPractice(new Request("http://localhost:5312/api",{headers:{host:"outside.test"}})));
  assert.throws(()=>scene("custom"));
  for (const i of [1.5,-1,8,"1",undefined,{},null]) assert.throws(()=>lineFor("quote",i));
});

test("Practice must have a distinct agent and a pinned version",()=>{
  const settings={SARVAM_ORG_ID:"example",SARVAM_WORKSPACE_ID:"local",SARVAM_AGENT_ID:"family",
    SARVAM_VOICE_API_KEY:"test",SARVAM_PRACTICE_AGENT_ID:"rehearsal",SARVAM_PRACTICE_AGENT_VERSION:"12"};
  assert.equal(practiceSettings(settings).config.app,"rehearsal");
  assert.equal(practiceSettings(settings).config.version,"12");
  for (const patch of [{SARVAM_VOICE_API_KEY:""},{SARVAM_PRACTICE_AGENT_ID:"family"},
    {SARVAM_PRACTICE_AGENT_VERSION:""},{SARVAM_PRACTICE_AGENT_VERSION:"../other"}])
    assert.throws(()=>practiceSettings({...settings,...patch}));
  const line = texts.invoice[3];
  assert.equal(practiceLine(line),line);
  for (const text of ["",43,"a",line+" example@example.org",line+" 1000012345",line+" https://example.org",line+" [redacted]",line.repeat(10)])
    assert.throws(()=>practiceLine(text));
});

test("Invoice and vendor recordings keep consent separate from the task",()=>{
  for (const id of ["invoice","quote"] as const) {
    const {calls,output,http}=receipts[id];
    assert.equal(http,200);
    assert.deepEqual(calls.map(c=>[c.method,c.model,c.status]),["dictate-v1","saaras:v4","mayura:v1","sarvam-prism"].map(model=>["POST",model,200]));
    assert.ok(output.amountsPresent && checkAmounts(id,output.translation));
    assert.match(output.transcript,/[\u0c80-\u0cff]/);
    const task={text:output.task.clean,transcript:output.task.original,degraded:null,model:"dictate-v1"};
    assert.deepEqual(checkTask(id,task),output.task);
    for (const text of ["do not "+task.text, "call an unknown person",task.text+" except delivery"])
      assert.throws(()=>checkTask(id,{...task,text}));
    assert.throws(()=>checkTask(id,{...task,degraded:true}));
    assert.deepEqual([output.paid,output.ordered,output.contacted],[false,false,false]);
  }
  assert.equal(receipts.invoice.output.status,"hold-balance");
  assert.equal(receipts.invoice.output.advice.choice,"dispute");
  assert.equal(receipts.quote.output.advice.choice,"clarify");
  assert.equal(receipts.quote.output.status,"check-quote");
  assert.equal(receipts.quote.output.advice.probability, 0.5164376497268677);
});

test("Discard amounts lost or added in translation, and invalid Prism probabilities",()=>{
  assert.ok(checkAmounts("invoice","I paid five thousand. ₹5,000 remains."));
  assert.ok(checkAmounts("quote","Eighty-nine each, total ₹9,900."));
  for(const s of ["I paid ₹5,000 yesterday.","5000 and 9000","5000, 5000 and 10000"])
    assert.equal(checkAmounts("invoice",s),false);
  for(const s of ["89","89 for one, 9,900 plus delivery","89 and 9900.50","89, 9900, ₹200","₹89 each, ₹9900 without packing"])
    assert.equal(checkAmounts("quote",s),false);
  const answer=(p:number[])=>({model:"sarvam-prism",answers:{next:{type:"choice",choice:"dispute",
    probabilities:{dispute:p[0],promise:p[1],unsure:p[2]}}}});
  assert.deepEqual(checkAdvice("invoice",answer([.9,.06,.04])),{choice:"dispute",probability:.9});
  for(const p of [[.3,.6,.1],[1,1,1],[NaN,0,0],[1.2,-.2,0],[.5]]) assert.throws(()=>checkAdvice("invoice",answer(p)));
});

test("Two chats share a greeting. All eleven distinct readbacks have a receipt",()=>{
  const sha=(id:string)=>createHash("sha256").update(readFileSync("public/calls/"+id+".wav")).digest("hex");
  assert.equal(sha("invoice"),"7fec2a169a506258db3279ebe0823b9e2a014fe5a4a928a644032bf886fc284d");
  assert.equal(sha("quote"),"a43b9722d4987a0ba891d81437fecf15ff8b62d208bfcb1aa1b21339f49d9078");
  assert.equal(texts.invoice[0],texts.quote[0]);
  assert.equal(lines.length,11);
  for(const id of ["invoice","quote"] as const) {
    assert.equal(captions[id].length,texts[id].length);
    for (const [index,kn] of texts[id].entries()) {
      const row=lines.find(x=>x.input.index===index&&(!index||x.input.scene===id));
      assert.ok(row && row.http===200);
      assert.match(kn,/[\u0c80-\u0cff]/);
      assert.deepEqual(row.calls.map(v=>[v.model,v.status]),[["mayura:v1",200],["bulbul:v4-flash",200]]);
      assert.equal(lineFor(id,index).speaker,row.output.speaker);
      assert.match(row.output.sha256,/^[a-f0-9]{64}$/);
      assert.ok(row.output.bytes>50000);
      if(id==="invoice"&&index===3) assert.equal(sha("meera"),row.output.sha256);
      if(id==="quote"&&index===5) assert.equal(sha("vendor"),row.output.sha256);
    }
  }
  assert.match(captions.invoice[4],/₹10,000/);
  assert.doesNotMatch(lines[4].output.translation,/10,?000|ten thousand/i);
});
