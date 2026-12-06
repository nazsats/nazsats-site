"use client";

import { useState } from "react";
import Globe from "./Globe";

const workflows = [
  {
    label: "LLM pipeline",
    stages: ["Retrieve context", "Run the model", "Check output"],
    description: "Ground the answer in approved sources, then check the model’s response.",
  },
  {
    label: "Security",
    stages: ["Verify identity", "Scope access", "Protect data"],
    description: "Check who is asking, what they can access and how sensitive data is handled.",
  },
  {
    label: "Post-quantum",
    stages: ["Map cryptography", "Test compatibility", "Plan migration"],
    description: "Identify affected systems and test alternatives before changing production.",
  },
] as const;

export default function CompanySystemView() {
  const [active, setActive] = useState(0);
  const workflow = workflows[active];

  return (
    <figure className="company-system">
      <figcaption className="company-system-heading">
        <span><i aria-hidden="true" /> Reference workflow</span>
        <span className="company-redaction" aria-hidden="true" />
      </figcaption>
      <div className="company-system-orbit" aria-hidden="true">
        <div className="company-system-reticle" />
        <div className="company-system-globe"><Globe /></div>
      </div>
      <div className="company-system-controls">
        <div className="company-system-options" role="group" aria-label="Choose a reference workflow">
          {workflows.map(({ label }, index) => (
            <button
              key={label}
              type="button"
              aria-controls="company-workflow-stages"
              aria-pressed={index === active}
              onClick={() => setActive(index)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="company-system-detail" id="company-workflow-stages" aria-live="polite">
          <ol key={workflow.label} className="company-system-stages">
            {workflow.stages.map((stage) => <li key={stage}>{stage}</li>)}
          </ol>
          <p>{workflow.description}</p>
        </div>
      </div>
    </figure>
  );
}
