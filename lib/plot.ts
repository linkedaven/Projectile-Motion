import type { ModelId } from "./physics";

export interface Palette {
  surface: string;
  grid: string;
  axis: string;
  foreground: string;
  muted: string;
  nodrag: string;
  linear: string;
  quadratic: string;
  sansFont: string;
  monoFont: string;
}

let paletteCache: Palette | null = null;

export function getPalette(): Palette {
  if (paletteCache) return paletteCache;

  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;

  const sansProbe = document.createElement("span");
  sansProbe.className = "font-sans";
  sansProbe.style.cssText = "position:absolute;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none";
  const monoProbe = document.createElement("span");
  monoProbe.className = "font-mono";
  monoProbe.style.cssText = sansProbe.style.cssText;
  document.body.append(sansProbe, monoProbe);

  const sansFont = getComputedStyle(sansProbe).fontFamily || "sans-serif";
  const monoFont = getComputedStyle(monoProbe).fontFamily || "monospace";
  sansProbe.remove();
  monoProbe.remove();

  paletteCache = {
    surface: read("--surface", "#141b23"),
    grid: read("--chart-grid", "rgba(148, 165, 182, 0.1)"),
    axis: read("--chart-axis", "#2c3946"),
    foreground: read("--foreground", "#e9eef3"),
    muted: read("--muted", "#8d9aa8"),
    nodrag: read("--model-nodrag", "#ffa24a"),
    linear: read("--model-linear", "#6aa9ff"),
    quadratic: read("--model-quadratic", "#2bd4a8"),
    sansFont,
    monoFont,
  };
  return paletteCache;
}

export function modelColor(palette: Palette, id: ModelId): string {
  return palette[id];
}

export interface Scale {
  max: number;
  step: number;
  ticks: number[];
}

export function niceAxis(dataMax: number, target = 5): Scale {
  if (!Number.isFinite(dataMax) || dataMax <= 0) {
    return { max: 1, step: 1, ticks: [0, 1] };
  }
  const raw = dataMax / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const max = Math.ceil(dataMax / step - 1e-9) * step;
  const count = Math.round(max / step);
  const ticks: number[] = [];
  for (let i = 0; i <= count; i++) ticks.push(Number((i * step).toPrecision(12)));
  return { max, step, ticks };
}

export function formatTick(value: number, step: number): string {
  if (Number.isInteger(step)) return value.toFixed(0);
  const decimals = Math.min(3, Math.max(1, Math.ceil(-Math.log10(step) - 1e-9)));
  return value.toFixed(decimals);
}

export function prepareCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return null;

  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function makeFrame(width: number, height: number, insets: Partial<Frame> = {}): Frame {
  const top = insets.y ?? 26;
  const right = insets.w ?? 14;
  const bottom = insets.h ?? 32;
  const left = insets.x ?? 40;
  return {
    x: left,
    y: top,
    w: Math.max(1, width - left - right),
    h: Math.max(1, height - top - bottom),
  };
}

export interface AxisLabels {
  yUnit: string;
  xUnit: string;
  topRight?: string;
}

export function drawAxes(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  xScale: Scale,
  yScale: Scale,
  palette: Palette,
  labels: AxisLabels,
) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.font = `500 10px ${palette.monoFont}`;

  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const tick of yScale.ticks) {
    const y = Math.round(frame.y + frame.h - (tick / yScale.max) * frame.h) + 0.5;
    ctx.strokeStyle = tick === 0 ? palette.axis : palette.grid;
    ctx.beginPath();
    ctx.moveTo(frame.x, y);
    ctx.lineTo(frame.x + frame.w, y);
    ctx.stroke();
    ctx.fillStyle = palette.muted;
    ctx.fillText(formatTick(tick, yScale.step), frame.x - 8, y);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const tick of xScale.ticks) {
    const x = Math.round(frame.x + (tick / xScale.max) * frame.w) + 0.5;
    ctx.strokeStyle = tick === 0 ? palette.axis : palette.grid;
    ctx.beginPath();
    ctx.moveTo(x, frame.y);
    ctx.lineTo(x, frame.y + frame.h);
    ctx.stroke();
    ctx.fillStyle = palette.muted;
    ctx.fillText(formatTick(tick, xScale.step), x, frame.y + frame.h + 6);
  }

  ctx.fillStyle = palette.muted;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(labels.yUnit, frame.x - 4, frame.y - 10);
  ctx.textAlign = "right";
  if (labels.topRight) {
    ctx.fillText(labels.topRight, frame.x + frame.w + 4, frame.y - 10);
    ctx.fillText(labels.xUnit, frame.x + frame.w + 4, frame.y + frame.h + 28);
  } else {
    ctx.fillText(labels.xUnit, frame.x + frame.w + 4, frame.y - 10);
  }
  ctx.restore();
}
