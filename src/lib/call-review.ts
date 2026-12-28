import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CallError, provider } from "./calls";
import { lineFor, translateLine, type Scene } from "./call-lines";

const clips = {
  invoice:["invoice","7fec2a169a506258db3279ebe0823b9e2a014fe5a4a928a644032bf886fc284d"], quote:["quote","a43b9722d4987a0ba891d81437fecf15ff8b62d208bfcb1aa1b21339f49d9078"],
  meera:["meera","014f34344da9d36534033e2539fc743084161fb8d0e48eb454cb6991de26b5da"], vendor:["vendor","23c22d06d58aa6014c43dbdbdc514e9d5bcc068bd7c429d8bc7ee7c7a0815efb"],
};
const review = {
  invoice:{
    ledger:{openINR:10000, verifiedReceipts:0},
    question:"What should happen when the customer's account differs from the invoice? An oral statement never confirms a payment.",
    choices:{dispute:"They say they paid or owe a different amount. Stop and verify.", promise:"They agree and give a future date.", unsure:"The response is unclear."},
  },
  quote:{
    ledger:{quantity:100, unitOfferINR:89, deliveryINR:800, packingINR:200, previousDeliveredINR:10000},
    question:"Does the vendor state an all-inclusive total consistent with the counteroffer? Never place an order.",
    choices:{review:"The full delivered figure is consistent. Show it to the buyer.", clarify:"The quote conflicts with the terms or omits a cost.", unsure:"The response is unclear."},
  },
};

async function formFor(kind:keyof typeof clips) {
  const [id,hash]=clips[kind];
  const wav=await readFile(join(process.cwd(),"public","calls",id+".wav"));
  if (createHash("sha256").update(wav).digest("hex")!==hash) throw new CallError("Recording changed. No audio sent.",422);
  const form=new FormData();
  form.set("file",new Blob([new Uint8Array(wav)],{type:"audio/wav"}),id+".wav");
  form.set("mode","transcribe");
  return form;
}

type Speech = { text?:string; transcript?:string; degraded?:unknown; model?:string };
export function checkTask(id:Scene, task:Speech) {
  const clean=task?.text?.trim() ?? "";
  const safe= id==="invoice"
    ? /\bcall\b/i.test(clean) && /\bm(?:ee|i)ra\b/i.test(clean) && /\bwhen\b/i.test(clean) && /\bpay\b/i.test(clean)
    : /\bvendor\b/i.test(clean) && /\bprice\b/i.test(clean) && /\b(100|(?:a|one) hundred) boxes/i.test(clean) && /\b(delivery|delivered)\b/i.test(clean);
  if (!safe || !task.transcript?.trim() || task.degraded!==null || !task.model?.startsWith("dictate-v1") ||
      /\b(?:never|do not|not|don’t|don't|except|excluding|without|cancel)\b/i.test(clean)) {
    throw new CallError("The voice request needs review. Nothing was sent to a contact.",502);
  }
  return {original:task.transcript.trim(),clean};
}

// Only the fixed clip values are in scope. Preserve the source whenever English omits a figure.
export function checkAmounts(id:Scene, english:string) {
  const s=english.toLowerCase().replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/(\w)-(?=\w)/g,"$1 ")
    .replace(/\bfive thousand\b/g,"5000").replace(/\beighty nine\b/g,"89")
    .replace(/\bnine thousand (?:and )?nine hundred\b/g,"9900");
  if (/[-−]|\d\.\d|\b(?:extra|plus|not|excluding|without|minus|except|additional|more|thousand|hundred)\b/.test(s)) return false;
  const figures=s.match(/\d+/g) ?? [];
  return figures.join(",")===(id==="invoice" ? "5000,5000" : "89,9900");
}

type Prism = {model?:string;answers?:{next?:{type?:string;choice?:string; probabilities?:Record<string,number>}}};
export function checkAdvice(id:Scene, data:Prism) {
  const answer=data?.answers?.next;
  const choice=answer?.choice??"";
  const keys=Object.keys(review[id].choices);
  const scores=keys.map(key=>answer?.probabilities?.[key]??NaN);
  const probability=scores[keys.indexOf(choice)];
  if (data?.model!=="sarvam-prism" || answer?.type!=="choice" || !keys.includes(choice) ||
    scores.some(n=>!Number.isFinite(n)||n<0||n>probability) || Math.abs(scores.reduce((a,b)=>a+b,0)-1)>.001)
    throw new CallError("The answer needs a manual check.",502);
  return {choice,probability};
}

export async function reviewConversation(key:string,id:Scene) {
  const [command,audio]=await Promise.all([formFor(id),formFor(id==="invoice"?"meera":"vendor")]);
  command.set("model","dictate-v1");command.set("language_code","en-IN");
  command.set("style",JSON.stringify({preset:"clean"}));
  const task=checkTask(id,await provider<Speech>(key,"/v2/dictate",{method:"POST",body:command}));
  audio.set("model","saaras:v4");audio.set("language_code","kn-IN");
  const heard=await provider<Speech>(key,"/speech-to-text",{method:"POST",body:audio});
  const transcript=(heard.text || heard.transcript || "").trim();
  if(!/[\u0C80-\u0CFF]/.test(transcript) || transcript.length>550) throw new CallError("Check the Kannada recording.",502);
  const translation=await translateLine(key,transcript);
  const amountsPresent=checkAmounts(id,translation);
  const entry=review[id];
  const advice=checkAdvice(id,await provider<Prism>(key,"/v2/systemone",{method:"POST",body:JSON.stringify({
    model:"sarvam-prism", state:{...entry.ledger, original:lineFor(id,id==="invoice"?3:5).text,transcript,translation},
    questions:{next:{type:"choice",instructions:entry.question,criteria:entry.choices}}
  })}));
  const matchingQuote=id==="quote" && amountsPresent && advice.choice==="review" && advice.probability>=.8;
  return {task,transcript,translation,amountsPresent,advice,
    status: id==="invoice"?"hold-balance":matchingQuote?"buyer-review":"check-quote",
    contacted:false, paid:false, ordered:false};
}
