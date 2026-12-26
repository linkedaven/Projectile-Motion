export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-pretty">
          A web port of the{" "}
          <a
            href="https://github.com/linkedaven/Projectile-Motion"
            target="_blank"
            rel="noreferrer"
            className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
          >
            Projectile-Motion
          </a>{" "}
          Python simulator.
        </p>
        <p className="font-mono text-[11px] text-muted">
          no drag + linear: closed form · quadratic: RK4
        </p>
      </div>
    </footer>
  );
}
