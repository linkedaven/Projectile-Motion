"use client";

import { MODEL_INFO } from "@/lib/models";
import { MODELS, type Flight } from "@/lib/physics";
import { cn } from "@/lib/utils";

interface ResultsPanelProps {
  flight: Flight;
  className?: string;
}

export function ResultsPanel({ flight, className }: ResultsPanelProps) {
  const maxRange = Math.max(1e-9, ...MODELS.map((id) => flight.curves[id].range));

  return (
    <section
      aria-labelledby="results-heading"
      className={cn("overflow-hidden rounded-xl border border-border bg-surface", className)}
    >
      <header className="flex items-baseline justify-between gap-2 border-b border-border px-4 py-3">
        <h2 id="results-heading" className="text-sm font-medium tracking-tight">
          Landing results
        </h2>
        <span className="font-mono text-[11px] text-muted">range · apex · flight</span>
      </header>

      <ol className="divide-y divide-border">
        {MODELS.map((id) => {
          const curve = flight.curves[id];
          const info = MODEL_INFO[id];
          const width = Math.max(0, Math.min(100, (curve.range / maxRange) * 100));
          return (
            <li key={id} className="px-4 py-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex min-w-0 items-baseline gap-2">
                  <span aria-hidden className={cn("size-2 shrink-0 translate-y-[-1px] rounded-full", info.dot)} />
                  <span className="text-sm font-medium">{info.label}</span>
                  <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:inline">
                    {info.method}
                  </span>
                </div>
                <p className="shrink-0 font-mono text-[17px] leading-none tracking-tight tabular-nums">
                  {curve.range.toFixed(2)}
                  <span className="ml-1 text-[11px] font-normal text-muted">m</span>
                </p>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-border" aria-hidden>
                <div
                  className={cn("h-full rounded-full transition-[width] duration-200 ease-out", info.bar)}
                  style={{ width: `${width}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums text-muted">
                <span>apex {curve.apex.toFixed(2)} m</span>
                <span>flight {curve.flight.toFixed(2)} s</span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
