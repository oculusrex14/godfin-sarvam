"use client";

import { useEffect, useRef, useState } from "react";
import { Receipt, run, type Call } from "./Receipt";
import { mountTaxWalk } from "./form-practice";
import type { Draft } from "../lib/tax-plan";
import "./form-practice.css";

export default function TaxWalk({ready, allowed}: {ready: boolean; allowed: boolean}) {
  const root=useRef<HTMLDivElement>(null);
  const consent=useRef(false);
  const [calls,setCalls]=useState<Call[]>([]);
  useEffect(()=>{consent.current=allowed},[allowed]);
  useEffect(()=>{
    const abort=new AbortController();
    const stop=mountTaxWalk(root.current!,{
      allowed:()=>consent.current,
      creditCheck:()=>document.getElementById("credit-exercise")?.scrollIntoView(),
      run:ready ? async preset=>{
        setCalls([]);
        const reply=await run<{draft:Draft; preset:string; model:string; tool:string}>(
          "/api/practice-plan",{live:true,consent:true,preset});
        if(abort.signal.aborted)throw Error("Closed");
        setCalls(reply.calls);
        const {result}=reply;
        if(result.preset!==preset || result.model!=="glm5.3" || result.tool!=="prepare_draft")
          throw Error("Wrong practice return.");
        return result.draft;
      }:undefined,
    });
    return ()=>{abort.abort();stop()};
  },[ready]);
  return <section className="tw-stage" aria-label="Compare regimes and fill the practice form">
    <div ref={root} />
    <Receipt calls={calls}/>
  </section>;
}
