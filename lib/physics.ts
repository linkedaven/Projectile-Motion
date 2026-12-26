export const G = 9.8;

export const SAMPLE_COUNT = 600;

export type ModelId = "nodrag" | "linear" | "quadratic";

export const MODELS: readonly ModelId[] = ["nodrag", "linear", "quadratic"] as const;

export interface Conditions {
  u: number;
  theta: number;
  tau: number;
  k: number;
}

export interface Curve {
  id: ModelId;
  t: number[];
  x: number[];
  y: number[];
  speed: number[];
  range: number;
  apex: number;
  flight: number;
}

export interface Flight {
  curves: Record<ModelId, Curve>;
  tMax: number;
  xMax: number;
  yMax: number;
  speedMax: number;
  sweep: number;
}

export const DEFAULT_CONDITIONS: Conditions = { u: 20, theta: 45, tau: 2, k: 0.02 };

function noDrag(vx0: number, vy0: number): Curve {
  const flight = (2 * vy0) / G;
  const n = SAMPLE_COUNT;
  const t = new Array<number>(n);
  const x = new Array<number>(n);
  const y = new Array<number>(n);
  const speed = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const ti = flight === 0 ? 0 : (flight * i) / (n - 1);
    t[i] = ti;
    x[i] = vx0 * ti;
    y[i] = Math.max(0, vy0 * ti - 0.5 * G * ti * ti);
    speed[i] = Math.hypot(vx0, vy0 - G * ti);
  }

  return {
    id: "nodrag",
    t,
    x,
    y,
    speed,
    range: x[n - 1] ?? 0,
    apex: vy0 > 0 ? (vy0 * vy0) / (2 * G) : 0,
    flight,
  };
}

function linearDrag(vx0: number, vy0: number, tau: number): Curve {
  const yOfT = (t: number) => tau * (vy0 + G * tau) * (1 - Math.exp(-t / tau)) - G * tau * t;
  const tPeak = vy0 > 0 ? tau * Math.log(1 + vy0 / (G * tau)) : 0;

  let flight = 0;
  if (yOfT(tPeak) > 1e-12) {
    let lo = tPeak;
    let hi = (tau + tPeak) * 2 + 1e-3;
    for (let i = 0; i < 100 && yOfT(hi) > 0; i++) hi *= 1.7;
    for (let i = 0; i < 120; i++) {
      const mid = (lo + hi) / 2;
      if (yOfT(mid) > 0) lo = mid;
      else hi = mid;
    }
    flight = (lo + hi) / 2;
  }

  const n = SAMPLE_COUNT;
  const t = new Array<number>(n);
  const x = new Array<number>(n);
  const y = new Array<number>(n);
  const speed = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const ti = flight === 0 ? 0 : (flight * i) / (n - 1);
    const decay = Math.exp(-ti / tau);
    t[i] = ti;
    x[i] = vx0 * tau * (1 - decay);
    y[i] = Math.max(0, tau * (vy0 + G * tau) * (1 - decay) - G * tau * ti);
    speed[i] = Math.hypot(vx0 * decay, (vy0 + G * tau) * decay - G * tau);
  }

  return {
    id: "linear",
    t,
    x,
    y,
    speed,
    range: x[n - 1] ?? 0,
    apex: Math.max(0, yOfT(tPeak)),
    flight,
  };
}

function resampleUniform(
  ts: number[],
  xs: number[],
  ys: number[],
  speeds: number[],
  flight: number,
): { t: number[]; x: number[]; y: number[]; speed: number[] } {
  const n = SAMPLE_COUNT;
  const t = new Array<number>(n);
  const x = new Array<number>(n);
  const y = new Array<number>(n);
  const speed = new Array<number>(n);
  const last = ts.length - 1;
  let j = 0;

  for (let i = 0; i < n; i++) {
    const ti = flight === 0 ? 0 : (flight * i) / (n - 1);
    while (j < last - 1 && ts[j + 1] < ti) j++;
    const j1 = Math.min(j + 1, last);
    const span = ts[j1] - ts[j];
    const f = span > 0 ? Math.min(1, Math.max(0, (ti - ts[j]) / span)) : 0;
    t[i] = ti;
    x[i] = xs[j] + f * (xs[j1] - xs[j]);
    y[i] = Math.max(0, ys[j] + f * (ys[j1] - ys[j]));
    speed[i] = speeds[j] + f * (speeds[j1] - speeds[j]);
  }

  return { t, x, y, speed };
}

function quadraticDrag(vx0: number, vy0: number, k: number): Curve {
  const ax = (vx: number, vy: number) => {
    const v = Math.hypot(vx, vy);
    return -k * v * vx;
  };
  const ay = (vx: number, vy: number) => {
    const v = Math.hypot(vx, vy);
    return -G - k * v * vy;
  };

  let x = 0;
  let y = 0;
  let vx = vx0;
  let vy = vy0;
  let time = 0;
  let apex = 0;
  let range = 0;
  let flight = 0;

  const ts = [0];
  const xs = [0];
  const ys = [0];
  const sp = [Math.hypot(vx0, vy0)];

  if (vy0 > 0) {
    const MAX_TIME = 120;
    for (let i = 0; i < 250000; i++) {
      const v = Math.hypot(vx, vy);
      const h = Math.min(0.002, 0.03 / (1 + k * v));

      const k1x = vx;
      const k1y = vy;
      const k1vx = ax(vx, vy);
      const k1vy = ay(vx, vy);

      const k2x = vx + 0.5 * h * k1vx;
      const k2y = vy + 0.5 * h * k1vy;
      const k2vx = ax(k2x, k2y);
      const k2vy = ay(k2x, k2y);

      const k3x = vx + 0.5 * h * k2vx;
      const k3y = vy + 0.5 * h * k2vy;
      const k3vx = ax(k3x, k3y);
      const k3vy = ay(k3x, k3y);

      const k4x = vx + h * k3vx;
      const k4y = vy + h * k3vy;
      const k4vx = ax(k4x, k4y);
      const k4vy = ay(k4x, k4y);

      const nx = x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      const ny = y + (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      const nvx = vx + (h / 6) * (k1vx + 2 * k2vx + 2 * k3vx + k4vx);
      const nvy = vy + (h / 6) * (k1vy + 2 * k2vy + 2 * k3vy + k4vy);

      if (ny <= 0) {
        const frac = y > 0 ? y / (y - ny) : 0;
        flight = time + frac * h;
        range = x + frac * (nx - x);
        ts.push(flight);
        xs.push(range);
        ys.push(0);
        sp.push(Math.hypot(vx + frac * (nvx - vx), vy + frac * (nvy - vy)));
        break;
      }

      x = nx;
      y = ny;
      vx = nvx;
      vy = nvy;
      time += h;

      ts.push(time);
      xs.push(x);
      ys.push(y);
      sp.push(Math.hypot(vx, vy));
      if (y > apex) apex = y;

      if (time >= MAX_TIME) {
        flight = time;
        range = x;
        break;
      }
    }
  } else {
    flight = 0;
    range = 0;
  }

  if (flight === 0) {
    return {
      id: "quadratic",
      t: new Array<number>(SAMPLE_COUNT).fill(0),
      x: new Array<number>(SAMPLE_COUNT).fill(0),
      y: new Array<number>(SAMPLE_COUNT).fill(0),
      speed: new Array<number>(SAMPLE_COUNT).fill(vy0 > 0 ? 0 : Math.hypot(vx0, vy0)),
      range: 0,
      apex: 0,
      flight: 0,
    };
  }

  const samples = resampleUniform(ts, xs, ys, sp, flight);
  return {
    id: "quadratic",
    ...samples,
    range,
    apex,
    flight,
  };
}

export function simulate({ u, theta, tau, k }: Conditions): Flight {
  const th = (theta * Math.PI) / 180;
  const vx0 = u * Math.cos(th);
  const vy0 = u * Math.sin(th);

  const nodrag = noDrag(vx0, vy0);
  const linear = linearDrag(vx0, vy0, tau);
  const quadratic = quadraticDrag(vx0, vy0, k);

  const curves: Record<ModelId, Curve> = { nodrag, linear, quadratic };

  let xMax = 0;
  let yMax = 0;
  let speedMax = 0;
  let tMax = 0;

  for (const id of MODELS) {
    const c = curves[id];
    xMax = Math.max(xMax, c.range, ...c.x);
    yMax = Math.max(yMax, c.apex, ...c.y);
    speedMax = Math.max(speedMax, ...c.speed);
    tMax = Math.max(tMax, c.flight);
  }

  return {
    curves,
    tMax: Math.max(tMax, 1e-6),
    xMax: Math.max(xMax, 1e-6),
    yMax: Math.max(yMax, 1e-6),
    speedMax: Math.max(speedMax, 1e-6),
    sweep: Math.min(Math.max(tMax, 1.1), 5),
  };
}

export function sampleAt(curve: Curve, time: number) {
  const n = curve.t.length;
  if (curve.flight <= 0 || n < 2) {
    return { x: curve.x[0], y: curve.y[0], speed: curve.speed[0] };
  }
  const pos = Math.min(1, Math.max(0, time / curve.flight)) * (n - 1);
  const i = Math.min(n - 2, Math.floor(pos));
  const f = pos - i;
  return {
    x: curve.x[i] + f * (curve.x[i + 1] - curve.x[i]),
    y: curve.y[i] + f * (curve.y[i + 1] - curve.y[i]),
    speed: curve.speed[i] + f * (curve.speed[i + 1] - curve.speed[i]),
  };
}
