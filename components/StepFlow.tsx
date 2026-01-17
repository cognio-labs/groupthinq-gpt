const steps = [
  "Demographic + agent count",
  "Agent personality synthesis",
  "Big Five assignment",
  "Simulated history generation",
  "Synthetic agent population",
  "Semantic similarity ranking",
  "Item evaluation per agent",
  "Individual rating generation",
  "Result synthesizer engine",
  "Data aggregation + stats",
  "Insight generation",
  "Final preference output"
];

export const StepFlow = () => (
  <div className="flowList">
    {steps.map((step, index) => (
      <div key={step} className="flowStep">
        <div className="flowDot">{index + 1}</div>
        <div>{step}</div>
      </div>
    ))}
  </div>
);
