import { Demographic, SimulationResult, SimulationInput } from "./types";
import { getModelLabel } from "./models";

export const buildReport = (
  demographic: Demographic,
  input: SimulationInput,
  result: SimulationResult
) => {
  const modelLines = input.modelAllocations
    .filter((allocation) => allocation.count > 0)
    .map(
      (allocation) =>
        `${getModelLabel(allocation.id)}: ${allocation.count} agents`
    )
    .join("\n");

  const traitLines = result.correlations
    .map(
      (item) =>
        `${item.trait.toUpperCase()}: ${item.correlation >= 0 ? "+" : ""}${item.correlation.toFixed(2)}`
    )
    .join("\n");

  return `Simulation Report

Inputs
- Demographic: ${demographic.label}
- Demographic filters: ${demographic.filters}
- Trait prior sample size: ${demographic.sampleSize}
- Agent count: ${input.agentCount}
- Stimulus type: ${input.stimulusType}
- Model allocations:\n${modelLines || "(none)"}
- Trait distribution source: ${demographic.source}

Agent Personality Synthesis
- Agents were sampled using the demographic OCEAN mean/SD priors.
- Each agent was assigned a profile, a history narrative, and preference traits.
- This preserves the demographic-level distribution while keeping individuals realistic.

Semantic Similarity Rating (SSR)
- Each agent produced a short free-text purchase intent response based on their profile and the stimulus.
- The response was embedded and compared against 6 anchor statement sets on a 5-point Likert scale.
- Cosine similarities were adjusted by subtracting the minimum similarity per anchor set,
  then normalized into a probability mass function (pmf) for ratings 1-5.
- Final agent ratings were sampled from the averaged pmf across the 6 anchor sets.

Aggregation & Insight Generation
- Mean rating: ${result.summary.mean.toFixed(2)}
- Median rating: ${result.summary.median.toFixed(2)}
- Std deviation: ${result.summary.std.toFixed(2)}
- High intent (rating >= 4): ${(result.summary.highIntentPct * 100).toFixed(1)}%
- Trait correlations with rating:\n${traitLines}

Qualitative Consensus
- Summary: ${result.insights.summary}
- Positive themes: ${result.insights.positiveThemes.join(", ") || "n/a"}
- Negative themes: ${result.insights.negativeThemes.join(", ") || "n/a"}
- Representative praise: ${result.insights.representativePraise ?? "n/a"}
- Representative complaint: ${result.insights.representativeComplaint ?? "n/a"}
- Recommendations: ${result.insights.recommendations.join(" ") || "n/a"}

Interpretation
- Higher mean scores indicate stronger demographic preference.
- Trait correlations indicate which personality dimensions drive or suppress intent.
- Use segment differences to refine messaging, positioning, and creative choices.`;
};
