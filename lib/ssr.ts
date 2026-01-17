import { Ocean } from "./types";

export const ANCHOR_SETS: string[][] = [
  [
    "I would never buy this product.",
    "I am unlikely to buy this product.",
    "I'm unsure; I might or might not buy it.",
    "I would probably buy this product.",
    "I would definitely buy this product."
  ],
  [
    "This does not interest me at all.",
    "This is not very appealing to me.",
    "I'm neutral about this.",
    "This is appealing to me.",
    "This is extremely appealing to me."
  ],
  [
    "I would pass on this entirely.",
    "I would most likely skip this.",
    "I'm on the fence about this.",
    "I would consider buying this.",
    "I would choose this without hesitation."
  ],
  [
    "Purchasing this feels very unlikely.",
    "Purchasing this feels somewhat unlikely.",
    "Purchasing this feels neither likely nor unlikely.",
    "Purchasing this feels somewhat likely.",
    "Purchasing this feels very likely."
  ],
  [
    "This doesn't fit my needs at all.",
    "This doesn't fit me very well.",
    "This feels like an average fit.",
    "This fits me quite well.",
    "This fits me perfectly."
  ],
  [
    "I have no intent to buy this.",
    "My intent to buy is low.",
    "My intent to buy is uncertain.",
    "My intent to buy is moderate.",
    "My intent to buy is strong."
  ]
];

export const cosineSimilarity = (a: number[], b: number[]) => {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
};

export const buildPmf = (
  similarities: number[],
  options?: { temperature?: number; epsilon?: number }
) => {
  const min = Math.min(...similarities);
  const epsilon = options?.epsilon ?? 0.01;
  const temperature = options?.temperature ?? 0.9;
  const adjusted = similarities.map((value) => Math.max(0, value - min + epsilon));
  const powered = adjusted.map((value) => Math.pow(value, temperature));
  const total = powered.reduce((sum, value) => sum + value, 0) || 1;
  return powered.map((value) => value / total);
};

export const expectedFromPmf = (pmf: number[]) =>
  pmf.reduce((sum, value, index) => sum + value * (index + 1), 0);

export const sampleFromPmf = (pmf: number[], rng: () => number) => {
  const roll = rng();
  let acc = 0;
  for (let i = 0; i < pmf.length; i += 1) {
    acc += pmf[i];
    if (roll <= acc) return i + 1;
  }
  return pmf.length;
};

export const explainTraits = (ocean: Ocean) => {
  const signals = [];
  if (ocean.o >= 0.65) signals.push("high openness");
  if (ocean.c >= 0.65) signals.push("high conscientiousness");
  if (ocean.e >= 0.65) signals.push("high extraversion");
  if (ocean.a >= 0.65) signals.push("high agreeableness");
  if (ocean.n >= 0.65) signals.push("high neuroticism");
  if (signals.length === 0) signals.push("balanced traits");
  return signals.join(", ");
};
