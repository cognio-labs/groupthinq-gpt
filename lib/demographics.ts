import data from "@/data/big5-demographics.json";
import { Demographic } from "./types";

const sourceLabel = `${data.source.name} (${data.source.year})`;

export const DEMOGRAPHICS: Demographic[] = data.segments.map((segment) => ({
  id: segment.id,
  label: segment.label,
  description: segment.description,
  source: sourceLabel,
  sampleSize: segment.sampleSize,
  filters: segment.filters,
  stats: {
    mean: segment.mean,
    sd: segment.sd
  }
}));

export const getDemographic = (id: string) =>
  DEMOGRAPHICS.find((demo) => demo.id === id) ?? DEMOGRAPHICS[0];
