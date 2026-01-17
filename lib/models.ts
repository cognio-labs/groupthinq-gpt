import { ModelOption } from "./types";

export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "openai/gpt-5-mini",
    label: "gpt-5.2-mini",
    vendor: "OpenAI",
    description: "Mapped to openai/gpt-5-mini (closest available)."
  },
  {
    id: "google/gemini-3-flash-preview",
    label: "gemini-3.0 flash",
    vendor: "Google",
    description: "Mapped to google/gemini-3-flash-preview."
  },
  {
    id: "google/gemini-3-pro-preview",
    label: "gemini 3 pro",
    vendor: "Google",
    description: "Mapped to google/gemini-3-pro-preview."
  },
  {
    id: "anthropic/claude-haiku-4.5",
    label: "claude haiku latest",
    vendor: "Anthropic",
    description: "Mapped to anthropic/claude-haiku-4.5."
  },
  {
    id: "anthropic/claude-sonnet-4.5",
    label: "claude sonnet 4.5",
    vendor: "Anthropic",
    description: "Balanced depth and speed for preference narratives."
  },
  {
    id: "openai/gpt-5.2",
    label: "gpt 5.2",
    vendor: "OpenAI",
    description: "Premium depth for high-fidelity agent reasoning."
  },
  {
    id: "z-ai/glm-4.7",
    label: "glm 4.7",
    vendor: "GLM",
    description: "Strong multilingual coverage and diverse agent voice."
  },
  {
    id: "moonshotai/kimi-k2",
    label: "kimi k2",
    vendor: "Kimi",
    description: "Fast conversational model for varied personas."
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    label: "llama 70 b",
    vendor: "Meta",
    description: "Mapped to meta-llama/llama-3.3-70b-instruct."
  },
  {
    id: "x-ai/grok-4-fast",
    label: "grok 4 fast",
    vendor: "xAI",
    description: "Sharp tone and strong diversity in phrasing."
  }
];

export const defaultModelAllocations = (totalAgents: number) => {
  const base = Math.floor(totalAgents / MODEL_OPTIONS.length);
  let remaining = totalAgents - base * MODEL_OPTIONS.length;

  return MODEL_OPTIONS.map((model) => {
    const add = remaining > 0 ? 1 : 0;
    remaining -= add;
    return { id: model.id, count: base + add };
  });
};

export const getModelLabel = (id: string) =>
  MODEL_OPTIONS.find((model) => model.id === id)?.label ?? id;
