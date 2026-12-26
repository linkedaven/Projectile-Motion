import { MODEL_INFO } from "@/lib/models";
import { MODELS } from "@/lib/physics";
import { cn } from "@/lib/utils";

export function ModelLegend({ className }: { className?: string }) {
  return (
    <ul aria-label="Drag models" className={cn("flex flex-wrap items-center gap-x-4 gap-y-1", className)}>
      {MODELS.map((id) => (
        <li key={id} className="flex items-center gap-1.5 text-xs text-muted">
          <span aria-hidden className={cn("size-2 rounded-full", MODEL_INFO[id].dot)} />
          {MODEL_INFO[id].label}
        </li>
      ))}
    </ul>
  );
}
