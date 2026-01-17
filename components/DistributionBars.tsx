type DistributionBarsProps = {
  distribution: number[];
};

export const DistributionBars = ({ distribution }: DistributionBarsProps) => {
  const max = Math.max(...distribution, 1);
  return (
    <div className="distribution">
      {distribution.map((count, index) => {
        const width = (count / max) * 100;
        return (
          <div className="barRow" key={`rating-${index + 1}`}>
            <div>{index + 1}</div>
            <div className="barTrack">
              <div className="barFill" style={{ width: `${width}%` }} />
            </div>
            <div>{count}</div>
          </div>
        );
      })}
    </div>
  );
};
