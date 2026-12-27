import assert from "node:assert/strict";
import test from "node:test";
import spoken from "../examples/day-2/dictate.json";
import plans from "../examples/day-3/interview.json";
import { checkQuestion } from "../src/lib/voice-question";
import { readQuestions } from "../src/lib/plan-interview";
import { POST as voice } from "../src/app/api/day-2/dictate/route";
import { POST as interview } from "../src/app/api/plan-interview/route";

test("Dictate returns the hesitant recording and the same question without fillers", () => {
  const {raw, clean, model, seconds} = spoken.output;
  const clip = {model, text:clean, transcript:raw, degraded:null, usage:{audio_duration_s:seconds}};
  assert.deepEqual(checkQuestion(clip), spoken.output);
  assert.match(raw, /\bum\b.*\buh\b/i);
  assert.doesNotMatch(clean, /\b(um|uh)\b/i);
  assert.equal(spoken.calls[0].status,200);
  for (const bad of [{text:"Where can I spend more?"},{text:clean+" 500"},{transcript:""},{degraded:true},{model:"unknown"}]) {
    assert.throws(()=>checkQuestion({...clip,...bad}));
  }
});

test("Gemma asks before suggesting a price", () => {
  const {space, backup} = plans.output;
  assert.deepEqual(readQuestions(JSON.stringify({space,backup})), {space,backup});
  assert.equal(plans.calls[0].model,"gemma4");
  assert.equal(plans.calls[0].status,200);
  for(const bad of [{space}, {backup}, {space,backup:"Switch now?"}, {space:"Save 100?",backup}, {space,backup,extra:true}]) {
    assert.throws(()=>readQuestions(JSON.stringify(bad)));
  }
});

test("neither extra route accepts unapproved sends", async()=>{
  for(const endpoint of [voice,interview]) {
    for(const body of [{live:true},{live:false,consent:true},{}]) {
      const reply = await endpoint(new Request("http://localhost/api", {method:"POST",
        headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}));
      assert.equal(reply.status,403);
    }
  }
});
