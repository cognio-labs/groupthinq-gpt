import { DEMOGRAPHICS, getDemographic } from "@/lib/demographics";
import { generateAgents } from "@/lib/agents";
import { buildReport } from "@/lib/report";
import {
  ANCHOR_SETS,
  buildPmf,
  cosineSimilarity,
  expectedFromPmf,
  sampleFromPmf
} from "@/lib/ssr";
import { buildInsights } from "@/lib/insights";
import { SimulationInput, SimulationResult } from "@/lib/types";

const OPENROUTER_BASE_URL =
  process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const EMBEDDING_MODEL = process.env.OPENROUTER_EMBEDDING_MODEL;
const VISION_MODEL =
  process.env.OPENROUTER_VISION_MODEL ?? "openai/gpt-4o-mini";

const hashEmbedding = (text: string, dims = 256) => {
  const vector = new Array(dims).fill(0);
  const tokens = text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  for (const token of tokens) {
    let hash = 0;
    for (let i = 0; i < token.length; i += 1) {
      hash = (hash << 5) - hash + token.charCodeAt(i);
      hash |= 0;
    }
    const index = Math.abs(hash) % dims;
    vector[index] += 1;
  }
  return vector;
};

const fetchOpenRouter = async (path: string, payload: unknown) => {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set.");
  }
  const response = await fetch(`${OPENROUTER_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "GroupthinQ"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter error: ${response.status} ${errorText}`);
  }

  return response.json();
};

const getEmbedding = async (text: string) => {
  if (!OPENROUTER_API_KEY || !EMBEDDING_MODEL) {
    return hashEmbedding(text);
  }

  const payload = {
    model: EMBEDDING_MODEL,
    input: text
  };
  const data = await fetchOpenRouter("/embeddings", payload);
  const embedding = data?.data?.[0]?.embedding;
  if (!embedding) {
    return hashEmbedding(text);
  }
  return embedding as number[];
};

const normalizeStimulus = async (input: SimulationInput) => {
  if (input.stimulusType === "tweet") {
    return input.tweetText ?? "";
  }
  if (input.stimulusType === "image") {
    if (!input.imageDataUrl) return "(image provided, no caption)";
    if (!OPENROUTER_API_KEY) {
      return "(image provided; caption requires OPENROUTER_API_KEY)";
    }
    const payload = {
      model: VISION_MODEL,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Describe this product image for preference evaluation in 1-2 sentences."
            },
            {
              type: "image_url",
              image_url: { url: input.imageDataUrl }
            }
          ]
        }
      ]
    };
    const data = await fetchOpenRouter("/chat/completions", payload);
    return data?.choices?.[0]?.message?.content ??
      "(image description unavailable)";
  }
  return input.stimulusText ?? "";
};

const buildSyntheticResponse = (
  agent: { traits: string[] },
  stimulus: string
) => {
  const trimmedStimulus = stimulus.slice(0, 220);
  const traitText = agent.traits.join(" ");
  return `Given my preferences, I feel this is ${traitText.includes("skeptical") ? "not fully convincing" : "fairly appealing"}. The concept feels aligned with ${trimmedStimulus || "the idea"}, and I would ${traitText.includes("structured") ? "consider it carefully" : "decide quickly"}.`;
};

const chunk = <T,>(items: T[], size: number) => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

const generateResponsesWithModel = async (
  model: string,
  agents: { id: string; history: string; traits: string[] }[],
  stimulus: string
) => {
  const prompt = {
    model,
    messages: [
      {
        role: "system",
        content:
          "You are simulating consumer purchase intent. For each agent, write 1 concise sentence describing their intent about the stimulus. Return JSON only."
      },
      {
        role: "user",
        content: `Stimulus:\n${stimulus}\n\nAgents:\n${JSON.stringify(agents, null, 2)}\n\nReturn JSON array with objects {id, response}.`
      }
    ]
  };

  const data = await fetchOpenRouter("/chat/completions", prompt);
  const content = data?.choices?.[0]?.message?.content ?? "[]";
  try {
    return JSON.parse(content) as { id: string; response: string }[];
  } catch (error) {
    return [];
  }
};

const pearson = (xs: number[], ys: number[]) => {
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY) || 1;
  return num / denom;
};

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
};

export async function POST(request: Request) {
  const input = (await request.json()) as SimulationInput;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      const run = async () => {
        try {
          send({ type: "stage", message: "Booting simulation" });
          const demographic = getDemographic(input.demographicId);
          send({
            type: "stage",
            message: `Loaded demographic: ${demographic.label}`
          });

          const seed = input.seed ?? Date.now();
          send({ type: "stage", message: "Synthesizing agent population" });
          const agents = generateAgents(
            demographic,
            input.agentCount,
            input.modelAllocations,
            seed
          );

          send({ type: "stage", message: "Normalizing stimulus" });
          const stimulus = await normalizeStimulus(input);
          send({ type: "stimulus", stimulus });

          const responseMap = new Map<string, string>();
          if (input.useLlmResponses && OPENROUTER_API_KEY) {
            const agentsByModel = agents.reduce((acc, agent) => {
              acc[agent.model] = acc[agent.model] ?? [];
              acc[agent.model].push(agent);
              return acc;
            }, {} as Record<string, typeof agents>);

            for (const [model, modelAgents] of Object.entries(agentsByModel)) {
              send({
                type: "stage",
                message: `Generating responses with ${model} (${modelAgents.length} agents)`
              });
              const chunks = chunk(modelAgents, 12);
              for (const slice of chunks) {
                const payload = slice.map((agent) => ({
                  id: agent.id,
                  history: agent.history,
                  traits: agent.traits
                }));
                try {
                  const responses = await generateResponsesWithModel(
                    model,
                    payload,
                    stimulus
                  );
                  responses.forEach((item) => {
                    responseMap.set(item.id, item.response);
                  });
                } catch (error) {
                  // fallback to synthetic responses
                }
              }
            }
          } else if (input.useLlmResponses && !OPENROUTER_API_KEY) {
            send({
              type: "stage",
              message: "LLM responses skipped (missing OPENROUTER_API_KEY)"
            });
          }

          send({ type: "stage", message: "Preparing anchor embeddings" });
          const anchorEmbeddingsCache: number[][][] = [];
          for (const anchorSet of ANCHOR_SETS) {
            const embeddings = await Promise.all(
              anchorSet.map((statement) => getEmbedding(statement))
            );
            anchorEmbeddingsCache.push(embeddings);
          }

          send({ type: "stage", message: "Scoring agents with SSR" });
          const rng = (() => {
            let t = seed;
            return () => {
              t += 0x6d2b79f5;
              let r = t;
              r = Math.imul(r ^ (r >>> 15), r | 1);
              r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
              return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
            };
          })();

          const scores: number[] = [];
          const distribution = [0, 0, 0, 0, 0];
          let sum = 0;
          let highIntentCount = 0;
          const total = agents.length;
          const step = Math.max(1, Math.floor(total / 20));

          for (let i = 0; i < agents.length; i += 1) {
            const agent = agents[i];
            const fallbackResponse = buildSyntheticResponse(agent, stimulus);
            const responseText = responseMap.get(agent.id) ?? fallbackResponse;
            const responseEmbedding = await getEmbedding(responseText);

            const pmfs = anchorEmbeddingsCache.map((anchorEmbeddings) => {
              const sims = anchorEmbeddings.map((anchor) =>
                cosineSimilarity(responseEmbedding, anchor)
              );
              return buildPmf(sims, { temperature: 0.9, epsilon: 0.01 });
            });

            const avgPmf = pmfs[0].map(
              (_, idx) =>
                pmfs.reduce((sumP, pmf) => sumP + pmf[idx], 0) / pmfs.length
            );

            const expected = expectedFromPmf(avgPmf);
            const rating = sampleFromPmf(avgPmf, rng);

            agent.response = responseText;
            agent.expectedScore = expected;
            agent.score = rating;

            scores.push(rating);
            sum += rating;
            distribution[rating - 1] += 1;
            if (rating >= 4) highIntentCount += 1;

            const processed = i + 1;
            if (processed % step === 0 || processed === total) {
              const percent = Math.round((processed / total) * 100);
              send({ type: "progress", percent, processed, total });
              send({
                type: "partial",
                summary: {
                  mean: sum / processed,
                  highIntentPct: highIntentCount / processed,
                  processed
                }
              });
            }
          }

          send({ type: "stage", message: "Synthesizing results" });
          const mean = sum / scores.length;
          const med = median(scores);
          const variance =
            scores.reduce((acc, score) => acc + Math.pow(score - mean, 2), 0) /
            scores.length;
          const std = Math.sqrt(variance);
          const highIntent = highIntentCount / scores.length;

          const correlations = (
            [
              ["o", "Openness"],
              ["c", "Conscientiousness"],
              ["e", "Extraversion"],
              ["a", "Agreeableness"],
              ["n", "Neuroticism"]
            ] as const
          ).map(([trait]) => ({
            trait,
            correlation: pearson(
              agents.map((agent) => agent.ocean[trait]),
              scores
            )
          }));

          const modelBreakdown = Object.entries(
            agents.reduce((acc, agent) => {
              const entry = acc[agent.model] ?? { sum: 0, count: 0 };
              entry.sum += agent.score;
              entry.count += 1;
              acc[agent.model] = entry;
              return acc;
            }, {} as Record<string, { sum: number; count: number }>)
          ).map(([model, stats]) => ({
            model,
            count: stats.count,
            mean: stats.sum / stats.count
          }));

          const insights = buildInsights(agents);
          const result: SimulationResult = {
            summary: {
              mean,
              median: med,
              std,
              highIntentPct: highIntent,
              responseCount: scores.length
            },
            distribution,
            correlations,
            modelBreakdown,
            agents,
            insights,
            report: "",
            anchorSetsUsed: ANCHOR_SETS.length
          };

          result.report = buildReport(demographic, input, result);

          send({
            type: "result",
            result: {
              ...result,
              demographicsAvailable: DEMOGRAPHICS.map((demo) => ({
                id: demo.id,
                label: demo.label
              })),
              stimulusUsed: stimulus
            }
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unknown error";
          send({ type: "error", message });
        } finally {
          controller.close();
        }
      };

      void run();
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache"
    }
  });
}
