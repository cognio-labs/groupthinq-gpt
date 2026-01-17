import { Agent } from "./types";

const STOP_WORDS = new Set([
  "the",
  "and",
  "with",
  "this",
  "that",
  "from",
  "they",
  "their",
  "would",
  "about",
  "feel",
  "feelings",
  "very",
  "really",
  "into",
  "just",
  "been",
  "were",
  "have",
  "has",
  "had",
  "like",
  "good",
  "great",
  "not",
  "but",
  "for",
  "are",
  "was",
  "too",
  "also",
  "its",
  "our",
  "your",
  "them",
  "out",
  "will",
  "would",
  "could",
  "should",
  "very",
  "more",
  "most",
  "some",
  "any",
  "much",
  "want",
  "need",
  "mean",
  "overall",
  "likely",
  "unlikely",
  "buy",
  "purchase",
  "intent",
  "product",
  "concept",
  "tweet",
  "image"
]);

const tokenize = (text: string) =>
  text.toLowerCase().match(/[a-z0-9']+/g) ?? [];

const extractThemes = (responses: string[], limit = 6) => {
  const counts = new Map<string, number>();
  responses.forEach((response) => {
    tokenize(response).forEach((token) => {
      if (token.length < 3 || STOP_WORDS.has(token)) return;
      counts.set(token, (counts.get(token) ?? 0) + 1);
    });
  });

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([token]) => token);
};

const recommendationFromThemes = (negativeThemes: string[]) => {
  const recs: string[] = [];
  const has = (tokens: string[]) => tokens.some((token) => negativeThemes.includes(token));

  if (has(["price", "pricing", "expensive", "cost"])) {
    recs.push("Clarify pricing and reinforce value or offer a tiered option.");
  }
  if (has(["confusing", "unclear", "complex", "overwhelming"])) {
    recs.push("Simplify the message and highlight one primary benefit.");
  }
  if (has(["generic", "boring", "bland", "ordinary"])) {
    recs.push("Differentiate with sharper positioning or a bolder hook.");
  }
  if (has(["trust", "spam", "salesy", "advertised"])) {
    recs.push("Reduce overt sales tone and add proof or credibility cues.");
  }
  if (has(["quality", "reliable", "durable", "cheap"])) {
    recs.push("Strengthen quality signals or add guarantees.");
  }
  if (has(["feature", "missing", "limited"])) {
    recs.push("Call out key features or expand the feature set.");
  }

  if (!recs.length) {
    recs.push("Refine the message to address the main points of hesitation.");
  }

  return recs;
};

export const buildInsights = (agents: Agent[]) => {
  if (!agents.length) {
    return {
      sentiment: { positivePct: 0, neutralPct: 0, negativePct: 0 },
      positiveThemes: [],
      negativeThemes: [],
      representativePraise: null,
      representativeComplaint: null,
      recommendations: ["Collect more responses to generate insights."],
      summary: "Insufficient responses to determine consensus sentiment."
    };
  }

  const positives = agents.filter((agent) => agent.score >= 4);
  const negatives = agents.filter((agent) => agent.score <= 2);
  const neutrals = agents.filter((agent) => agent.score === 3);

  const positiveThemes = extractThemes(
    positives.map((agent) => agent.response),
    6
  );
  const negativeThemes = extractThemes(
    negatives.map((agent) => agent.response),
    6
  );

  const recommendations = recommendationFromThemes(negativeThemes);

  const positivePct = positives.length / agents.length;
  const negativePct = negatives.length / agents.length;
  const neutralPct = neutrals.length / agents.length;

  const dominant =
    positivePct >= negativePct
      ? "positive"
      : negativePct > positivePct
        ? "negative"
        : "mixed";

  const summary = `Consensus is ${dominant}: ${(positivePct * 100).toFixed(1)}% positive, ${(neutralPct * 100).toFixed(1)}% neutral, ${(negativePct * 100).toFixed(1)}% negative. Top positives mention ${positiveThemes.join(", ") || "few repeated themes"}. Top concerns focus on ${negativeThemes.join(", ") || "few repeated themes"}.`;

  return {
    sentiment: { positivePct, neutralPct, negativePct },
    positiveThemes,
    negativeThemes,
    representativePraise: positives[0]?.response ?? null,
    representativeComplaint: negatives[0]?.response ?? null,
    recommendations,
    summary
  };
};
