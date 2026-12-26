"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { MODEL_INFO } from "@/lib/models";
import { MODELS, sampleAt, type Conditions, type Flight } from "@/lib/physics";
import { drawAxes, getPalette, makeFrame, niceAxis, prepareCanvas } from "@/lib/plot";
import { cn } from "@/lib/utils";
import { useCanvasEvents } from "@/hooks/use-canvas-events";
import { ModelLegend } from "./model-legend";

interface TrajectoryPanelProps {
  flight: Flight;
  conditions: Conditions;
  tNow: number;
  progress: number;
  playing: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
  onScrub: (progress: number) => void;
  className?: string;
}

function trim(value: number) {
  return Number(value.toFixed(2)).toString();
}

function drawTrajectory(canvas: HTMLCanvasElement, flight: Flight, tNow: number, conditions: Conditions) {
  const prepared = prepareCanvas(canvas);
  if (!prepared) return;
  const { ctx, width, height } = prepared;
  const palette = getPalette();

  const frame = makeFrame(width, height, { x: 40, y: 28, w: 14, h: 36 });
  const xScale = niceAxis(flight.xMax * 1.04, 5);
  const yScale = niceAxis(flight.yMax * 1.16, 5);
  const px = (x: number) => frame.x + (x / xScale.max) * frame.w;
  const py = (y: number) => frame.y + frame.h - (y / yScale.max) * frame.h;

  drawAxes(ctx, frame, xScale, yScale, palette, {
    yUnit: "y (m)",
    xUnit: "x (m)",
    topRight: `u = ${trim(conditions.u)} m/s · θ = ${trim(conditions.theta)}°`,
  });

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Full flight paths, ghosted.
  for (const id of MODELS) {
    const curve = flight.curves[id];
    ctx.beginPath();
    for (let i = 0; i < curve.x.length; i++) {
      const X = px(curve.x[i]);
      const Y = py(curve.y[i]);
      if (i === 0) ctx.moveTo(X, Y);
      else ctx.lineTo(X, Y);
    }
    ctx.strokeStyle = palette[id];
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Travelled traces.
  for (const id of MODELS) {
    const curve = flight.curves[id];
    const upTo = Math.min(tNow, curve.flight);
    const head = sampleAt(curve, upTo);
    ctx.beginPath();
    ctx.moveTo(px(curve.x[0]), py(curve.y[0]));
    for (let i = 1; i < curve.t.length && curve.t[i] <= upTo; i++) {
      ctx.lineTo(px(curve.x[i]), py(curve.y[i]));
    }
    ctx.lineTo(px(head.x), py(head.y));
    ctx.strokeStyle = palette[id];
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Projectiles.
  for (const id of MODELS) {
    const curve = flight.curves[id];
    const landed = tNow >= curve.flight;
    const head = sampleAt(curve, Math.min(tNow, curve.flight));
    const X = px(head.x);
    const Y = py(head.y);
    ctx.globalAlpha = landed ? 0.55 : 1;
    ctx.beginPath();
    ctx.arc(X, Y, 5, 0, Math.PI * 2);
    ctx.fillStyle = palette[id];
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.surface;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export function TrajectoryPanel({
  flight,
  conditions,
  tNow,
  progress,
  playing,
  onTogglePlay,
  onReplay,
  onScrub,
  className,
}: TrajectoryPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const version = useCanvasEvents(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawTrajectory(canvas, flight, tNow, conditions);
  }, [flight, tNow, conditions, version]);

  const summary = MODELS.map((id) => {
    const c = flight.curves[id];
    return `${MODEL_INFO[id].label}: range ${c.range.toFixed(2)} meters, apex ${c.apex.toFixed(2)} meters, flight time ${c.flight.toFixed(2)} seconds`;
  }).join(". ");

  const scrubStyle = {
    "--fill": `${Math.round(progress * 1000) / 10}%`,
  } as CSSProperties;

  return (
    <section
      aria-labelledby="trajectory-heading"
      className={cn("overflow-hidden rounded-xl border border-border bg-surface", className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
        <h2 id="trajectory-heading" className="text-sm font-medium tracking-tight">
          Live trajectory
        </h2>
        <ModelLegend />
      </header>

      <div className="px-1 pt-2 sm:px-2">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Trajectory plot of height against range for a launch at ${trim(conditions.u)} meters per second and ${trim(conditions.theta)} degrees. ${summary}.`}
          className="block h-[260px] w-full sm:h-[300px] lg:h-[340px]"
        />
      </div>

      <div className="border-t border-border px-3 py-3 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? "Pause animation" : "Play animation"}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-foreground px-3 text-xs font-medium text-background transition-opacity hover:opacity-85"
          >
            {playing ? (
              <Pause className="size-3.5" aria-hidden />
            ) : (
              <Play className="size-3.5" aria-hidden />
            )}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay from launch"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs text-foreground transition-colors hover:border-muted"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Replay
          </button>
          <span className="ml-auto shrink-0 font-mono text-[11px] tabular-nums text-muted">
            t = {tNow.toFixed(2)} / {flight.tMax.toFixed(2)} s
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round(progress * 1000)}
          onChange={(e) => onScrub(Number(e.target.value) / 1000)}
          aria-label="Scrub flight time"
          className="lab-slider slider-slim mt-2.5 block w-full"
          style={scrubStyle}
        />
      </div>
    </section>
  );
}
