import { Demographic, Agent, Ocean } from "./types";

const FIRST_NAMES = [
  "Aanya",
  "Mateo",
  "Priya",
  "Noah",
  "Lina",
  "Arjun",
  "Sofia",
  "Ethan",
  "Zara",
  "Lucas",
  "Isha",
  "Ravi",
  "Maya",
  "Hugo",
  "Kiran",
  "Ada",
  "Leo",
  "Nia",
  "Samir",
  "Chloe"
];

const ROLES = [
  "Founder",
  "Product Manager",
  "Designer",
  "Student",
  "Analyst",
  "Marketing Lead",
  "Engineer",
  "Researcher",
  "Creator",
  "Operator"
];

const LIKE_CLUSTERS = [
  "efficient tools",
  "authentic storytelling",
  "elegant minimalism",
  "practical upgrades",
  "community-driven brands",
  "bold aesthetics",
  "human-centered tech"
];

const DISLIKE_CLUSTERS = [
  "overly aggressive sales",
  "cluttered interfaces",
  "generic messaging",
  "flashy gimmicks",
  "excessive jargon"
];

const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const randomNormal = (rng: () => number) => {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));

const sampleTrait = (mean: number, sd: number, rng: () => number) =>
  clamp(mean + sd * randomNormal(rng));

const sampleOcean = (stats: Demographic["stats"], rng: () => number): Ocean => ({
  o: sampleTrait(stats.mean.o, stats.sd.o, rng),
  c: sampleTrait(stats.mean.c, stats.sd.c, rng),
  e: sampleTrait(stats.mean.e, stats.sd.e, rng),
  a: sampleTrait(stats.mean.a, stats.sd.a, rng),
  n: sampleTrait(stats.mean.n, stats.sd.n, rng)
});

const pick = <T,>(items: T[], rng: () => number) =>
  items[Math.floor(rng() * items.length)];

const traitLabel = (value: number, high: string, low: string) =>
  value >= 0.6 ? high : value <= 0.4 ? low : "balanced";

const buildTraits = (ocean: Ocean) => {
  const traits = [
    traitLabel(ocean.o, "exploratory", "grounded"),
    traitLabel(ocean.c, "structured", "spontaneous"),
    traitLabel(ocean.e, "outgoing", "reserved"),
    traitLabel(ocean.a, "collaborative", "skeptical"),
    traitLabel(ocean.n, "sensitive", "steady")
  ];
  return [...new Set(traits.filter((trait) => trait !== "balanced"))];
};

const buildHistory = (
  name: string,
  demographic: Demographic,
  ocean: Ocean,
  rng: () => number
) => {
  const role = pick(ROLES, rng);
  const likes = pick(LIKE_CLUSTERS, rng);
  const dislikes = pick(DISLIKE_CLUSTERS, rng);
  const energy = ocean.e > 0.6 ? "social" : ocean.e < 0.4 ? "quiet" : "adaptive";
  const decision = ocean.c > 0.6 ? "methodical" : "fast-moving";
  const curiosity = ocean.o > 0.6 ? "curious" : "selective";

  return `${name} is a ${role} in the ${demographic.label} segment. They are ${curiosity}, ${decision}, and tend to be ${energy} in group settings. They gravitate toward ${likes} and usually avoid ${dislikes}. Currently they are looking for products that feel trustworthy, useful, and aligned with their daily routines.`;
};

export const generateAgents = (
  demographic: Demographic,
  count: number,
  modelAllocations: { id: string; count: number }[],
  seed = Date.now()
): Agent[] => {
  const rng = mulberry32(seed);
  const modelPool: string[] = [];
  modelAllocations.forEach((allocation) => {
    for (let i = 0; i < allocation.count; i += 1) {
      modelPool.push(allocation.id);
    }
  });

  while (modelPool.length < count) {
    modelPool.push(modelAllocations[0]?.id ?? "gpt-5.2-mini");
  }

  const agents: Agent[] = [];

  for (let i = 0; i < count; i += 1) {
    const ocean = sampleOcean(demographic.stats, rng);
    const name = `${pick(FIRST_NAMES, rng)} ${i + 1}`;
    const traits = buildTraits(ocean);
    const history = buildHistory(name, demographic, ocean, rng);
    const model = modelPool[i];

    agents.push({
      id: `agent-${i + 1}`,
      name,
      demographicId: demographic.id,
      ocean,
      traits,
      history,
      model,
      response: "",
      score: 0,
      expectedScore: 0
    });
  }

  return agents;
};
