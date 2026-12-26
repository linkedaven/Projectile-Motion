export function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-6xl px-4 pb-6 pt-6 sm:px-6 sm:pb-8 sm:pt-8">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
        <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
          <span aria-hidden className="inline-block size-1.5 rotate-45 bg-foreground" />
          Kinematics lab
        </p>
        <p className="font-mono text-[11px] text-muted">g = 9.8 m/s²</p>
      </div>

      <div className="mt-7 max-w-2xl">
        <h1 className="text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-balance sm:text-5xl">
          Projectile motion, three ways
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted text-pretty">
          Same launch, same gravity. One projectile ignores the air, one feels drag proportional to
          speed, and one feels drag proportional to speed squared. Watch all three race in real time.
        </p>
      </div>
    </header>
  );
}
