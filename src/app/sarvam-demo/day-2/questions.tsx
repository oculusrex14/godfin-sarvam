"use client";

import { useState } from "react";
import answers from "../../../../examples/day-2/answers.json";

const groups = [
  ["advisor", "Advisor"],
  ["companion", "Companion"],
  ["subscriptions", "Subscriptions"],
];

export default function Questions() {
  const [selected, select] = useState(answers[0]);
  const rows = answers.filter(item => item.workflow === selected.workflow);

  return (
    <div className="replay">
      <div className="replay-switch" role="group" aria-label="Choose a workflow">
        {groups.map(([id, name]) => (
          <button type="button" key={id} aria-pressed={id === selected.workflow}
            onClick={() => select(answers.find(item => item.workflow === id)!)}>
            {name}
          </button>
        ))}
      </div>
      <div className="replay-body">
        <div className="replay-list" role="group" aria-label="Pick a question">
          {rows.map(item =>
            <button type="button" key={item.id} aria-pressed={selected.id === item.id}
              onClick={() => select(item)}>{item.question}</button>)}
        </div>
        <div className="replay-answer" aria-live="polite" aria-atomic="true">
          <span className="checkpoint-kicker">{selected.model}</span>
          <p>{selected.answer}</p>
          <p><strong>Next step</strong><br />{selected.next_step}</p>
          <details key={selected.id}>
            <summary>Check the figures</summary>
            <dl>{selected.evidence.map(({label, value}) =>
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </details>
        </div>
      </div>
    </div>
  );
}
