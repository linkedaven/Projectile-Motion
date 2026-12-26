const MODELS = [
  {
    dot: "bg-model-nodrag",
    name: "No drag",
    method: "closed form",
    equations: ["x(t) = u cos θ · t", "y(t) = u sin θ · t − ½ g t²"],
    note: "Gravity is the only force, so the path is a textbook parabola. Range is u² sin 2θ / g, longest at 45°.",
  },
  {
    dot: "bg-model-linear",
    name: "Linear drag",
    method: "closed form",
    equations: ["x(t) = u cos θ · τ (1 − e^(−t/τ))", "y(t) = τ (u sin θ + gτ)(1 − e^(−t/τ)) − gτ t"],
    note: "Air resists in proportion to speed. τ is the drag time constant — a smaller τ means thicker air. Time of flight is found by root-finding y(t) = 0.",
  },
  {
    dot: "bg-model-quadratic",
    name: "Quadratic drag",
    method: "numerical",
    equations: ["x″ = −k v x′", "y″ = −g − k v y′", "v = √(x′² + y′²)"],
    note: "Air resistance grows with speed squared, as in real air. There is no closed form, so the equations of motion are integrated numerically in your browser.",
  },
];

export function MethodBand() {
  return (
    <section
      aria-labelledby="method-heading"
      className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6"
    >
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <header className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="method-heading" className="text-sm font-medium tracking-tight">
            How each model is solved
          </h2>
          <span className="hidden font-mono text-[11px] text-muted sm:inline">
            x(0) = 0 · y(0) = 0
          </span>
        </header>

        <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {MODELS.map((model) => (
            <article key={model.name} className="flex flex-col gap-3 px-4 py-4">
              <div className="flex items-center gap-2">
                <span aria-hidden className={`size-2 rounded-full ${model.dot}`} />
                <h3 className="text-sm font-medium">{model.name}</h3>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  {model.method}
                </span>
              </div>
              <div className="flex flex-col gap-1.5 font-mono text-[12px] leading-relaxed text-foreground/90">
                {model.equations.map((equation) => (
                  <p key={equation} className="whitespace-nowrap overflow-x-auto">
                    {equation}
                  </p>
                ))}
              </div>
              <p className="text-[13px] leading-relaxed text-muted text-pretty">{model.note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
