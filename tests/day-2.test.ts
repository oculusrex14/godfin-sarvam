import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/day-2/route";
import { compareOffer } from "../src/lib/cases";
import { getSarvamDemoSettings } from "../src/lib/sarvam-demo-server";
import questions from "../examples/day-2/answers.json";
import proof from "../examples/day-2/verified.json";

const approved = { live: true, consent: true };
const route = (body: unknown) => POST(new Request("http://127.0.0.1:5312/api/day-2", {
  method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify(body),
}));
const key = "test-key";
const original = globalThis.fetch;
const before = {...process.env};
test.beforeEach(() => {
  process.env.SARVAM_API_KEY = key;
  process.env.SARVAM_DEMO_ENABLED = "true";
  process.env.SARVAM_BASE_URL = "https://api.sarvam.ai";
  globalThis.fetch = async () => assert.fail("No network requests are allowed during offline tests.");
});
test.afterEach(() => { globalThis.fetch = original; process.env = {...before}; });

test("the app requires explicit consent, a configured key, a trusted host and a valid choice", async () => {
  assert.equal((await route({live:true, action:"ask", id:"goal"})).status,403);
  assert.equal((await route({...approved, action:"renewal", months:9.5})).status,422);
  assert.equal((await route({...approved, action:"ask", id:"arbitrary"})).status,422);
  process.env.SARVAM_BASE_URL = "https://example.com";
  assert.equal(getSarvamDemoSettings().ready,false);
  assert.equal((await route({...approved, action:"ask", id:"goal"})).status,503);
  delete process.env.SARVAM_BASE_URL;
  delete process.env.SARVAM_API_KEY;
  assert.equal((await route({...approved, action:"ask", id:"goal"})).status,503);
});

test("months 1 through 12 use exact totals, including the tie", () => {
  assert.deepEqual([4,9,10,12].map(n=>compareOffer(n).difference), [4980,830,0,1660]);
  for(let i=1;i<=12;i++) assert.equal(compareOffer(i).choice, i<10 ? "monthly":i===10 ? "tie":"annual");
  for(const bad of [0,13,8.5,NaN]) assert.throws(()=>compareOffer(bad));
});

const reply = (model:string, content:string) => Response.json({model, choices:[{message:{content}}]});

test("all eight selections send only their evidence and use fresh output with independent traces", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url,"https://api.sarvam.ai/v2/chat/completions");
    assert.equal(new Headers(init?.headers).get("api-subscription-key"),key);
    assert.equal(init?.redirect,"error");
    const payload = JSON.parse(String(init?.body));
    const item = JSON.parse(payload.messages[1].content);
    const expected = questions.find(q=>q.question===item.question)!;
    assert.deepEqual(item,{question:expected.question,evidence:expected.evidence});
    assert.equal(payload.model,expected.model);
    assert.ok(!String(init?.body).includes(expected.answer));
    return reply(payload.model,"Response for "+expected.id);
  };
  await Promise.all(questions.map(async q=>{
    const res=await route({...approved, action:"ask",id:q.id, prompt:"injected", model:"other"});
    assert.equal(res.status,200);
    assert.equal((await res.json()).result.text,"Response for "+q.id);
    const calls = JSON.parse(res.headers.get("x-sarvam-calls")!);
    assert.deepEqual(calls.map((c:{model:string})=>c.model),[q.model]);
    assert.ok(!JSON.stringify(calls).includes(key));
  }));
});

test("Gemma reads the image before 105B gets the exact local comparison", async () => {
  const models: string[]=[];
  globalThis.fetch=async (_url,init)=>{
    const {model,messages}=JSON.parse(String(init?.body));
    models.push(model);
    if (model==="gemma4") {
      assert.match(messages[0].content[1].image_url.url,/^data:image\/png;base64,iVBOR/);
      return reply(model,'{"monthly":830,"annual":8300}');
    }
    assert.equal(JSON.parse(messages[1].content).cost,7470);
    return reply(model,"Monthly costs ₹830 less.");
  };
  const res=await route({...approved,action:"renewal", months:9});
  assert.equal(res.status,200);
  assert.deepEqual(models,["gemma4","sarvam-105b"]);
  assert.equal((await res.json()).math.choice,"monthly");
});

test("an incorrect price or provider failure cannot produce advice or a saved answer", async () => {
  let count=0;
  globalThis.fetch=async ()=>{count++;return reply("gemma4",'{"monthly":83,"annual":8300}');};
  assert.equal((await route({...approved,action:"renewal",months:4})).status,502);
  assert.equal(count,1);
  globalThis.fetch=async ()=>new Response(key,{status:429});
  const res=await route({...approved,action:"ask",id:"goal"});
  assert.equal(res.status,502);
  assert.ok(!(await res.text()).includes(key));
});

test("the checked-in receipt comes from three successful app requests and four model calls",()=>{
  assert.deepEqual(proof.checks.flatMap(c=>c.calls.map(x=>x.model)),
    ["sarvam-105b","sarvam-105b-conversations","gemma4","sarvam-105b"]);
  for (const run of proof.checks) {
    assert.equal(run.route,"/api/day-2");
    assert.ok(run.calls.every(c=>c.path==="/v2/chat/completions" && c.status===200));
  }
});
