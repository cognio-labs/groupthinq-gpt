import { getModelLabel } from "@/lib/models";
import { Agent } from "@/lib/types";

const formatOcean = (agent: Agent) =>
  `O ${agent.ocean.o.toFixed(2)} | C ${agent.ocean.c.toFixed(2)} | E ${agent.ocean.e.toFixed(2)} | A ${agent.ocean.a.toFixed(2)} | N ${agent.ocean.n.toFixed(2)}`;

type AgentHoverGridProps = {
  agents: Agent[];
};

export const AgentHoverGrid = ({ agents }: AgentHoverGridProps) => {
  if (!agents.length) return null;
  const sample = agents.slice(0, 12);
  const truncate = (text: string, limit = 140) =>
    text.length > limit ? `${text.slice(0, limit)}...` : text;

  return (
    <div className="agentGrid">
      {sample.map((agent) => (
        <div key={agent.id} className="agentCard">
          <h4>{agent.name}</h4>
          <div className="helperText">{getModelLabel(agent.model)}</div>
          <div className="agentScore">Rating {agent.score}</div>
          <div className="agentOverlay">
            <strong>{agent.name}</strong>
            <span>{formatOcean(agent)}</span>
            <span>Traits: {agent.traits.join(", ") || "balanced"}</span>
            <span>History: {truncate(agent.history)}</span>
            <span>Response: {agent.response}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
