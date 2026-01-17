import { getModelLabel } from "@/lib/models";
import { Agent } from "@/lib/types";

const formatOcean = (agent: Agent) =>
  `O ${agent.ocean.o.toFixed(2)} | C ${agent.ocean.c.toFixed(2)} | E ${agent.ocean.e.toFixed(2)} | A ${agent.ocean.a.toFixed(2)} | N ${agent.ocean.n.toFixed(2)}`;

type AgentHoverGridProps = {
  agents: Agent[];
  consensus?: string;
};

export const AgentHoverGrid = ({ agents, consensus }: AgentHoverGridProps) => {
  if (!agents.length) return null;
  const sample = agents.slice(0, 12);
  const truncate = (text: string, limit = 140) =>
    text.length > limit ? `${text.slice(0, limit)}...` : text;
  const traitSummary = (agent: Agent) =>
    agent.traits.length ? agent.traits.join(", ") : "balanced";

  return (
    <div className="agentGrid">
      {sample.map((agent) => (
        <div key={agent.id} className="agentCard">
          <h4>{agent.name}</h4>
          <div className="helperText">{getModelLabel(agent.model)}</div>
          <div className="agentScore">Rating {agent.score}</div>
          <div className="agentMeta">Personality: {traitSummary(agent)}</div>
          <div className="agentSnippet">{truncate(agent.history, 120)}</div>
          <div className="agentOverlay">
            <strong>{agent.name}</strong>
            <span>{formatOcean(agent)}</span>
            <span>Traits: {agent.traits.join(", ") || "balanced"}</span>
            <span>History: {truncate(agent.history)}</span>
            <span>Response: {agent.response}</span>
            {consensus && <span>Consensus: {truncate(consensus, 160)}</span>}
          </div>
        </div>
      ))}
    </div>
  );
};
