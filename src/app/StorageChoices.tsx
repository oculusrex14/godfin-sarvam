"use client";
import { useState, type ReactNode } from "react";
import { compareStorage, needs, type OfferSheet } from "@/lib/storage";
import "./checkpoint.css";

const recorded = { space: "How many GB of storage do you use?", backup: "Do you need a full iPhone backup?" };
export default function StorageChoices({ sheet, prompts = recorded, children }: {
  sheet: OfferSheet; prompts?: typeof recorded; children?: ReactNode;
}) {
  const [gb, setGB] = useState(80);
  const [iphone, setIphone] = useState(false);
  const selection = needs.findIndex(n => n.gb === gb && n.iphone === iphone);
  const { plans, best, saved } = compareStorage(sheet.prices, gb, iphone);
  const checked = selection < 0 || sheet.picks[selection] === best?.gb;
  const date = new Date(sheet.checked).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
  });
  return <section className="gf-extra" id="compare" aria-labelledby="compare-title">
    <div className="gx-intro">
      <p className="gx-label">Gemma 4 on Token Factory · Plan finder</p>
      <h2 id="compare-title">Could you pay less than ₹830?</h2>
      <p>Gemma asks two questions before comparing plans. See why the answer changes if your phone needs a full backup.</p>
    </div>
    <div className="gx-needs">
      <div role="group" aria-label={prompts.space}>
        <b>1. {prompts.space}</b>
        <div className="gx-controls">
          {needs.filter(n => !n.iphone).map(n => <button type="button" key={n.label} aria-pressed={n.gb === gb}
            onClick={() => setGB(n.gb)}>{n.label}</button>)}
        </div>
      </div>
      <div role="group" aria-label={prompts.backup}>
        <b>2. {prompts.backup}</b>
        <div className="gx-controls">
          <button type="button" aria-pressed={!iphone} onClick={()=>setIphone(false)}>No, files only</button>
          <button type="button" aria-pressed={iphone} onClick={()=>setIphone(true)}>Yes, full backup</button>
        </div>
      </div>
    </div>
    <div className="gx-grid">
      <div className="gx-ticket" role="status" aria-atomic="true">
        <span className="gx-label">Possible monthly saving</span>
        <strong>₹{checked ? saved : 0}</strong>
        <span>{best && checked ? best.name+" · "+best.gb+" GB for ₹"+best.price : "No cheaper fit"}</span>
        {best && checked && <span>₹830 − ₹{best.price} = ₹{saved} a month</span>}
        <small>{iphone ? "Device backup needs iCloud+. File storage alone won’t do." :
          "For ordinary files. Check the space you use before switching."}</small>
      </div>
      <div className="gx-list">
        {plans.map(plan => <div className="gx-item" data-best={plan === best} key={plan.gb}>
          <div><a href={plan.link} target="_blank" rel="noreferrer" aria-label={plan.name+" "+plan.gb+" GB official pricing, opens in a new tab"}>{plan.name} ↗</a>
            <small>{plan.gb} GB · {plan.reason || (plan === best ? "Lowest that fits" : "Fits")}</small></div>
          <b>₹{plan.price}<small> / mo</small></b>
        </div>)}
      </div>
    </div>
    <p className="gx-note">India prices checked {date}. GODFIN checks the three plans shown against your answers. Verify availability, taxes and features at checkout. Nothing is purchased or cancelled.</p>
    {children}
  </section>;
}
