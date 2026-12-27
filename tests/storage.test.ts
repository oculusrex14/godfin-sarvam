import test from "node:test";
import assert from "node:assert/strict";
import proof from "../examples/day-3/offers.json";
import { monthlyQuotes, verifyPrices } from "../src/lib/price-check";
import { compareStorage, needs } from "../src/lib/storage";
import { POST } from "../src/app/api/compare-storage/route";

const apple = "<div>50GB ₹75/month</div><p>200GB ₹219/month</p>";
const ms = "Microsoft 365 Basic ₹ 1,499.00 /year Or buy at ₹ 149.00 per month 100 GB of cloud storage";
const {prices,picks} = proof.output;

test("monthly offers agree with the live result, ignoring annual offers and scripts", () => {
  assert.deepEqual(monthlyQuotes(apple+"<script>50 GB ₹1/month</script>",ms),prices);
  assert.deepEqual(verifyPrices(JSON.stringify({...prices,picks}),prices),{prices,picks});
  assert.equal(proof.calls[0].model,"gemma4");
  assert.equal(proof.calls[0].status,200);
  assert.deepEqual(needs.map(n=>compareStorage(prices,n.gb,n.iphone).best?.gb),picks);
});

test("exclude small plans and distinguish device backup from ordinary files", () => {
  assert.equal(compareStorage(prices,80,false).saved,681);
  assert.equal(compareStorage(prices,80,true).saved,611);
  assert.equal(compareStorage(prices,201,false).saved,0);
  assert.equal(compareStorage({...prices, apple200:850},160,false).best,undefined);
});

test("reject absent or conflicting evidence, wrong prices and wrong picks", () => {
  for (const [a,b] of [[apple,""],["",ms],[apple+" 50GB ₹1/month",ms],[apple,ms.replace("per month","per year")]]) {
    assert.throws(()=>monthlyQuotes(a,b));
  }
  for(const candidate of [{...prices,picks:[50,100,200,100]},{...prices,picks,apple50:1},
    {...prices,picks,extra:true},{...prices,picks:[]},null]) {
    assert.throws(()=>verifyPrices(JSON.stringify(candidate),prices));
  }
});

test("no consent means no price requests or paid generation",async()=>{
  const r=await POST(new Request("http://localhost/api/compare-storage",{method:"POST",
    headers:{"Content-Type":"application/json"},body:JSON.stringify({live:true,consent:false})}));
  assert.equal(r.status,403);
  assert.equal(r.headers.get("X-Sarvam-Calls"),"[]");
});
