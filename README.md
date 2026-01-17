# GroupthinQ

GroupthinQ is a synthetic preference simulation system that predicts how real demographics might respond to products, content, or tweets by combining personality-driven agents with a Semantic Similarity Rating (SSR) pipeline inspired by the LM Agent paper.

## Core Goal

Simulate human preference at scale by:
- Building a synthetic demographic population grounded in real OCEAN distributions.
- Having agents respond to a stimulus (text, tweet, or image).
- Converting free-text responses into Likert ratings using SSR anchors.
- Aggregating results into interpretable demographic insights.

## Architecture (Actual Implementation)

The app implements the three-engine flow in the project vision:

1) Agent Personality Synthesis Engine
- Samples OCEAN traits from real demographic priors.
- Generates agent traits and a short history narrative.
- Assigns each agent to a chosen LLM model allocation.

2) Semantic Similarity Rating (SSR) Engine
- Agents generate a free-text intent response (via OpenRouter or deterministic fallback).
- The response is embedded and compared to 6 anchor statement sets on a 5-point scale.
- Cosine similarities are adjusted by subtracting the minimum similarity per anchor set.
- Similarities are normalized into a probability mass function (pmf).
- Final ratings are sampled (and expected values retained) from the averaged pmf.

3) Result Synthesizer Engine
- Aggregates per-agent ratings into distribution, mean, median, std.
- Computes trait correlations against ratings.
- Produces a final report explaining how the score was derived.

Key implementation files:
- UI: `app/page.tsx`
- SSR + aggregation: `app/api/simulate/route.ts`
- Agent generation: `lib/agents.ts`
- SSR utilities + anchors: `lib/ssr.ts`
- Report builder: `lib/report.ts`

## Dataset Used

Demographic priors are derived from the OpenPsychometrics BIG5 dataset (2012):
- URL: https://openpsychometrics.org/_rawdata/BIG5.zip
- Size: 19,719 responses
- Instrument: 50-item IPIP Big Five, Likert 1-5
- Reverse-coded items are applied before scoring.
- Trait scores are normalized to 0-1.

Dataset details and computed priors live in:
- `data/big5-demographics.json`
- `data/big5-notes.md`

Current demographic segments in the UI:
- US Gen Z (18-25)
- US Adults (26-40)
- India Young Adults (18-35)
- UK Adults (25-40)
- Canada Adults (25-40)

## App Flow

1) Select a demographic (with real OCEAN distributions).
2) Choose agent count.
3) Choose stimulus type (product, tweet, or image).
4) Allocate how many agents use each model.
5) Run simulation.
6) Explore output metrics, distribution, hoverable agents, and final report.

## How to Run

1) Install dependencies:

```bash
npm install
```

2) Configure `.env`:

```bash
OPENROUTER_API_KEY=your_key_here
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_EMBEDDING_MODEL=
OPENROUTER_VISION_MODEL=openai/gpt-4o-mini
```

- `OPENROUTER_EMBEDDING_MODEL` is optional. If not set, a local hash-based fallback embedding is used.

3) Start the app:

```bash
npm run dev
```

Open http://localhost:3000

## Notes on Model Mapping

Requested models are mapped to the closest OpenRouter IDs in `lib/models.ts`. Some naming differences exist between user-friendly labels and actual OpenRouter IDs.
