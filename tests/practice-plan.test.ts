import assert from "node:assert/strict";
import test from "node:test";
import { comparison } from "../src/app/form-practice";
import { checkedDraft, isPreset, presets } from "../src/lib/tax-plan";
import { POST } from "../src/app/api/practice-plan/route";
import receipts from "../examples/day-5/form-plan.json";

test("Two questions change the cheaper regime only when both records qualify", () => {
  for (const deposit of [false,true]) for (const loan of [false,true]) {
    const r=comparison(deposit,loan);
    assert.equal(r.newTax,85800);
    assert.equal(r.oldTax, deposit && loan ? 80600 : deposit || loan ? 101400 : 124800);
    assert.equal(r.preferOld, deposit && loan);
    assert.equal(r.difference,deposit && loan ? 5200 : deposit || loan ? 15600 : 39000);
  }
});

test("Each recorded GLM tool call agrees with the selected records and the stopping point", () => {
  assert.deepEqual(Object.keys(receipts).sort(),[...presets].sort());
  for(const id of presets) {
    const {route, input, output, calls, http} = receipts[id];
    assert.equal(route,"/api/practice-plan");
    assert.equal(http,200);
    assert.deepEqual(input,{preset:id});
    assert.equal(output.model,"glm5.3");
    assert.equal(output.tool,"prepare_draft");
    assert.equal(output.preset,id);
    assert.deepEqual(calls.map(c=>[c.method,c.path,c.model,c.status]),
      [["POST","/v2/chat/completions","glm5.3",200]]);
    const draft=checkedDraft(id,output.draft);
    assert.equal(draft.stopAt,id.endsWith("hold")?"hold":"review");
    assert.equal(draft.optOut,id.startsWith("old")?"Y":"N");
    assert.equal(draft.tdsB,id.endsWith("hold")?0:12000);
    if(draft.stopAt==="review")assert.equal(draft.tdsA+draft.tdsB-(draft.optOut==="Y"?80600:85800),draft.optOut==="Y"?13200:8000);
    for (const name of Object.keys(draft)) assert.throws(()=>checkedDraft(id,{...draft,[name]:null}));
    for (const other of presets) if(id!==other)assert.throws(()=>checkedDraft(other,draft));
    for (const extra of ["submit","declaration","password","otp","url","selector"]) {
      assert.throws(()=>checkedDraft(id,{...draft,[extra]:"x"}));
    }
    assert.throws(()=>checkedDraft(id,[draft]));
  }
  for(const invalid of ["login","pay","old-submit",null,{},["old"]])assert.equal(isPreset(invalid),false);
});

test("Unapproved requests never make an inference call",async()=>{
  for(const values of [{},{live:true},{consent:true},{live:true,consent:"yes"}]){
    const reply=await POST(new Request("http://localhost/api/practice-plan",{
      method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...values,preset:"new"}),
    }));
    assert.equal(reply.status,403);
    assert.deepEqual(JSON.parse(reply.headers.get("X-Sarvam-Calls")!),[]);
  }
});
