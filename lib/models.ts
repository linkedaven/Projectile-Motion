import type { ModelId } from "./physics";

export interface ModelInfo {
  label: string;
  method: string;
  dot: string;
  text: string;
  bar: string;
}

export const MODEL_INFO: Record<ModelId, ModelInfo> = {
  nodrag: {
    label: "No drag",
    method: "closed form",
    dot: "bg-model-nodrag",
    text: "text-model-nodrag",
    bar: "bg-model-nodrag",
  },
  linear: {
    label: "Linear drag",
    method: "closed form",
    dot: "bg-model-linear",
    text: "text-model-linear",
    bar: "bg-model-linear",
  },
  quadratic: {
    label: "Quadratic drag",
    method: "numerical",
    dot: "bg-model-quadratic",
    text: "text-model-quadratic",
    bar: "bg-model-quadratic",
  },
};

export interface Preset {
  name: string;
  conditions: { u: number; theta: number; tau: number; k: number };
}

export const PRESETS: Preset[] = [
  { name: "Baseline", conditions: { u: 20, theta: 45, tau: 2, k: 0.02 } },
  { name: "Heavy drag", conditions: { u: 20, theta: 45, tau: 0.6, k: 0.09 } },
  { name: "Long lob", conditions: { u: 26, theta: 68, tau: 2.5, k: 0.015 } },
  { name: "Low & fast", conditions: { u: 40, theta: 25, tau: 3, k: 0.012 } },
];
