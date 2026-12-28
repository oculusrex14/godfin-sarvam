"use client";
import { useState, type ReactNode } from "react";
import { reviewHouseholdBackup, type PrismAdvisory } from "@/lib/household-review";
import "./checkpoint.css";
import "./family.css";

const labels = ["Two paid plans", "One debit listed twice", "Work + home"];
const lines = [
  "Two members paid ₹830 each. Both plans include family sharing. Their files use 40 GB and 35 GB of a shared 100 GB.",
  "One payment appeared in two places. Count it once in the budget. Cancelling this plan would remove the only backup.",
  "The amounts match, but one account holds work files that must stay separate. Keep both until the terms change.",
];

export default function FamilyReview({ advisory, english, hindi, children }: {
  advisory: PrismAdvisory; english: string; hindi: string; children?: ReactNode;
}) {
  const [choice, choose] = useState(0);
  const [agreed, agree] = useState(false);
  const [safe, confirm] = useState(false);
  const check = reviewHouseholdBackup({
    advisory: choice === 0 ? advisory : choice === 1 ? "unclear" : "different",
    billing: choice === 1 ? "same-debit" : "separate-paid-accounts",
    familySharing: choice === 0, capacityForBoth: choice === 0, filesSafe: safe, bothAgree: agreed,
  });
  const overlap = choice === 0 && advisory === "overlap";
  return <section className="gf-extra gx-house" aria-labelledby="family-title">
    <div className="gx-intro">
      <p className="gx-label">Household review · Prism + Content Studio</p>
      <h2 id="family-title">Are we paying for the same thing twice?</h2>
      <p>Two ₹830 charges can mean three different things. Change the bills to see when sharing a plan could save money.</p>
    </div>
    <div className="gx-controls" role="group" aria-label="Household bills">
      {labels.map((label,i) => <button key={label} type="button" aria-pressed={i === choice}
        onClick={() => { if (choice !== i) {choose(i); agree(false); confirm(false);} }}>{label}</button>)}
    </div>
    <div className="gx-grid">
      <div className="gx-ticket" role="status" aria-atomic="true">
        <span className="gx-label">Potential yearly saving</span>
        <strong>₹{check.annualAvoidableInr.toLocaleString("en-IN")}</strong>
        <span>{check.annualAvoidableInr ? "₹830 × 12 months" : overlap ? "Two checks before you count it" : "Keep the current plan"}</span>
        <small>{choice === 0 ? check.annualAvoidableInr ? "If sharing costs nothing extra and one renewal ends, one payment remains." :
          overlap ? "Prism flagged a possible overlap. Review the space and ask both people." :
          "Prism did not confirm a match. Review the bills together." : check.memo}</small>
      </div>
      <div className="gx-bills">
        <p>{lines[choice]}</p>
        {overlap && <>
          <meter aria-label="Storage needed in GB" min={0} max={100} value={75}>75 of 100 GB</meter>
          <label><input type="checkbox" checked={safe} onChange={e=>confirm(e.target.checked)}/>75 GB fits and both backups are safe.</label>
          <label><input type="checkbox" checked={agreed} onChange={e=>agree(e.target.checked)}/>Both people agree to share.</label>
        </>}
      </div>
    </div>
    {overlap && <div className="gx-memo">
      <div><span className="gx-label">Family note · English</span><p>Our family pays for two storage plans. Can we share one plan instead? Before we change anything, please check the space and keep both copies safe.</p>
        <audio controls preload="none" aria-label="English backup reminder" src={english}/></div>
      <div><span className="gx-label">Content Studio · हिन्दी</span><p lang="hi">हम दो स्टोरेज प्लान्स लेते हैं। क्या एक ही शेयर कर लें? कुछ बदलने से पहले स्पेस देख लें और दोनों कॉपीज़ महफ़ूज़ रखें।</p>
        <audio controls preload="none" lang="hi" aria-label="Hindi backup reminder" src={hindi}/></div>
    </div>}
    <p className="gx-note">Prism checked the two paid plans. The other cases show why equal amounts alone prove little. No one is contacted and nothing is cancelled.</p>
    {choice === 0 && children}
  </section>;
}
