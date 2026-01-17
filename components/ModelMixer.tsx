"use client";

import { MODEL_OPTIONS } from "@/lib/models";
import { ModelAllocation } from "@/lib/types";

const clamp = (value: number) => Math.max(0, Math.min(9999, value));

type ModelMixerProps = {
  totalAgents: number;
  allocations: ModelAllocation[];
  onChange: (next: ModelAllocation[]) => void;
};

export const ModelMixer = ({
  totalAgents,
  allocations,
  onChange
}: ModelMixerProps) => {
  const totalAssigned = allocations.reduce(
    (sum, allocation) => sum + allocation.count,
    0
  );
  const remaining = totalAgents - totalAssigned;

  const updateCount = (id: string, value: number) => {
    const next = allocations.map((allocation) =>
      allocation.id === id
        ? { ...allocation, count: clamp(value) }
        : allocation
    );
    onChange(next);
  };

  return (
    <div>
      {MODEL_OPTIONS.map((model) => {
        const allocation =
          allocations.find((item) => item.id === model.id) ?? {
            id: model.id,
            count: 0
          };
        return (
          <div key={model.id} className="modelRow">
            <div className="modelBadge">
              {model.label}
              <span>{model.vendor}</span>
            </div>
            <input
              className="input"
              type="number"
              min={0}
              value={allocation.count}
              onChange={(event) =>
                updateCount(model.id, Number(event.target.value))
              }
            />
          </div>
        );
      })}
      <p className="helperText">
        Assigned: {totalAssigned} / {totalAgents} agents
        {remaining !== 0
          ? ` | ${remaining > 0 ? remaining : Math.abs(remaining)} ${
              remaining > 0 ? "left" : "over"
            }`
          : " | balanced"}
      </p>
    </div>
  );
};
