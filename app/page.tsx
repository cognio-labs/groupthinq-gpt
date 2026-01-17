"use client";

import { useMemo, useState } from "react";
import { DEMOGRAPHICS } from "@/lib/demographics";
import { defaultModelAllocations } from "@/lib/models";
import { ModelAllocation, SimulationResult } from "@/lib/types";
import { ModelMixer } from "@/components/ModelMixer";
import { DistributionBars } from "@/components/DistributionBars";
import { AgentHoverGrid } from "@/components/AgentHoverGrid";
import { StepFlow } from "@/components/StepFlow";

const stimulusOptions = [
  { id: "product", label: "Product Description" },
  { id: "tweet", label: "Tweet" },
  { id: "image", label: "Product Image" }
] as const;

export default function HomePage() {
  const [demographicId, setDemographicId] = useState(DEMOGRAPHICS[0].id);
  const [agentCount, setAgentCount] = useState(240);
  const [stimulusType, setStimulusType] = useState<
    "product" | "tweet" | "image"
  >("product");
  const [stimulusText, setStimulusText] = useState("");
  const [tweetText, setTweetText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [modelAllocations, setModelAllocations] = useState<ModelAllocation[]>(
    defaultModelAllocations(240)
  );
  const [useLlmResponses, setUseLlmResponses] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [stimulusUsed, setStimulusUsed] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState(0);
  const [progressMessage, setProgressMessage] = useState<string | null>(null);
  const [progressSteps, setProgressSteps] = useState<string[]>([]);
  const [partialSummary, setPartialSummary] = useState<{
    mean: number;
    highIntentPct: number;
    processed: number;
  } | null>(null);

  const allocationTotal = useMemo(
    () => modelAllocations.reduce((sum, item) => sum + item.count, 0),
    [modelAllocations]
  );

  const selectedDemographic = DEMOGRAPHICS.find(
    (demo) => demo.id === demographicId
  );

  const syncAllocations = (nextTotal: number) => {
    setAgentCount(nextTotal);
    setModelAllocations((current) => {
      const total = current.reduce((sum, item) => sum + item.count, 0) || 1;
      const scaled = current.map((item) => ({
        ...item,
        count: Math.max(0, Math.round((item.count / total) * nextTotal))
      }));
      const diff = nextTotal - scaled.reduce((sum, item) => sum + item.count, 0);
      if (scaled.length && diff !== 0) {
        scaled[0] = { ...scaled[0], count: scaled[0].count + diff };
      }
      return scaled;
    });
  };

  const handleImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRun = async () => {
    setLoading(true);
    setResult(null);
    setStimulusUsed(null);
    setError(null);
    setProgressPct(0);
    setProgressMessage("Starting simulation...");
    setProgressSteps([]);
    setPartialSummary(null);

    const payload = {
      demographicId,
      agentCount,
      stimulusType,
      stimulusText,
      tweetText,
      imageDataUrl,
      modelAllocations,
      useLlmResponses
    };

    try {
      const response = await fetch("/api/simulate/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Simulation failed");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response not available");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const message = JSON.parse(line);
          if (message.type === "stage") {
            setProgressMessage(message.message as string);
            setProgressSteps((prev) => [...prev, message.message as string]);
          }
          if (message.type === "progress") {
            setProgressPct(message.percent as number);
          }
          if (message.type === "partial") {
            setPartialSummary(message.summary);
          }
          if (message.type === "stimulus") {
            setStimulusUsed(message.stimulus as string);
          }
          if (message.type === "result") {
            setResult(message.result as SimulationResult);
            setLoading(false);
          }
          if (message.type === "error") {
            setError(message.message as string);
            setLoading(false);
          }
        }
      }
      setLoading(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unknown error");
      setResult(null);
      setLoading(false);
    }
  };

  return (
    <main className="page">
      <section className="hero">
        <div className="heroCard">
          <h1 className="heroTitle">GroupthinQ</h1>
          <p>
            Build synthetic populations, simulate purchase intent, and read
            preference signals with SSR-based scoring. Designed for researchers,
            product teams, and marketers.
          </p>
          <div className="heroStats">
            <div className="statCard">
              <div className="statLabel">Agents</div>
              <div className="statValue">Up to 500+</div>
            </div>
            <div className="statCard">
              <div className="statLabel">Models</div>
              <div className="statValue">10 LLMs</div>
            </div>
            <div className="statCard">
              <div className="statLabel">Scoring</div>
              <div className="statValue">SSR Likert 1-5</div>
            </div>
          </div>
        </div>
        <div className="panel">
          <div className="panelHeader">
            <h3>System Flow</h3>
            <span className="panelTag">Image #1 aligned</span>
          </div>
          <StepFlow />
        </div>
      </section>

      <section className="grid">
        <div className="panel">
          <div className="panelHeader">
            <h3>Simulation Builder</h3>
            <span className="panelTag">Inputs</span>
          </div>

          <div className="inputGroup">
            <label>Demographic distribution</label>
            <select
              value={demographicId}
              onChange={(event) => setDemographicId(event.target.value)}
            >
              {DEMOGRAPHICS.map((demo) => (
                <option key={demo.id} value={demo.id}>
                  {demo.label}
                </option>
              ))}
            </select>
            {selectedDemographic && (
              <p className="helperText">
                {selectedDemographic.description} - {selectedDemographic.source} | n=
                {selectedDemographic.sampleSize} | {selectedDemographic.filters}
              </p>
            )}
          </div>

          <div className="inputGroup">
            <label>Agent count</label>
            <input
              className="input"
              type="number"
              min={10}
              max={1000}
              value={agentCount}
              onChange={(event) => syncAllocations(Number(event.target.value))}
            />
            <p className="helperText">
              SSR scoring scales with agent count; large runs may take longer.
            </p>
          </div>

          <div className="inputGroup">
            <label>Stimulus type</label>
            <div className="toggleRow">
              {stimulusOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`toggleButton ${
                    stimulusType === option.id ? "active" : ""
                  }`}
                  onClick={() => setStimulusType(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {stimulusType === "product" && (
            <div className="inputGroup">
              <label>Product description</label>
              <textarea
                className="textarea"
                placeholder="Describe the product, its value, and positioning."
                value={stimulusText}
                onChange={(event) => setStimulusText(event.target.value)}
              />
            </div>
          )}

          {stimulusType === "tweet" && (
            <div className="inputGroup">
              <label>Tweet text</label>
              <textarea
                className="textarea"
                placeholder="Paste the tweet or social copy to evaluate."
                value={tweetText}
                onChange={(event) => setTweetText(event.target.value)}
              />
            </div>
          )}

          {stimulusType === "image" && (
            <div className="inputGroup">
              <label>Product image</label>
              <input className="input" type="file" onChange={handleImage} />
              {imageDataUrl && (
                <p className="helperText">Image ready for captioning.</p>
              )}
            </div>
          )}

          <div className="inputGroup">
            <label>Agent model allocation</label>
            <ModelMixer
              totalAgents={agentCount}
              allocations={modelAllocations}
              onChange={setModelAllocations}
            />
            {allocationTotal !== agentCount && (
              <div className="notice">
                Allocation mismatch. Adjust counts so the sum equals the agent
                count.
              </div>
            )}
          </div>

          <div className="inputGroup">
            <label>LLM responses</label>
            <div className="toggleRow">
              <button
                type="button"
                className={`toggleButton ${useLlmResponses ? "active" : ""}`}
                onClick={() => setUseLlmResponses(!useLlmResponses)}
              >
                {useLlmResponses ? "LLM responses on" : "LLM responses off"}
              </button>
            </div>
            <p className="helperText">
              When enabled, agents generate free-text responses via OpenRouter.
              Otherwise a deterministic response is used for SSR mapping.
            </p>
          </div>

          <button
            className="button"
            type="button"
            onClick={handleRun}
            disabled={loading || allocationTotal !== agentCount}
          >
            {loading ? "Simulating..." : "Run Simulation"}
          </button>
        </div>

        <div className="panel">
          <div className="panelHeader">
            <h3>Results</h3>
            <span className="panelTag">Output</span>
          </div>

          {!result && !loading && !error && (
            <div className="notice">Run a simulation to populate results.</div>
          )}

          {loading && (
            <div className="progressPanel">
              <div className="progressBar">
                <div
                  className="progressFill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="helperText">
                {progressPct}% {progressMessage ? `- ${progressMessage}` : ""}
              </div>
              {partialSummary && (
                <div className="notice">
                  Partial mean: {partialSummary.mean.toFixed(2)} | High intent:{" "}
                  {(partialSummary.highIntentPct * 100).toFixed(1)}% | Agents
                  scored: {partialSummary.processed}
                </div>
              )}
              {progressSteps.length > 0 && (
                <div className="progressList">
                  {progressSteps.slice(-5).map((step, index) => (
                    <div key={`${step}-${index}`} className="helperText">
                      {step}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <div className="notice">{error}</div>}

          {result && (
            <div className="resultsGrid">
              <div className="metricCard">
                <div className="metricLabel">Mean preference</div>
                <div className="metricValue">
                  {result.summary.mean.toFixed(2)} / 5
                </div>
              </div>
              <div className="metricCard">
                <div className="metricLabel">High-intent share</div>
                <div className="metricValue">
                  {(result.summary.highIntentPct * 100).toFixed(1)}%
                </div>
              </div>
              <div className="metricCard">
                <div className="metricLabel">Std deviation</div>
                <div className="metricValue">
                  {result.summary.std.toFixed(2)}
                </div>
              </div>
              <div className="metricCard">
                <div className="metricLabel">Agents scored</div>
                <div className="metricValue">
                  {result.summary.responseCount}
                </div>
              </div>

              <div className="metricCard" style={{ gridColumn: "1 / -1" }}>
                <h4>Rating distribution</h4>
                <DistributionBars distribution={result.distribution} />
              </div>

              <div className="metricCard" style={{ gridColumn: "1 / -1" }}>
                <h4>Consensus and sentiment</h4>
                <p className="helperText">{result.insights.summary}</p>
                <div className="notice">
                  Positive themes:{" "}
                  {result.insights.positiveThemes.join(", ") || "n/a"}
                  <br />
                  Negative themes:{" "}
                  {result.insights.negativeThemes.join(", ") || "n/a"}
                </div>
                <div className="notice">
                  Representative praise:{" "}
                  {result.insights.representativePraise ?? "n/a"}
                  <br />
                  Representative complaint:{" "}
                  {result.insights.representativeComplaint ?? "n/a"}
                </div>
                <div className="notice">
                  Recommendations: {result.insights.recommendations.join(" ")}
                </div>
              </div>

              <div className="metricCard" style={{ gridColumn: "1 / -1" }}>
                <h4>Agent sample (hover for details)</h4>
                <AgentHoverGrid
                  agents={result.agents}
                  consensus={result.insights.summary}
                />
              </div>

              <div className="metricCard" style={{ gridColumn: "1 / -1" }}>
                <h4>Final report</h4>
                {stimulusUsed && (
                  <p className="helperText">Stimulus used: {stimulusUsed}</p>
                )}
                <div className="reportBox">{result.report}</div>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
