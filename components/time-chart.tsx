"use client";

import { useEffect, useRef } from "react";
import { MODEL_INFO } from "@/lib/models";
import { MODELS, sampleAt, type Curve, type Flight } from "@/lib/physics";
import { drawAxes, getPalette, makeFrame, niceAxis, prepareCanvas } from "@/lib/plot";
import { cn } from "@/lib/utils";
import { useCanvasEvents } from "@/hooks/use-canvas-events";

export type TimeChartKind = "height" | "speed";

interface TimeChartProps {
  flight: Flight;
  tNow: number;
  kind: TimeChartKind;
  className?: string;
}

function valueAt(curve: Curve, index: number, kind: TimeChartKind) {
  return kind === "height" ? curve.y[index] : curve.speed[index];
}

function drawTimeChart(canvas: HTMLCanvasElement, flight: Flight, tNow: number, kind: TimeChartKind) {
  const prepared = prepareCanvas(canvas);
  if (!prepared) return;
  const { ctx, width, height } = prepared;
  const palette = getPalette();

  const frame = makeFrame(width, height, { x: 40, y: 26, w: 14, h: 26 });
  const peak = kind === "height" ? flight.yMax : flight.speedMax;
  const yScale = niceAxis(peak * 1.12, 5);
  const xScale = niceAxis(flight.tMax * 1.01, 5);
  const px = (t: number) => frame.x + (t / xScale.max) * frame.w;
  const py = (v: number) => frame.y + frame.h - (v / yScale.max) * frame.h;

  drawAxes(ctx, frame, xScale, yScale, palette, {
    yUnit: kind === "height" ? "y (m)" : "speed (m/s)",
    xUnit: "t (s)",
  });

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Full curves, ghosted.
  for (const id of MODELS) {
    const curve = flight.curves[id];
    ctx.beginPath();
    for (let i = 0; i < curve.t.length; i++) {
      const X = px(curve.t[i]);
      const Y = py(valueAt(curve, i, kind));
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
    ctx.moveTo(px(curve.t[0]), py(valueAt(curve, 0, kind)));
    for (let i = 1; i < curve.t.length && curve.t[i] <= upTo; i++) {
      ctx.lineTo(px(curve.t[i]), py(valueAt(curve, i, kind)));
    }
    ctx.lineTo(px(upTo), py(kind === "height" ? head.y : head.speed));
    ctx.strokeStyle = palette[id];
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Shared time cursor.
  const cursorX = Math.round(px(Math.min(tNow, flight.tMax))) + 0.5;
  ctx.strokeStyle = palette.foreground;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(cursorX, frame.y);
  ctx.lineTo(cursorX, frame.y + frame.h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Live points.
  for (const id of MODELS) {
    const curve = flight.curves[id];
    const landed = tNow >= curve.flight;
    const at = Math.min(tNow, curve.flight);
    const head = sampleAt(curve, at);
    const X = px(at);
    const Y = py(kind === "height" ? head.y : head.speed);
    ctx.globalAlpha = landed ? 0.55 : 1;
    ctx.beginPath();
    ctx.arc(X, Y, 3.75, 0, Math.PI * 2);
    ctx.fillStyle = palette[id];
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.surface;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export function TimeChart({ flight, tNow, kind, className }: TimeChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const version = useCanvasEvents(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawTimeChart(canvas, flight, tNow, kind);
  }, [flight, tNow, kind, version]);

  const title = kind === "height" ? "Height vs time" : "Speed vs time";
  const peakLabel = kind === "height" ? "peak height" : "top speed";
  const peakValue = kind === "height" ? flight.yMax : flight.speedMax;
  const unit = kind === "height" ? "m" : "m/s";

  const summary = MODELS.map((id) => {
    const c = flight.curves[id];
    return `${MODEL_INFO[id].label}: ${kind === "height" ? `peak ${c.apex.toFixed(2)} m` : `top speed ${Math.max(...c.speed).toFixed(2)} m/s`}`;
  }).join(". ");

  return (
    <figure className={cn("overflow-hidden rounded-xl border border-border bg-surface", className)}>
      <figcaption className="flex items-baseline justify-between gap-2 px-4 pb-1 pt-3">
        <h2 className="text-sm font-medium tracking-tight">{title}</h2>
        <span className="font-mono text-[11px] tabular-nums text-muted">
          {peakLabel} {peakValue.toFixed(2)} {unit}
        </span>
      </figcaption>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`${title} chart. ${summary}.`}
        className="block h-[170px] w-full sm:h-[190px]"
      />
    </figure>
  );
}
