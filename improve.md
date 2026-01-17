# Potential Improvements

This document lists improvements to make GroupthinQ production grade, improve scientific fidelity, and reduce LLM costs.

## Production-Grade Architecture

- Background job queue for simulations
  - Offload large runs to a queue (e.g., BullMQ / Redis).
  - Provide progress updates and async result retrieval.
- Persistent storage and audit trail
  - Store agent populations, prompts, responses, embeddings, and outputs.
  - Enable reproducibility and validation audits.
- Model configuration service
  - Centralize LLM IDs, rates, and model capabilities.
  - Allow safe rollout of new models and prompt updates.
- Streaming and pagination
  - Stream results for large agent counts.
  - Page through agent details to avoid large payloads.
- Robust input validation
  - Validate allocation totals, stimulus size, and image type.
  - Enforce limits and provide structured error responses.
- Observability and quality checks
  - Logs for each stage: generation, SSR scoring, aggregation.
  - Health checks and alerting for OpenRouter failures.

## Scientific and Quality Improvements

- Expand demographic priors
  - Add more countries and age bands from BIG5.
  - Add gender and language subsets if sample size permits.
- Trait calibration with real outcomes
  - Fit SSR output to real-world preference distributions where available.
  - Include confidence intervals and calibration curves.
- Agent history consistency constraints
  - Enforce alignment between OCEAN and generated history using rubric checks.
- Stimulus conditioning
  - Normalize stimulus text (length, sentiment, category tags).
  - Use separate prompts per stimulus type (tweet vs product vs image).
- Validation dashboard
  - Prompt sensitivity checks.
  - Model-to-model drift tracking.
  - Reproducibility runs with seed control.

## LLM Cost Optimization

- Limit LLM calls by grouping agents
  - Use batch prompts per model (already started) and tune chunk sizes.
  - Use response templates for low-variance agent segments.
- Cache embeddings aggressively
  - Cache anchor embeddings and stimulus embeddings across runs.
  - Store in a vector DB or Redis for reuse.
- Hierarchical sampling
  - Run a smaller pilot sample and expand only if variance is high.
  - Adaptive sampling: stop when confidence interval is narrow enough.
- Use cheaper models for draft responses
  - Produce draft text with a low-cost model and re-rank with a stronger model if needed.
  - Keep premium models for top segments or calibration.
- Distill agent responses
  - Generate shorter, structured responses to reduce token count.
  - Use JSON templates instead of verbose free-text.
- Cost-aware allocation UI
  - Show estimated token cost per model allocation.
  - Warn users when allocations exceed a budget threshold.
- SSR-only mode
  - Skip LLM response generation by using deterministic preference templates.
  - Use this for rough screening before detailed runs.

## Output and UX Enhancements

- Add side-by-side stimulus comparison (A/B tests).
- Add segmentation views by trait clusters.
- Export to CSV/JSON for offline analysis.
- Shareable report links with immutable snapshots.
