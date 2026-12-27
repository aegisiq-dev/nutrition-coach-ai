import type { WeightUnit } from "@/models";

const LB_PER_KG = 2.20462;

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString();
}

export function convertWeight(weightKg: number, unit: WeightUnit): number {
  return unit === "kg" ? weightKg : weightKg * LB_PER_KG;
}

export function formatWeight(weightKg: number, unit: WeightUnit): string {
  return `${convertWeight(weightKg, unit).toFixed(1)} ${unit}`;
}

export function weightToKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : value / LB_PER_KG;
}
