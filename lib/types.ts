export type Ocean = {
  o: number;
  c: number;
  e: number;
  a: number;
  n: number;
};

export type OceanStats = {
  mean: Ocean;
  sd: Ocean;
};

export type Demographic = {
  id: string;
  label: string;
  description: string;
  source: string;
  sampleSize: number;
  filters: string;
  stats: OceanStats;
};

export type ModelOption = {
  id: string;
  label: string;
  vendor: string;
  description: string;
};

export type ModelAllocation = {
  id: string;
  count: number;
};

export type Agent = {
  id: string;
  name: string;
  demographicId: string;
  ocean: Ocean;
  traits: string[];
  history: string;
  model: string;
  response: string;
  score: number;
  expectedScore: number;
};

export type SimulationInput = {
  demographicId: string;
  agentCount: number;
  stimulusType: "product" | "tweet" | "image";
  stimulusText?: string;
  tweetText?: string;
  imageDataUrl?: string | null;
  modelAllocations: ModelAllocation[];
  seed?: number;
  useLlmResponses?: boolean;
};

export type SimulationSummary = {
  mean: number;
  median: number;
  std: number;
  highIntentPct: number;
  responseCount: number;
};

export type SimulationInsights = {
  sentiment: { positivePct: number; neutralPct: number; negativePct: number };
  positiveThemes: string[];
  negativeThemes: string[];
  representativePraise: string | null;
  representativeComplaint: string | null;
  recommendations: string[];
  summary: string;
};

export type TraitCorrelation = {
  trait: keyof Ocean;
  correlation: number;
};

export type SimulationResult = {
  summary: SimulationSummary;
  distribution: number[];
  correlations: TraitCorrelation[];
  modelBreakdown: { model: string; count: number; mean: number }[];
  agents: Agent[];
  insights: SimulationInsights;
  report: string;
  anchorSetsUsed: number;
};
