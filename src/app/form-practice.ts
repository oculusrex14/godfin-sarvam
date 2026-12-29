// Day 5 is a fixed exercise. It knows just three comparisons and four approved tool replies.
import receipts from "../../examples/day-5/form-plan.json";
import { checkedDraft, type Draft, type Preset } from "../lib/tax-plan";

type Options = {
  run?: (preset: Preset) => Promise<Draft>;
  allowed?: () => boolean;
  creditCheck?: () => void;
};
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const buttons = (key: string, label: string, active: boolean) =>
  `<button type="button" data-choice="${key}" aria-pressed="${active}">${label}</button>`;

// This comparison is a set of published outcomes, not a tax engine.
export function comparison(deposit: boolean, loan: boolean) {
  const oldTax = deposit && loan ? 80600 : deposit || loan ? 101400 : 124800;
  const newTax = 85800;
  return { oldTax, newTax, preferOld: oldTax < newTax, difference: Math.abs(oldTax-newTax) };
}

export function mountTaxWalk(root: HTMLElement, options: Options = {}) {
  let deposit: boolean | null = null, loan: boolean | null = null;
  let desktop = false, missing = false, generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const find = <T extends HTMLElement = HTMLButtonElement>(name: string) => root.querySelector<T>(name)!;
  function stop() { generation++; clearTimeout(timer); }
  function showQuestion(focus = false) {
    stop();
    const {oldTax, newTax, preferOld, difference} = comparison(!!deposit, !!loan);
    const completed = deposit !== null && loan !== null;
    const label = preferOld ? "Old" : "New";
    const confirmed = 350000 + (deposit ? 100000 : 0) + (loan ? 100000 : 0);
    const lined = (title:string,value:number,chosen:boolean) => `<div class="tw-price" data-lower="${chosen}">
      <span>${title} regime ${chosen ? "<i>Lower</i>" : ""}</span><strong>${money(value)}</strong></div>`;
    const question = deposit === null ? `
      <small>1 of 2 · Net Worth</small>
      <h3>Is this a tax-saving deposit?</h3>
      <p>GODFIN found ₹1,00,000 in your deposits. Check the certificate for this year.</p>
      <div class="tw-options">${buttons("deposit","Yes, five-year tax saver",false)}${buttons("regular","Regular FD",false)}</div>
      <p class="tw-fine">Your ₹50,000 employee PF leaves ₹1,00,000 under the shared investment limit.</p>`
      : loan === null ? `
      <small>2 of 2 · EV loan</small>
      <h3>When did the bank approve your loan?</h3>
      <p>The loan bought a fully electric car. Your bank shows ₹1,00,000 interest this year.</p>
      <div class="tw-options">${buttons("early","February 2023",false)}${buttons("late","April 2023",false)}</div>
      <p class="tw-fine">For this benefit, approval had to be between 1 April 2019 and 31 March 2023. Only interest counts.</p>
      <button type="button" class="tw-link" data-choice="restart">← Check the deposit</button>`
      : `<small>Both records checked</small>
      <h3>${label} costs ${money(difference)} less.</h3>
      <p>${deposit ? "The tax-saver qualifies." : "The regular FD adds nothing."} ${loan ? "The February loan qualifies for interest relief." : "April 2023 was too late for the loan benefit."}</p>
      <div class="tw-choices" aria-label="Practice layout">${buttons("browser","Browser",!desktop)}${buttons("desktop","Desktop",desktop)}</div>
      <label class="tw-row"><input type="checkbox" data-missing ${missing?"checked":""}>Try a missing tax credit</label>
      <div class="tw-options"><button class="tw-go" type="button" data-choice="start">Fill the ${label.toLowerCase()} regime draft →</button>
      ${options.run ? `<button type="button" data-choice="live">Run GLM-5.3 live</button>` : ""}</div>
      <p class="tw-fine">You sign in. GODFIN fills a practice form and stops before filing. ${options.run ? "Only the live request uses credits." : "Recorded Token Factory actions."}</p>
      <p class="tw-alert" role="alert"></p>`;
    root.innerHTML=`<div class="tw-wrap">
      <div class="tw-line"><small>GODFIN · AY 2026–27 · On-time example</small>
        <button type="button" data-choice="restart" class="tw-link">Start over ↺</button></div>
      <div class="tw-grid">
        <div class="tw-summary">
          <h2>Which regime costs less?</h2>
          <p>Two jobs. ₹14,25,000 in salary.</p>
          <div class="tw-pair" aria-live="polite">${lined("New",newTax,!preferOld)}${lined("Old",oldTax,preferOld)}</div>
          <p>They tie at about <b>₹5,25,000</b> in eligible tax breaks for this salary.</p>
          <div class="tw-total"><span>Old-regime breaks found</span><b>${money(confirmed)}</b></div>
          <div class="tw-meter" aria-hidden="true"><div style="width:${confirmed/6000}%"></div><i></i></div>
          <p class="tw-fine">₹3,00,000 rent allowance exemption + ₹50,000 employee PF${deposit ? " + ₹1,00,000 deposit" : ""}${loan ? " + ₹1,00,000 interest" : ""}.</p>
          <details><summary>What this assumes</summary><p class="tw-fine">Resident under 60. Salary only, FY 2025–26. A timely return with both regimes available. Each regime’s own standard deduction and 4% cess are already in the totals. The deposit is in your name, made this year. The EV loan is for personal use, from an eligible bank. All amounts are illustrative.</p></details>
        </div>
        <div class="tw-card" tabindex="-1" role="group" aria-label="Check the records">${question}
        ${completed ? `<div class="tw-edit"><button type="button" class="tw-link" data-choice="back">Change answers</button>
          <button type="button" class="tw-link" data-choice="flip">Try ${loan?"April":"February"} instead</button></div>` : ""}</div>
      </div>
    </div>`;
    if (focus) {
      const card=find(".tw-card");
      card.focus({preventScroll:true});
      if(card.getBoundingClientRect().top<100 || card.getBoundingClientRect().bottom>innerHeight-75)card.scrollIntoView({block:"center"});
    }
    const choice = (s:string,fn:()=>void) => {const b=find('[data-choice="'+s+'"]'); if (b)b.onclick=fn};
    choice("restart",()=>{deposit=null; loan=null; missing=false; showQuestion()});
    choice("deposit",()=>{deposit=true; showQuestion(true)});
    choice("regular",()=>{deposit=false; showQuestion(true)});
    choice("early",()=>{loan=true; showQuestion(true)});
    choice("late",()=>{loan=false; showQuestion(true)});
    choice("flip",()=>{loan=!loan; showQuestion(true)});
    choice("back",()=>{loan=null;deposit=null;showQuestion(true)});
    for (const k of ["desktop","browser"]) choice(k,()=>{
      desktop=k==="desktop";
      for (const mode of ["desktop","browser"])find('[data-choice="'+mode+'"]').setAttribute("aria-pressed",String(k===mode));
    });
    if (!completed)return;
    find<HTMLInputElement>("[data-missing]").onchange=e=>{missing=(e.target as HTMLInputElement).checked};
    const preset:Preset = preferOld ? (missing?"old-hold":"old") : missing?"new-hold":"new";
    async function fill(live:boolean) {
      const id=(preset.split("-")[0]+(missing?"-hold":"")) as Preset;
      const error=find(".tw-alert");
      if (live && !options.allowed?.()) {error.textContent="Approve the fixed example above first."; return;}
      stop();
      const request=generation;
      try{
        if(live) {
          for(const b of root.querySelectorAll<HTMLInputElement>("button:not([data-choice=restart]),input"))b.disabled=true;
          error.textContent="Waiting for Token Factory…";
        }
        const proposal=live ? await options.run!(id) : receipts[id].output.draft;
        if (request!==generation || !root.isConnected)return;
        if (live && !options.allowed?.())throw Error("Consent changed. No entries were made.");
        showForm(checkedDraft(id,proposal),live,difference);
      } catch {
        if(request!==generation)return;
        for(const b of root.querySelectorAll<HTMLInputElement>("button,input"))b.disabled=false;
        error.textContent="Couldn’t verify the proposed fields. The form is still empty.";
      }
    }
    choice("start",()=>void fill(false));
    choice("live",()=>void fill(true));
  }

  function showForm(draft: Draft, live: boolean, difference: number) {
    stop();
    const old=draft.optOut==="Y", hold=draft.stopAt==="hold";
    const selected=old?"Old":"New";
    const tax=old?80600:85800;
    const credit=draft.tdsA+draft.tdsB;
    const frame = desktop?"Desktop utility":"Browser";
    const input=(key:string,label:string) => `<label>${label}
      <input type="text" aria-label="${label}" data-field="${key}" readonly placeholder="—"></label>`;
    root.innerHTML=`<div class="tw-wrap">
      <div class="tw-line"><small>Token Factory · GLM-5.3 · ${live?"Live":"Recorded"} tool call</small>
        <button type="button" class="tw-link" data-return>← Back to comparison</button></div>
      <div class="tw-frame ${desktop?"tw-desktop":""}">
        <div class="tw-bar"><span aria-hidden="true">${desktop?"▣":"● ● ●"}</span>
          <span>${frame} · Practice return · AY 2026–27</span><b>Already signed in</b></div>
        <div class="tw-window">
          <div class="tw-menu" aria-label="Practice form">
            ${["Start","Income","Deductions","Tax paid","Review"].map((s,i)=>
               `<button type="button" data-page="${i}" tabindex="-1" aria-disabled="true">${s}</button>`).join("")}
          </div>
          <div class="tw-body">
            <div data-panel="0"><small>ITR-1 · Personal information</small>
              <h3>Opt out of the new regime?</h3>
              <div class="tw-radio">${["Yes · Use old","No · Use new"].map((s,i)=>
                `<label><input type="radio" aria-disabled="true" tabindex="-1" data-radio="${i===0?"Y":"N"}">${s}</label>`).join("")}</div>
              <p>Both choices are open in this on-time example.</p>
            </div>
            <div data-panel="1" hidden><small>Income · Two employers</small>
              <h3>Salary for the year</h3>
              <div class="tw-fields">${input("gross","Gross salary")}${old?input("hra","Rent allowance exemption"):""}</div>
              <p>₹8,55,000 + ₹5,70,000. The standard deduction applies once.</p>
            </div>
            <div data-panel="2" hidden><small>Deductions · ${selected} regime</small>
              <h3>${old?"Use the two records you checked.":"Leave the old deductions out."}</h3>
              ${old?`<div class="tw-fields">${input("savings","PF and deposit · 80C")}${input("evInterest","EV loan interest · 80EEB")}</div>
                <p>₹50,000 PF + ₹1,00,000 deposit. Interest only on the EV loan.</p>`:
                "<p>The deposit and EV interest don’t reduce tax in this regime.</p>"}
            </div>
            <div data-panel="3" hidden><small>Tax paid · Compare Form 16 and 26AS</small>
              <h3>Tax deducted from your pay</h3>
              <div class="tw-fields">${input("a","First employer")}${input("b","Second employer")}</div>
              <p>${hold?"The second ₹12,000 is on Form 16 alone. Leave it blank.":"Both employers’ credits match both documents."}</p>
            </div>
            ${hold ? "" : `<div data-panel="4" hidden><small>Preview · ${selected} regime</small>
              <h3>Check before you file.</h3>
              <div class="tw-totals"><div>Tax for the year<b>${money(tax)}</b></div>
                <div>Already paid<b>${money(credit)}</b></div>
                <div>Possible refund<b>${money(credit-tax)}</b></div></div>
              <p>${money(difference)} less tax than the other regime. Any refund comes from tax already paid.</p>
            </div>`}
          </div>
        </div>
        <svg class="tw-cursor" viewBox="0 0 30 34" aria-hidden="true"><path d="M2 2L27 17L15 19L10 31Z" stroke="#fff" stroke-linejoin="round" stroke-width="2.4" fill="#006452"/></svg>
      </div>
      <div class="tw-run">
        <span role="status" aria-live="polite" tabindex="-1">Starting with the regime you chose.</span>
        <div><button type="button" data-pause>Pause</button><button type="button" data-next>Next step →</button></div>
      </div>
      <div class="tw-finish" hidden></div>
      <p class="tw-fine">GODFIN controls only this practice form. You handle sign-in, review and filing yourself.</p>
    </div>`;
    const panel=find(".tw-frame"), pointer=find(".tw-cursor"), pause=find("[data-pause]"), next=find("[data-next]");
    const finish=find(".tw-finish"), status=find("[role=status]");
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let paused=reduced, index=0;
    const bringIntoView=()=>{
      const pos=panel.getBoundingClientRect();
      if (pos.top < 45 || pos.bottom > window.innerHeight-90)panel.scrollIntoView({block:"center"});
    };
    status.focus({preventScroll:true});
    bringIntoView();
    find("[data-return]").onclick=()=>showQuestion(true);
    const pages=root.querySelectorAll<HTMLButtonElement>("[data-page]");
    for (const button of pages) button.onclick=event=>{
      if(event.isTrusted)return;
      for (const other of pages)other.setAttribute("aria-current", other===button?"step":"false");
      for (const p of root.querySelectorAll<HTMLElement>("[data-panel]"))p.hidden=p.dataset.panel!==button.dataset.page;
    };
    pages[0].click();
    type Step = {target: HTMLElement; action:()=>void; label:string};
    const steps:Step[]=[];
    function section(n:number,label:string){
      steps.push({target:pages[n],action:()=>pages[n].click(),label});
    }
    function value(key:string,n:number,label:string) {
      const field=find<HTMLInputElement>('[data-field="'+key+'"]');
      steps.push({target:field,label,action:()=>{
        field.click();
        field.value=money(n);
        for(const kind of ["input","change"])field.dispatchEvent(new Event(kind,{bubbles:true}));
      }});
    }
    const radio=find<HTMLInputElement>('[data-radio="'+draft.optOut+'"]');
    for (const el of root.querySelectorAll<HTMLInputElement>("[data-radio]"))
      el.onclick=e=>{if(e.isTrusted)e.preventDefault()};
    steps.push({target:radio.parentElement!,action:()=>radio.click(),label:"Select the "+selected.toLowerCase()+" regime."});
    section(1,"Open income.");
    value("gross",draft.gross,"Add both salaries.");
    if(old)value("hra",draft.hra,"Enter the rent exemption.");
    section(2,old?"Open deductions.":"Skip the old-regime deductions.");
    if(old) {
      value("savings",draft.savings,"Combine PF and the deposit.");
      value("evInterest",draft.evInterest,"Enter only the EV interest.");
    }
    section(3,"Check what each employer paid.");
    value("a",draft.tdsA,"The first credit matches.");
    if(!hold) {
      value("b",draft.tdsB,"The second ₹12,000 matches too.");
      section(4,"Open the preview and stop.");
    }

    function end() {
      pointer.hidden=true;
      pause.hidden=true;
      next.hidden=true;
      status.textContent=hold?"Paused · One document is missing the ₹12,000 credit.":"Your turn · Nothing has been filed.";
      finish.hidden=false;
      finish.innerHTML=hold?`<p>Ask the second employer to check the tax statement. The amount stays out of the draft until it matches.</p>
        <button type="button" data-correct>Try with a corrected statement</button>
        ${options.creditCheck?'<button type="button" data-trace>Trace the ₹12,000 →</button>':""}`:
        `<details><summary>Review the entries</summary>
          <p>${selected} regime · Gross salary ${money(draft.gross)} · Standard deduction ${money(old?50000:75000)}</p>
          <p>${old?"Rent exemption ₹3,00,000 · PF & deposit ₹1,50,000 · EV interest ₹1,00,000":"No rent exemption, PF, deposit or EV deduction used."}</p>
          <p>Taxable salary ${money(old?825000:1350000)} · Tax includes 4% cess.</p>
          <p>Tax deducted ${money(draft.tdsA)} + ${money(draft.tdsB)} = ${money(credit)}. Estimated refund subject to verification.</p>
        </details>`;
      if(hold){
        find("[data-correct]").onclick=()=>{missing=false; showQuestion(true)};
        if(options.creditCheck)find("[data-trace]").onclick=options.creditCheck;
      }
      if (paused)status.focus({preventScroll:true});
    }
    function point(step:Step) {
      const box=panel.getBoundingClientRect(), rect=step.target.getBoundingClientRect();
      pointer.style.transform="translate("+(rect.left-box.left+rect.width*.61-3)+"px,"+
        (rect.top-box.top+rect.height*.54-2)+"px)";
      status.textContent=step.label;
    }
    function apply(step:Step) {
      step.action();
      if(!reduced && step.target.animate)step.target.animate(
        [{boxShadow:"0 0 0 0 #00977988"},{boxShadow:"0 0 0 8px #00977900"}],{duration:500});
      index++;
      if(index===steps.length)end();
      else if(!paused)timer=setTimeout(play,680);
    }
    function play(){
      point(steps[index]);
      timer=setTimeout(()=>apply(steps[index]),450);
    }
    function toggle(nowPaused:boolean){
      clearTimeout(timer);
      paused=nowPaused;
      pause.textContent=paused?"Resume":"Pause";
      pause.setAttribute("aria-label",paused?"Resume filling":"Pause filling");
      if(!paused)play();
    }
    pause.onclick=()=>toggle(!paused);
    next.onclick=()=>{
      toggle(true);
      const step=steps[index];
      point(step);
      apply(step);
    };
    toggle(paused);
  }
  showQuestion();
  return stop;
}
