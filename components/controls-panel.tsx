"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { DEFAULT_CONDITIONS, type Conditions } from "@/lib/physics";
import { PRESETS } from "@/lib/models";
import { cn } from "@/lib/utils";

type FieldKey = keyof Conditions;

interface FieldSpec {
  key: FieldKey;
  symbol: string;
  name: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  decimals: number;
}

const FIELDS: FieldSpec[] = [
  { key: "u", symbol: "u", name: "Launch speed", unit: "m/s", min: 5, max: 60, step: 0.5, decimals: 1 },
  { key: "theta", symbol: "θ", name: "Launch angle", unit: "°", min: 5, max: 85, step: 1, decimals: 0 },
  { key: "tau", symbol: "τ", name: "Linear drag constant", unit: "s", min: 0.2, max: 10, step: 0.1, decimals: 1 },
  { key: "k", symbol: "k", name: "Quadratic drag coeff.", unit: "1/m", min: 0.001, max: 0.2, step: 0.001, decimals: 3 },
];

function formatValue(value: number, decimals: number) {
  return Number(value.toFixed(decimals)).toString();
}

function sameConditions(a: Conditions, b: Conditions) {
  return FIELDS.every((field) => Math.abs(a[field.key] - b[field.key]) < 1e-6);
}

interface ValueFieldProps {
  spec: FieldSpec;
  value: number;
  onCommit: (value: number) => void;
}

function ValueField({ spec, value, onCommit }: ValueFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    setDraft(null);
  }, [value]);

  const commit = (raw: string) => {
    const parsed = Number.parseFloat(raw.replace(",", "."));
    if (Number.isFinite(parsed)) {
      onCommit(Math.min(spec.max, Math.max(spec.min, parsed)));
    }
    setDraft(null);
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft ?? formatValue(value, spec.decimals)}
      aria-label={`${spec.name} in ${spec.unit}`}
      onChange={(event) => setDraft(event.target.value.replace(/[^0-9.,-]/g, ""))}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) => commit(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
          event.currentTarget.blur();
        }
      }}
      className="value-field w-[6ch] border-b border-dashed border-border bg-transparent pb-0.5 text-right font-mono text-sm tabular-nums text-foreground transition-colors hover:border-muted focus:border-foreground focus:outline-none"
    />
  );
}

interface ControlsPanelProps {
  conditions: Conditions;
  onChange: (conditions: Conditions) => void;
  className?: string;
}

export function ControlsPanel({ conditions, onChange, className }: ControlsPanelProps) {
  return (
    <section
      aria-labelledby="controls-heading"
      className={cn("rounded-xl border border-border bg-surface", className)}
    >
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 id="controls-heading" className="text-sm font-medium tracking-tight">
          Launch conditions
        </h2>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CONDITIONS)}
          className="font-mono text-[11px] text-muted transition-colors hover:text-foreground"
        >
          Reset
        </button>
      </header>

      <div className="flex flex-col gap-4 px-4 py-4">
        {FIELDS.map((spec) => {
          const value = conditions[spec.key];
          const fill = ((value - spec.min) / (spec.max - spec.min)) * 100;
          const id = `condition-${spec.key}`;
          return (
            <div key={spec.key} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor={id} className="flex min-w-0 items-baseline gap-2">
                  <span className="w-3.5 shrink-0 font-mono text-[13px] text-foreground">{spec.symbol}</span>
                  <span className="truncate text-[13px] text-muted">{spec.name}</span>
                </label>
                <div className="flex shrink-0 items-baseline gap-1.5">
                  <ValueField
                    spec={spec}
                    value={value}
                    onCommit={(next) => onChange({ ...conditions, [spec.key]: next })}
                  />
                  <span className="w-7 font-mono text-[11px] text-muted">{spec.unit}</span>
                </div>
              </div>
              <input
                id={id}
                type="range"
                min={spec.min}
                max={spec.max}
                step={spec.step}
                value={value}
                onChange={(event) => onChange({ ...conditions, [spec.key]: Number(event.target.value) })}
                aria-valuetext={`${formatValue(value, spec.decimals)} ${spec.unit}`}
                className="lab-slider"
                style={{ "--fill": `${fill}%` } as CSSProperties}
              />
              <div className="-mt-1.5 flex justify-between font-mono text-[10px] text-muted">
                <span>{spec.min}</span>
                <span>{spec.max}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-border px-4 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Quick setups</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => {
            const active = sameConditions(conditions, preset.conditions);
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => onChange(preset.conditions)}
                aria-pressed={active}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] transition-colors",
                  active
                    ? "border-foreground/60 bg-surface-raised text-foreground"
                    : "border-border text-muted hover:border-muted hover:text-foreground",
                )}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Smaller τ or larger k means thicker air. Edit a number and press Enter to jump straight to a value.
        </p>
      </div>
    </section>
  );
}
