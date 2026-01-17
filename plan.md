Perfect — **Like-only** + **standalone tweet (no author/context)** actually makes v1 _cleaner_ and more scientifically defensible.

Below is the updated, build-ready research + product plan tuned to those two decisions.

---

## 1) v1 target (locked)

### Input

- **Tweet text only** (no author name, follower count, verified badge, replies, thread context, images, links metadata).
- Optional: language auto-detect + basic cleaning (strip tracking params, normalize whitespace).

### Output

- **Predicted Like Intent** for each cohort:
  - A: “Most common X cohort” proxy: **Men 25–34**
  - B: **Women 18–45** (mixed from 18–24, 25–34, 35–49 proxy buckets)

- And a **synthetic panel breakdown** (hover people → persona + their reaction + their score), matching your 3-engine design.

---

## 2) The right way to define “Like intent” (so it’s not fake)

You want: **Probability of like _given an impression_** (i.e., user saw the tweet). That matches how major public engagement datasets are framed (impressions → engagements).

Because you’re “standalone,” you’re explicitly modeling:

- **content-driven preference**, not network/author effects.

Your UI should say that plainly:

> “Standalone content preference (no author/network context). Calibrated on impression→like data.”

---

## 3) Data plan (public datasets only)

### 3.1 Calibration/Eval dataset (engagement ground truth)

Use the **RecSys Challenge 2020 / Twitter engagement prediction data** as your primary public ground-truth signal for “like after impression.”

You’ll likely work at **tweet-level aggregates**:

- For each tweet (t): observed like rate (\hat{y}(t)) = likes / impressions (or equivalent label frequency depending on how the dataset encodes it).

### 3.2 Persona priors (Big Five / OCEAN distributions)

To generate realistic OCEAN distributions per cohort, use public Big Five datasets with demographics and fit:
[
p(\text{OCEAN} \mid \text{age bucket}, \text{gender})
]
Candidate public sources you can use as priors include IPIP-derived and other open personality datasets.

This upgrades your APSE from “hand-wavy OCEAN sampling” to “empirical demographic priors,” consistent with your plan to generate OCEAN in ([0,1]).

---

## 4) Scoring method (SSR-style) for Like-only

You referenced SSR/purchase-intent style semantic similarity elicitation. The safe adaptation for likes is:

### Step A — Elicit a _textual_ reaction from each persona (not a number)

Prompt persona + tweet, ask them to respond naturally and briefly:

- “What do you think of this tweet?”
- “Would you hit Like if you saw this on your feed? Why?”

### Step B — Map the reaction to a **fixed ordinal ladder**

Use a stable 5-point “like intent” ladder:

1. Definitely would not like
2. Probably would not like
3. Unsure / depends
4. Probably would like
5. Definitely would like

Compute embedding similarity of the reaction text to each ladder anchor statement → softmax → **pmf over {1..5}**.

### Step C — Convert to a scalar score and calibrate to real like rates

- Raw SSR score: expected value → normalize to ([0,1])
- Then learn a calibration map:
  [
  \hat{p}(\text{like}\mid t) = g(s(t))
  ]
  where (s(t)) is your cohort-level aggregate SSR score for tweet (t), and (g) is isotonic regression or Platt scaling.

This is the “make it not fake” part: your final probability is **anchored to public observed like rates** from RecSys.

---

## 5) APSE v1 (personas that actually influence liking)

You already have “OCEAN + histories.”
For tweet liking, OCEAN alone is weak. Add a small set of **tweet-relevant latent traits** (each 0–1):

- **humor_affinity**
- **controversy_tolerance**
- **political_engagement**
- **info_seeking vs entertainment**
- **social_signaling** (tendency to publicly endorse)
- **negativity_sensitivity**

### Persona JSON (recommended minimal schema)

```json
{
  "id": "p_000123",
  "cohort": "women_18_45",
  "demographics": {"age_bucket":"25-34","gender":"female","region":"global_proxy","language":"en"},
  "ocean": {"O":0.62,"C":0.48,"E":0.71,"A":0.55,"N":0.33},
  "latents": {"humor_affinity":0.8,"controversy_tolerance":0.2,"social_signaling":0.6,...},
  "interests": ["AI", "startups", "music"],
  "aversions": ["aggressive salesy tone", "ragebait"],
  "memory_bullets": [
    "Prefers concise, clever posts over long threads.",
    "Avoids liking polarizing content publicly."
  ],
  "bio_short": "Marketing manager, likes witty tech takes, avoids polarizing discourse."
}
```

Your UI hover card shows a digest of this + the reaction text + the ladder pmf.

---

## 6) N (panel size) for v1

Because this is like-only and standalone, you’ll want speed + stable aggregates:

- **Default N = 500** per cohort
- “High precision” N = 1500 (optional toggle)

Always show uncertainty (bootstrap over personas), so it never looks like a guaranteed truth.

---

## 7) Web app UX (exact flow)

### Screen 1 — Tweet Input

- Text box (tweet)
- Cohort selector: A / B / both
- Panel size: 500 / 1500
- Run button

### Screen 2 — Results

Top section:

- **Predicted Like Probability** (calibrated)
- Confidence band (bootstrap CI)
- “Standalone mode” badge (no author/network features)
- “Calibration status” badge (in-distribution / out-of-distribution)

Middle:

- Distribution plot of persona like scores
- Top “reasons to like” vs “reasons not to like” (clustered from reaction texts)

Right panel:

- Persona grid (e.g., 50 sampled cards from N)
- Hover shows: persona + reaction + intent ladder distribution + final score

### Screen 3 — Validation Dashboard (internal but crucial)

- Calibration curve (predicted vs observed)
- Baselines vs your SSR method
- Prompt-sensitivity checks (see §9)

This page is what prevents the project from being “fake with fake results.”

---

## 8) Backend architecture (simple, scalable)

### Core services

1. **Persona service**
   - cohort priors → generate personas
   - cache persona embeddings

2. **Scoring service**
   - for each persona: generate reaction text (LLM)
   - SSR mapping → pmf
   - store response artifacts

3. **Aggregation service**
   - compute cohort metrics + segments + CIs
   - apply calibration map (g)

4. **Calibration service**
   - trains/updates (g) on RecSys dataset
   - computes OOD detector thresholds

### Suggested API endpoints

- `POST /study` (cohort(s), N, seed)
- `POST /study/{id}/score` (tweet text)
- `GET /study/{id}/results`
- `GET /study/{id}/agents?sample=50`
- `GET /calibration/status` (model version, dataset version, metrics)

---

## 9) Guardrails you must include (or you _will_ get misleading outputs)

### 9.1 Prompt perturbation & reliability

LLM “survey responses” can be brittle; you need:

- multiple paraphrases of the “would you like?” question
- option-order randomization of ladder statements
- run-to-run variance checks (same persona + tweet repeated)

If instability is high, show:

- “Low confidence (prompt-sensitive)” indicator.

### 9.2 Out-of-distribution detection

Before trusting calibration, detect if a new tweet is far from your calibration corpus:

- embedding distance / density estimate vs RecSys corpus
- if OOD: show a warning and widen uncertainty.

### 9.3 Claims policy (what you can safely say)

You can say:

- “Calibrated prediction of like-after-impression for standalone tweet text, benchmarked on RecSys-like distributions.”

You should _not_ claim:

- “This is how Women 18–45 on X will like it” as a fact (demographics aren’t labeled in the public engagement dataset; this is a scenario simulation).

---

## 10) What you should update in your doc (quick edits)

In your markdown, add a v1 section titled:

**“Tweet Like Intent (Standalone) — Operational Definition + Calibration Plan”**

Include:

- label = like-after-impression
- dataset = RecSys 2020 engagement prediction
- output = calibrated probability + uncertainty + OOD badge
- cohort = Men 25–34 proxy and Women 18–45 proxy
- persona priors = public Big Five datasets

This makes the project read like a real research plan, not an aesthetic simulator.

---

## Next 7-day build plan (most efficient sequence)

1. Ingest RecSys dataset → create tweet-level like rates + splits
2. Implement SSR ladder mapping + reaction generation (no personas yet)
3. Train calibration map (g) and build Validation Dashboard
4. Add persona priors + cohort sampling
5. Add “hover personas” UI + store reaction text artifacts
6. Add robustness tests + confidence badges
7. Ship v1

If you want, paste one sample tweet (text only) and I’ll draft the **exact prompt templates** for:

- persona reaction elicitation
- ladder anchor statements
- self-consistency check
  so your engineering team can implement it verbatim.
