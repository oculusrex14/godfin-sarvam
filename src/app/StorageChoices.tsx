"use client";
import { useState, type ReactNode } from "react";
import { compareStorage, needs, type OfferSheet } from "@/lib/storage";
import "./checkpoint.css";

export default function StorageChoices({ sheet, children }: { sheet: OfferSheet; children?: ReactNode }) {
  const [selection, select] = useState(1);
  const need = needs[selection];
  const { plans, best, saved } = compareStorage(sheet.prices, need.gb, need.iphone);
  const date = new Date(sheet.checked).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
  });
  return <section className="gf-extra" id="compare" aria-labelledby="compare-title">
    <div className="gx-intro">
      <p className="gx-label">Beyond the bill · Gemma 4 on Token Factory</p>
      <h2 id="compare-title">Could you pay less than ₹830?</h2>
      <p>Choose what you need to keep. Gemma compares three monthly plans from two official India price lists. GODFIN checks the price and the fit.</p>
    </div>
    <div className="gx-controls" role="group" aria-label="Storage needed">
      {needs.map((n, i) => <button type="button" key={n.label} aria-pressed={i === selection}
        onClick={() => select(i)}>{n.label}</button>)}
    </div>
    <div className="gx-grid">
      <div className="gx-ticket" role="status" aria-atomic="true">
        <span className="gx-label">Possible monthly saving</span>
        <strong>₹{saved}</strong>
        <span>{best && best.gb === sheet.picks[selection] ? best.name+" · "+best.gb+" GB for ₹"+best.price : "No cheaper fit"}</span>
        <small>{need.iphone ? "Device backup needs iCloud+. File storage alone won’t do." :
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
    <p className="gx-note">India prices checked {date}. Only the three plans shown are compared. Verify availability, taxes and features at checkout. Nothing is purchased or cancelled.</p>
    {children}
  </section>;
}
