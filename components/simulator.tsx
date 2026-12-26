"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ControlsPanel } from "@/components/controls-panel";
import { ResultsPanel } from "@/components/results-panel";
import { TimeChart } from "@/components/time-chart";
import { TrajectoryPanel } from "@/components/trajectory-panel";
import { DEFAULT_CONDITIONS, simulate, type Conditions } from "@/lib/physics";

const HOLD_MS = 1100;

export function Simulator() {
  const [conditions, setConditions] = useState<Conditions>(DEFAULT_CONDITIONS);
  const flight = useMemo(() => simulate(conditions), [conditions]);

  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const clock = useRef({ p: 0, holding: false, holdStart: 0 });
  const reducedMotion = useRef(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = (matches: boolean) => {
      reducedMotion.current = matches;
      if (matches) {
        clock.current = { p: 1, holding: false, holdStart: 0 };
        setProgress(1);
        setPlaying(false);
      }
    };
    apply(query.matches);
    const onChange = (event: MediaQueryListEvent) => apply(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // Every change to the launch conditions restarts the race.
  useEffect(() => {
    const start = reducedMotion.current ? 1 : 0;
    clock.current = { p: start, holding: false, holdStart: 0 };
    setProgress(start);
    if (!reducedMotion.current) setPlaying(true);
  }, [flight]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const state = clock.current;

      if (state.holding) {
        if (now - state.holdStart >= HOLD_MS) {
          state.holding = false;
          state.p = 0;
        }
      } else {
        state.p += dt / flight.sweep;
        if (state.p >= 1) {
          state.p = 1;
          state.holding = true;
          state.holdStart = now;
        }
      }

      setProgress(state.p);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, flight.sweep]);

  const handleConditionsChange = useCallback((next: Conditions) => {
    setConditions(next);
  }, []);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (clock.current.p >= 1) {
      clock.current = { p: 0, holding: false, holdStart: 0 };
      setProgress(0);
    }
    setPlaying(true);
  };

  const handleReplay = () => {
    clock.current = { p: 0, holding: false, holdStart: 0 };
    setProgress(0);
    setPlaying(true);
  };

  const handleScrub = (next: number) => {
    const p = Math.min(1, Math.max(0, next));
    clock.current.p = p;
    clock.current.holding = false;
    setProgress(p);
    setPlaying(false);
  };

  const tNow = progress * flight.tMax;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-6 sm:px-6">
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start lg:gap-5">
        <div className="contents lg:sticky lg:top-5 lg:block">
          <ControlsPanel className="order-2" conditions={conditions} onChange={handleConditionsChange} />
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-5">
          <TrajectoryPanel
            className="order-1"
            flight={flight}
            conditions={conditions}
            tNow={tNow}
            progress={progress}
            playing={playing}
            onTogglePlay={handleTogglePlay}
            onReplay={handleReplay}
            onScrub={handleScrub}
          />
          <div className="order-3 grid gap-4 sm:grid-cols-2">
            <TimeChart flight={flight} tNow={tNow} kind="height" />
            <TimeChart flight={flight} tNow={tNow} kind="speed" />
          </div>
          <ResultsPanel className="order-4" flight={flight} />
        </div>
      </div>
    </main>
  );
}
